<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductFlavor;
use App\Models\ProductSize;
use App\Models\Sale;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class SaleController extends Controller
{
    private const LOYALTY_DISCOUNT_PER_CUP = 9;

    public function index()
    {
        $today = now()->toDateString();

        $sales = Sale::with(['product', 'productSize', 'flavor'])
            ->whereDate('sale_date', $today)
            ->latest('sale_date')
            ->latest('id')
            ->get()
            ->map(fn ($sale) => [
                'id' => $sale->id,
                'time' => $sale->sale_date?->toIso8601String(),
                'product_name' => $sale->product?->name ?? '—',
                'size_label' => $sale->productSize?->size, // munti | sulit | malaki (null for old sales)
                'flavor_label' => $sale->flavor?->name,
                'order_code' => $sale->order_id ? 'MT-' . str_pad((string) $sale->order_id, 4, '0', STR_PAD_LEFT) : null,
                'quantity' => $sale->quantity,
                'payment_method' => $sale->payment_method,
                'total' => (float) $sale->total_price,
            ]);

        $products = Product::with(['flavors', 'sizes'])
            ->get()
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'flavors' => $product->flavors->map(fn (ProductFlavor $flavor) => [
                    'id' => $flavor->id,
                    'name' => $flavor->name,
                ])->values(),
                'sizes' => $product->sizes->map(fn (ProductSize $size) => [
                    'id' => $size->id,
                    'size' => $size->size, // munti | sulit | malaki
                    'price' => (float) $size->price,
                ])->values(),
            ])
            ->filter(fn ($p) => count($p['sizes']) > 0)
            ->values();

        return Inertia::render('Sales/Index', [
            'products' => $products,
            'sales' => $sales,
            'todaysTotal' => $sales->sum('total'),
            'loyaltyDiscountPerCup' => self::LOYALTY_DISCOUNT_PER_CUP,
        ]);
    }

    /**
     * One transaction = many items (the cart). All or nothing: if the stock is not enough
     * for even one item, nothing is recorded and nothing is deducted.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'items' => 'required|array|min:1|max:50',
            'items.*.product_size_id' => 'required|exists:product_sizes,id',
            'items.*.flavor_id' => 'nullable|exists:product_flavors,id',
            'items.*.quantity' => 'required|integer|min:1|max:99',
            'has_loyalty_card' => 'boolean',
            'payment_method' => 'required|in:cash,gcash',
        ], [
            'items.required' => 'Add at least one item to the cart first.',
            'items.min' => 'Add at least one item to the cart first.',
        ]);

        DB::transaction(function () use ($validated) {
            $hasLoyaltyCard = (bool) ($validated['has_loyalty_card'] ?? false);
            $saleDate = now();

            // One item at a time: check the stock, record the sale, then deduct. So the earlier
            // items in the cart are already counted when the same cup is used again.
            foreach ($validated['items'] as $item) {
                $productSize = ProductSize::with('product')->findOrFail($item['product_size_id']);
                $product = $productSize->product;
                $quantity = (int) $item['quantity'];

                // Make sure the chosen flavor really belongs to this product.
                $flavorId = $item['flavor_id'] ?? null;
                if ($flavorId !== null) {
                    $flavorBelongsToProduct = ProductFlavor::where('id', $flavorId)
                        ->where('product_id', $product->id)
                        ->exists();

                    if (! $flavorBelongsToProduct) {
                        throw ValidationException::withMessages([
                            'items' => "The selected flavor does not belong to {$product->name}.",
                        ]);
                    }
                }

                $subtotal = $productSize->price * $quantity;
                $discount = $hasLoyaltyCard ? self::LOYALTY_DISCOUNT_PER_CUP * $quantity : 0;
                $totalPrice = max($subtotal - $discount, 0);

                // Block the sale if an ingredient is short or out of stock (e.g. Cup Size Small = 0)
                $productSize->assertInStock($quantity);

                Sale::create([
                    'product_id' => $product->id,
                    'product_size_id' => $productSize->id,
                    'flavor_id' => $flavorId,
                    'quantity' => $quantity,
                    'has_loyalty_card' => $hasLoyaltyCard,
                    'payment_method' => $validated['payment_method'],
                    'total_price' => $totalPrice,
                    'sale_date' => $saleDate,
                ]);

                // Deduct the recipe of the size, per cup
                $productSize->deductIngredients($quantity);
            }
        });

        $count = count($validated['items']);

        return redirect()->back()->with('success', $count > 1 ? "{$count} items recorded." : 'Sale recorded successfully.');
    }

    public function destroy(Sale $sale)
    {
        $sale->delete();

        return redirect()->back()->with('success', 'Sale deleted successfully.');
    }
}