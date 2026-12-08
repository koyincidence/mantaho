<?php

namespace App\Http\Controllers;

use App\Models\Addon;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductFlavor;
use App\Models\ProductSize;
use App\Models\Sale;
use App\Models\Setting;
use App\Notifications\OrderCompleted;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class OrderController extends Controller
{
    /**
     * Vendor view: list all incoming orders.
     */
    public function index(Request $request)
    {
        $orders = Order::with(['customer', 'items.productSize.product', 'items.flavor', 'addons'])
            ->latest()
            ->get()
            ->map(fn ($order) => [
                'id' => $order->id,
                'code' => 'MT-' . str_pad((string) $order->id, 4, '0', STR_PAD_LEFT),
                'customer_name' => $order->pickup_name ?? $order->customer?->name ?? 'Guest',
                'items_summary' => $order->items
                    ->map(fn ($item) => "{$item->quantity}× " . ($item->productSize?->product?->name ?? 'Item')
                        . ($item->productSize ? ' · ' . ucfirst($item->productSize->size) : '')
                        . ($item->flavor ? " ({$item->flavor->name})" : ''))
                    ->join("\n"),
                // Add-ons of the order (name and price are snapshots)
                'addons' => $order->addons->map(fn ($a) => [
                    'id' => $a->id,
                    'name' => $a->name,
                    'quantity' => $a->quantity,
                    'price' => (float) $a->price,
                ])->values(),
                'total' => $order->total_amount,
                'status' => $order->status,
                'fulfillment_type' => $order->fulfillment_type ?? 'pickup',
                'delivery_address' => $order->delivery_address,
                'delivery_lat' => $order->delivery_lat !== null ? (float) $order->delivery_lat : null,
                'delivery_lng' => $order->delivery_lng !== null ? (float) $order->delivery_lng : null,
                'payment_method' => $order->payment_method ?? 'cash',
                'created_at' => $order->order_date,
            ]);

        return Inertia::render('Orders/Index', [
            'orders' => $orders,
            'stats' => [
                'new_orders' => Order::where('status', 'pending')->count(),
                'preparing' => Order::where('status', 'confirmed')->count(),
                'completed_today' => Order::where('status', 'completed')
                    ->whereDate('order_date', today())
                    ->count(),
            ],
            // Only the admin can turn online ordering ON/OFF; staff can only see the status
            'canToggleOnline' => (bool) $request->user()?->isAdmin(),
        ]);
    }

    /**
     * Customer view: the menu / checkout page.
     * Each product_size row (munti/sulit/malaki) becomes one orderable "menu item".
     */
    public function create()
    {
        $menu = Product::with(['sizes', 'flavors'])->get()->flatMap(function (Product $product) {
            $flavors = $product->flavors->map(fn ($f) => ['id' => $f->id, 'name' => $f->name])->values();

            return $product->sizes->map(fn (ProductSize $size) => [
                'id' => $size->id, // this IS the menu item id (a product_size id)
                'product_id' => $product->id,
                'name' => $product->name,
                'size' => $size->size,
                'price' => (float) $size->price,
                'flavors' => $flavors,
            ]);
        })->values();

        return Inertia::render('Orders/Create', [
            'products' => $menu,
            'addons' => Addon::where('is_active', true)->orderBy('name')->get(['id', 'name', 'price']),
        ]);
    }

    /**
     * Customer places a new order (pick-up or delivery; cash or GCash).
     */
    public function store(Request $request)
    {
        // No login system yet: send guests to the sign-in card instead of crashing
        if (! Auth::check()) {
            return redirect()->route('orders.my');
        }

        // Online ordering is OFF: do not accept orders (server-side, cannot be bypassed)
        if (! Setting::onlineOrderingEnabled()) {
            throw ValidationException::withMessages([
                'online_ordering' => 'Online ordering is currently unavailable.',
            ]);
        }

        $validated = $request->validate([
            'pickup_name' => 'required|string|max:100',
            'fulfillment_type' => 'required|in:pickup,delivery',
            'payment_method' => 'required|in:cash,gcash',
            // Required only for delivery
            'delivery_address' => 'required_if:fulfillment_type,delivery|nullable|string|max:500',
            // Delivery pin: required for delivery, and must be inside Pangasinan
            'delivery_lat' => 'required_if:fulfillment_type,delivery|nullable|numeric|between:15.5,16.5',
            'delivery_lng' => 'required_if:fulfillment_type,delivery|nullable|numeric|between:119.7,120.9',
            'items' => 'required|array|min:1',
            'items.*.product_size_id' => 'required|exists:product_sizes,id',
            'items.*.flavor_id' => 'nullable|exists:product_flavors,id',
            'items.*.quantity' => 'required|integer|min:1|max:99',
            // Add-ons (optional): only id and quantity; the price is taken from the database
            'addons' => 'nullable|array|max:20',
            'addons.*.addon_id' => 'required|integer|distinct|exists:addons,id',
            'addons.*.quantity' => 'required|integer|min:1|max:20',
        ], [
            'delivery_address.required_if' => 'Please enter your delivery address.',
            'delivery_lat.required_if' => 'Please pin your location on the map.',
            'delivery_lng.required_if' => 'Please pin your location on the map.',
            'delivery_lat.between' => 'Sorry, we only deliver within Pangasinan.',
            'delivery_lng.between' => 'Sorry, we only deliver within Pangasinan.',
        ]);

        DB::transaction(function () use ($validated) {
            $totalAmount = 0;
            $itemsData = [];
            $addonsData = [];

            // Block the order if stock is out or insufficient (combined when the same size appears in several items)
            $cupsPerSize = collect($validated['items'])
                ->groupBy('product_size_id')
                ->map(fn ($rows) => $rows->sum('quantity'));

            foreach ($cupsPerSize as $sizeId => $cups) {
                ProductSize::with(['product', 'ingredients'])->findOrFail($sizeId)->assertInStock((int) $cups);
            }

            foreach ($validated['items'] as $item) {
                $productSize = ProductSize::findOrFail($item['product_size_id']);

                // If the product has flavors, one must be chosen, and it must belong to that product
                $flavorId = $item['flavor_id'] ?? null;
                $productHasFlavors = ProductFlavor::where('product_id', $productSize->product_id)->exists();
                if ($flavorId === null && $productHasFlavors) {
                    throw ValidationException::withMessages(['items' => 'Please choose a flavor for each drink.']);
                }
                if ($flavorId !== null && ! ProductFlavor::where('id', $flavorId)->where('product_id', $productSize->product_id)->exists()) {
                    throw ValidationException::withMessages(['items' => 'The selected flavor does not belong to that product.']);
                }

                $totalAmount += $productSize->price * $item['quantity'];

                $itemsData[] = [
                    'product_id' => $productSize->product_id,
                    'product_size_id' => $productSize->id,
                    'flavor_id' => $flavorId,
                    'quantity' => $item['quantity'],
                    'price' => $productSize->price,
                ];
            }

            // Add-ons: the price comes from the database, not from the browser
            foreach ($validated['addons'] ?? [] as $row) {
                $addon = Addon::where('is_active', true)->find($row['addon_id']);
                if (! $addon) {
                    throw ValidationException::withMessages(['addons' => 'One of the selected add-ons is no longer available.']);
                }

                $totalAmount += $addon->price * $row['quantity'];

                $addonsData[] = [
                    'addon_id' => $addon->id,
                    'name' => $addon->name,
                    'price' => $addon->price,
                    'quantity' => $row['quantity'],
                ];
            }

            $isDelivery = $validated['fulfillment_type'] === 'delivery';

            $order = Order::create([
                'customer_id' => Auth::id(),
                'pickup_name' => $validated['pickup_name'],
                'status' => 'pending',
                'fulfillment_type' => $validated['fulfillment_type'],
                // No address for pick-up
                'delivery_address' => $isDelivery ? $validated['delivery_address'] : null,
                'delivery_lat' => $isDelivery ? ($validated['delivery_lat'] ?? null) : null,
                'delivery_lng' => $isDelivery ? ($validated['delivery_lng'] ?? null) : null,
                'payment_method' => $validated['payment_method'],
                'total_amount' => $totalAmount,
                'order_date' => now(),
            ]);

            $order->items()->createMany($itemsData);

            if ($addonsData) {
                $order->addons()->createMany($addonsData);
            }
        });

        return redirect()->route('orders.my')->with('success', 'Order placed successfully.');
    }

    /**
     * Customer view: see their own order history.
     */
    public function myOrders()
    {
        $orders = Order::with(['items.productSize.product', 'items.flavor', 'addons'])
            ->where('customer_id', Auth::id())
            ->latest()
            ->get()
            ->map(fn ($order) => [
                'id' => $order->id,
                'pickup_name' => $order->pickup_name,
                'status' => $order->status,
                'fulfillment_type' => $order->fulfillment_type ?? 'pickup',
                'delivery_address' => $order->delivery_address,
                'delivery_lat' => $order->delivery_lat !== null ? (float) $order->delivery_lat : null,
                'delivery_lng' => $order->delivery_lng !== null ? (float) $order->delivery_lng : null,
                'payment_method' => $order->payment_method ?? 'cash',
                'total_amount' => $order->total_amount,
                'order_date' => $order->order_date,
                'items' => $order->items->map(fn ($item) => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_size_id' => $item->product_size_id,
                    'quantity' => $item->quantity,
                    'price' => $item->price,
                    'flavor_id' => $item->flavor_id,
                    'flavor' => $item->flavor?->name,
                    'product' => $item->productSize?->product
                        ? ['name' => $item->productSize->product->name]
                        : null,
                ]),
                'addons' => $order->addons->map(fn ($a) => [
                    'id' => $a->id,
                    'name' => $a->name,
                    'price' => (float) $a->price,
                    'quantity' => $a->quantity,
                ])->values(),
            ]);

        // Unread notifications (e.g. "Order is ready for pickup")
        $notifications = Auth::user()
            ? Auth::user()->unreadNotifications()->latest()->limit(10)->get()
                ->map(fn ($n) => ['id' => $n->id, 'data' => $n->data, 'created_at' => $n->created_at])
                ->values()
            : [];

        return Inertia::render('Orders/MyOrders', [
            'orders' => $orders,
            'notifications' => $notifications,
        ]);
    }

    /**
     * Customer cancels their own order. Only pending orders can be cancelled.
     * Stock is not touched, because cups are only deducted on Complete.
     */
    public function cancelMine(Request $request, Order $order)
    {
        // Only the owner of the order
        abort_unless($order->customer_id === Auth::id(), 403);

        // Atomic: if the shop confirmed it in the meantime, nothing changes
        $cancelled = Order::where('id', $order->id)
            ->where('status', 'pending')
            ->update(['status' => 'cancelled']);

        if (! $cancelled) {
            return back()->withErrors([
                'cancel' => 'This order can no longer be cancelled because the shop has already confirmed it.',
            ]);
        }

        return back()->with('success', 'Your order has been cancelled.');
    }

    /**
     * Vendor updates the status of an order (confirm, complete, cancel).
     * The moment an order is marked "completed", it counts toward sales:
     * a Sale row is created per item (same as a walk-in POS sale) and
     * ingredient stock is deducted, so Dashboard/Reports stay accurate.
     *
     * The add-ons price is included too: the total add-ons amount is split
     * across the Sale rows in proportion to each item's price, so the total
     * is correct without a separate row for them.
     */
    public function update(Request $request, Order $order)
    {
        $validated = $request->validate([
            'status' => 'required|in:pending,confirmed,completed,cancelled',
        ]);

        $wasCompleted = $order->status === 'completed';

        // Everything in one transaction: if stock is insufficient, the order is not marked "completed"
        DB::transaction(function () use ($order, $validated, $wasCompleted) {
            $order->update($validated);

            if ($validated['status'] !== 'completed' || $wasCompleted) {
                return;
            }

            $order->load('items.productSize.ingredients', 'addons');

            // Split the total add-ons amount across the Sale rows in proportion to
            // each item's price, so the total is correct without a separate
            // add-ons row in the Sales table.
            $itemsSubtotal = $order->items->sum(fn ($item) => $item->price * $item->quantity);
            $addonsTotal = $order->addons->sum(fn ($addon) => $addon->price * $addon->quantity);

            foreach ($order->items as $item) {
                $product = $item->productSize?->product;
                if (! $product) {
                    continue;
                }

                // Check first before creating the Sale (done in sequence, so earlier items are already counted)
                $item->productSize->assertInStock($item->quantity);

                $itemTotal = $item->price * $item->quantity;
                $addonShare = $itemsSubtotal > 0 ? ($itemTotal / $itemsSubtotal) * $addonsTotal : 0;

                Sale::create([
                    'order_id' => $order->id,
                    'product_id' => $product->id,
                    'product_size_id' => $item->product_size_id,
                    'flavor_id' => $item->flavor_id,
                    'quantity' => $item->quantity,
                    'has_loyalty_card' => false,
                    // Use the payment method chosen by the customer
                    'payment_method' => $order->payment_method ?? 'cash',
                    'total_price' => $itemTotal + $addonShare,
                    'sale_date' => now(),
                ]);

                // Use the recipe of the size (cup)
                $item->productSize->deductIngredients($item->quantity);
            }
        });

        // Only after the commit: notify the customer that the order is done
        if ($validated['status'] === 'completed' && ! $wasCompleted) {
            $order->customer?->notify(new OrderCompleted($order));
        }

        return redirect()->back()->with('success', 'Order status updated.');
    }

    /**
     * Delete a finished order (completed or cancelled).
     * Sales made from the order are kept (their order_id becomes empty),
     * so the reports and totals do not change.
     */
    public function destroy(Order $order)
    {
        if (! in_array($order->status, ['completed', 'cancelled'], true)) {
            throw ValidationException::withMessages([
                'order' => 'Only completed or cancelled orders can be deleted.',
            ]);
        }

        DB::transaction(function () use ($order) {
            DB::table('sales')->where('order_id', $order->id)->update(['order_id' => null]);
            DB::table('order_addons')->where('order_id', $order->id)->delete();
            DB::table('order_items')->where('order_id', $order->id)->delete();
            $order->delete();
        });

        return redirect()->back()->with('success', 'Order deleted.');
    }
}