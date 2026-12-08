<?php

namespace App\Http\Controllers;

use App\Models\Ingredient;
use App\Models\Product;
use App\Models\ProductFlavor;
use App\Models\ProductSize;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class ProductController extends Controller
{
    public function index()
    {
        $products = Product::with(['flavors', 'sizes.ingredients'])
            ->latest()
            ->get()
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'flavors' => $product->flavors->map(fn (ProductFlavor $flavor) => [
                    'id' => $flavor->id,
                    'name' => $flavor->name,
                ])->values(),
                'sizes' => $product->sizes->map(function (ProductSize $size) {
                    // Recipe of the size (cup + straw, etc.)
                    $recipe = $size->ingredients;

                    // The page shows the CUP of this size (e.g. Cup Size Large), not the straw
                    $cups = $recipe->filter(fn ($ingredient) => str_contains(strtolower($ingredient->name), 'cup'));

                    // How many cups can still be made, based on the cup stock of this size
                    $available = $cups->isEmpty()
                        ? null
                        : (int) floor($cups->map(function ($ingredient) {
                            $per = (float) $ingredient->pivot->quantity_used;

                            return $per > 0 ? (float) $ingredient->current_stock / $per : INF;
                        })->min());

                    return [
                        'id' => $size->id,
                        'size' => $size->size,
                        'price' => (float) $size->price,
                        'cup' => $cups->pluck('name')->join(', ') ?: null,
                        'available' => $available,
                    ];
                })->values(),
            ]);

        return Inertia::render('Products/Index', [
            'products' => $products,
            'ingredients' => Ingredient::orderBy('name')->get(['id', 'name', 'unit']),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'flavors' => 'nullable|array',
            'flavors.*' => 'required|string|max:50|distinct',
            'sizes' => 'required|array|min:1',
            'sizes.*.size' => 'required|in:munti,sulit,malaki|distinct',
            'sizes.*.price' => 'required|numeric|min:0',
        ], $this->messages(), $this->attributes());

        DB::transaction(function () use ($validated) {
            $product = Product::create(['name' => $validated['name']]);

            foreach ($validated['flavors'] ?? [] as $flavorName) {
                $product->flavors()->create(['name' => $flavorName]);
            }

            foreach ($validated['sizes'] as $sizeRow) {
                // The correct cup is attached automatically (see ProductSize::booted)
                $product->sizes()->create([
                    'size' => $sizeRow['size'],
                    'price' => $sizeRow['price'],
                ]);
            }
        });

        return redirect()->back()->with('success', 'Product added.');
    }

    public function update(Request $request, Product $product)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'flavors' => 'nullable|array',
            'flavors.*' => 'required|string|max:50|distinct',
            'sizes' => 'nullable|array|min:1',
            'sizes.*.size' => 'required|in:munti,sulit,malaki|distinct',
            'sizes.*.price' => 'required|numeric|min:0',
        ], $this->messages(), $this->attributes());

        DB::transaction(function () use ($validated, $product) {
            $product->update(['name' => $validated['name']]);

            $incoming = collect($validated['flavors'] ?? []);

            $product->flavors()->whereNotIn('name', $incoming)->delete();

            foreach ($incoming as $name) {
                $product->flavors()->firstOrCreate(['name' => $name]);
            }

            // Sizes and prices (if sent)
            if (isset($validated['sizes'])) {
                $incomingSizes = collect($validated['sizes']);
                $keep = $incomingSizes->pluck('size')->all();

                // A size that already has sales/orders cannot be removed, to keep records intact
                $removing = $product->sizes()->whereNotIn('size', $keep)->get();
                foreach ($removing as $size) {
                    $used = DB::table('sales')->where('product_size_id', $size->id)->exists()
                        || DB::table('order_items')->where('product_size_id', $size->id)->exists();

                    if ($used) {
                        throw ValidationException::withMessages([
                            'sizes' => "The " . ucfirst($size->size) . " size cannot be removed because it already has sales or orders.",
                        ]);
                    }

                    $size->delete();
                }

                foreach ($incomingSizes as $row) {
                    // New size: the correct cup is attached automatically. Existing size: only the price changes.
                    $product->sizes()->updateOrCreate(
                        ['size' => $row['size']],
                        ['price' => $row['price']],
                    );
                }
            }
        });

        return redirect()->back()->with('success', 'Product updated.');
    }

    /**
     * Validation messages, worded the same way as the Products page.
     */
    private function messages(): array
    {
        return [
            'name.required' => 'Enter a product name.',
            'sizes.required' => 'At least one size is required.',
            'sizes.min' => 'At least one size is required.',
            'sizes.*.size.required' => 'Choose a size.',
            'sizes.*.size.in' => 'The size must be Munti, Sulit or Malaki.',
            'sizes.*.size.distinct' => 'A size was added more than once.',
            'sizes.*.price.required' => 'Enter a price for every selected size.',
            'sizes.*.price.numeric' => 'The price must be a number.',
            'sizes.*.price.min' => 'The price cannot be negative.',
            'flavors.*.required' => 'A flavor name cannot be empty.',
            'flavors.*.max' => 'A flavor name cannot be longer than 50 characters.',
            'flavors.*.distinct' => 'A flavor was added more than once.',
        ];
    }

    /**
     * Readable field names, so errors never show "sizes.0.price".
     */
    private function attributes(): array
    {
        return [
            'name' => 'product name',
            'flavors.*' => 'flavor',
            'sizes.*.size' => 'size',
            'sizes.*.price' => 'price',
        ];
    }

    /**
     * Save the recipe of a size.
     * Accepts { recipe: [...] } or { ingredients: [...] }; both have the same shape:
     * [{ ingredient_id, quantity_used }]
     */
    public function updateRecipe(Request $request, ProductSize $productSize)
    {
        $request->merge([
            'recipe' => $request->input('recipe', $request->input('ingredients')),
        ]);

        $validated = $request->validate([
            'recipe' => 'present|array',
            'recipe.*.ingredient_id' => 'required|integer|exists:ingredients,id|distinct',
            'recipe.*.quantity_used' => 'required|numeric|min:0.01|max:99999999',
        ], [
            'recipe.*.quantity_used.required' => 'Enter a quantity for each ingredient.',
            'recipe.*.quantity_used.min' => 'The quantity must be at least 0.01.',
            'recipe.*.ingredient_id.distinct' => 'An ingredient was added more than once.',
        ]);

        $sync = collect($validated['recipe'])->mapWithKeys(fn ($row) => [
            $row['ingredient_id'] => ['quantity_used' => $row['quantity_used']],
        ])->all();

        $productSize->ingredients()->sync($sync);

        return redirect()->back()->with('success', 'Recipe saved.');
    }

    public function destroy(Product $product)
    {
        $product->delete(); // product_sizes and product_flavors are cascade-deleted

        return redirect()->back()->with('success', 'Product deleted.');
    }
}