<?php

use App\Http\Controllers\AddonController;
use App\Http\Controllers\CustomerNotificationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\ExportController;
use App\Http\Controllers\IngredientController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\SettingController;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/* ---------- Customer side: no login needed to browse ---------- */
Route::get('/', function () {
    $menu = Product::with('sizes')->get()->flatMap(function (Product $product) {
        return $product->sizes->map(fn ($size) => [
            'id' => $size->id, // product_size id — same "menu item" id used in /menu
            'product_id' => $product->id,
            'name' => $product->name,
            'size' => $size->size,
            'price' => (float) $size->price,
        ]);
    })->values();

    return Inertia::render('Landing', ['products' => $menu]);
})->name('home');

Route::get('/menu', [OrderController::class, 'create'])->name('orders.create');
Route::get('/my-orders', [OrderController::class, 'myOrders'])->name('orders.my'); // guests see the sign-in card

Route::middleware(['auth', 'verified'])->group(function () {

    // Customer submits an order (login required)
    Route::post('/orders', [OrderController::class, 'store'])->name('orders.store');

    // Customer cancels their own order (pending only)
    Route::patch('/my-orders/{order}/cancel', [OrderController::class, 'cancelMine'])->name('orders.cancel-mine');

    // Customer notifications (e.g. "Order is ready for pickup"). read-all must come before {id}
    Route::post('/notifications/read-all', [CustomerNotificationController::class, 'readAll'])->name('notifications.read-all');
    Route::post('/notifications/{id}/read', [CustomerNotificationController::class, 'read'])->name('notifications.read');

    // Where login sends people: customers go to the menu, owner and staff to the dashboard
    Route::get('/dashboard', function (Request $request) {
        if ($request->user()->role === 'customer') {
            return redirect()->route('orders.create');
        }

        return app(DashboardController::class)->index($request);
    })->name('dashboard');

    // Admin and staff
    Route::middleware('role:admin,staff')->group(function () {
        Route::get('sales/export', [ExportController::class, 'sales'])->name('sales.export');
        Route::get('ingredients/export', [ExportController::class, 'ingredients'])->name('ingredients.export');

        Route::resource('sales', SaleController::class)->only(['index', 'store']);
        Route::resource('orders', OrderController::class)->only(['index', 'update']);

        // Inventory: staff can only view and restock
        Route::get('ingredients', [IngredientController::class, 'index'])->name('ingredients.index');
        Route::patch('ingredients/{ingredient}/restock', [IngredientController::class, 'restock'])->name('ingredients.restock');
        Route::post('ingredients/{ingredient}/reduce', [IngredientController::class, 'reduce'])->name('ingredients.reduce');
    });

    // Admin only
    Route::middleware('role:admin')->group(function () {
        Route::resource('sales', SaleController::class)->only(['destroy']);
        Route::resource('orders', OrderController::class)->only(['destroy']); // delete finished orders
        Route::resource('ingredients', IngredientController::class)->only(['store', 'update', 'destroy']);
        Route::delete('stock-adjustments/{adjustment}', [IngredientController::class, 'destroyAdjustment'])->name('stock-adjustments.destroy');
        Route::resource('products', ProductController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::put('product-sizes/{productSize}/recipe', [ProductController::class, 'updateRecipe'])->name('product-sizes.recipe');
        Route::resource('expenses', ExpenseController::class);
        Route::get('reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('reports/export', [ExportController::class, 'report'])->name('reports.export');

        // Add-ons and online ordering ON/OFF
        Route::resource('addons', AddonController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::patch('settings/online-ordering', [SettingController::class, 'onlineOrdering'])->name('settings.online-ordering');
    });
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';