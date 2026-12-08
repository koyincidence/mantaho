<?php

namespace App\Http\Controllers;

use App\Models\ActivityNotification;
use App\Models\Expense;
use App\Models\Ingredient;
use App\Models\StockAdjustment;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class IngredientController extends Controller
{
    // Restock payment validation. Keep in sync with MIN_TOTAL_COST / MIN_UNIT_COST in Ingredients/Index.tsx
    private const MIN_TOTAL_COST = 5;   // pesos
    private const MIN_UNIT_COST = 0.5;  // pesos per unit

    public function index()
    {
        $ingredients = Ingredient::orderBy('name')->get()->map(fn (Ingredient $i) => [
            'id' => $i->id,
            'name' => $i->name,
            'unit' => $i->unit,
            'current_stock' => (float) $i->current_stock,
            // Stock level at the last restock (or when created). Used for "current / starting" and the bar color.
            'starting_stock' => (float) ($i->starting_stock ?? $i->current_stock),
            'low_stock_threshold' => (float) $i->low_stock_threshold,
            'per_cup_quantity' => $i->per_cup_quantity !== null ? (float) $i->per_cup_quantity : null,
        ]);

        // Huling mga binawas na stock (sira, natapon, expired)
        $adjustments = StockAdjustment::with(['material', 'user'])
            ->latest()
            ->limit(15)
            ->get()
            ->map(fn (StockAdjustment $a) => [
                'id' => $a->id,
                'material' => $a->material?->name ?? '—',
                'unit' => $a->material?->unit ?? '',
                'quantity' => (float) $a->quantity,
                'reason' => $a->reason,
                'note' => $a->note,
                'by' => $a->user?->name,
                'created_at' => $a->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Ingredients/Index', [
            'ingredients' => $ingredients,
            'adjustments' => $adjustments,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'unit' => 'required|string|max:50',
            'current_stock' => 'required|numeric|min:0',
            'low_stock_threshold' => 'required|numeric|min:0',
            // Optional: ilan ang nauubos sa BAWAT cup (hal. straw = 1)
            'per_cup_quantity' => 'nullable|numeric|gt:0|max:999',
        ]);

        // The stock it starts with is also its starting stock
        $validated['starting_stock'] = $validated['current_stock'];

        $ingredient = Ingredient::create($validated);

        // Kung "per cup", ikabit agad sa recipe ng lahat ng size
        $ingredient->applyToAllSizes();

        ActivityNotification::create([
            'type' => 'ingredient_added',
            'ingredient_id' => $ingredient->id,
            'message' => "New material: {$ingredient->name} ({$ingredient->current_stock} {$ingredient->unit})",
            'created_at' => now(),
        ]);

        return redirect()->back()->with('success', 'Material added.');
    }

    public function update(Request $request, Ingredient $ingredient)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'unit' => 'required|string|max:50',
            'current_stock' => 'required|numeric|min:0',
            'low_stock_threshold' => 'required|numeric|min:0',
            'per_cup_quantity' => 'nullable|numeric|gt:0|max:999',
        ]);

        // If the stock is edited above the starting stock, raise the starting stock too (so it never goes past 100%)
        $validated['starting_stock'] = max(
            (float) ($ingredient->starting_stock ?? 0),
            (float) $validated['current_stock'],
        );

        $ingredient->update($validated);
        $ingredient->applyToAllSizes();

        return redirect()->back()->with('success', 'Material updated.');
    }

    public function restock(Request $request, Ingredient $ingredient)
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|gt:0',
            // Required: every restock has a cost, so it is always recorded in Expenses
            'cost' => [
                'required',
                'numeric',
                'gt:0',
                'max:99999999',
                function (string $attribute, mixed $value, \Closure $fail) use ($request) {
                    $minimum = max(self::MIN_TOTAL_COST, (float) $request->input('amount') * self::MIN_UNIT_COST);

                    if ((float) $value < $minimum) {
                        $fail('The cost is too low for this amount. The minimum is ₱' . number_format($minimum, 2) . '.');
                    }
                },
            ],
        ], [
            'cost.required' => 'Enter how much you paid so it can be recorded in Expenses.',
            'cost.gt' => 'The cost must be greater than 0.',
        ]);

        DB::transaction(function () use ($ingredient, $validated) {
            // Atomic increment, so concurrent sales cannot cause a wrong total
            $ingredient->increment('current_stock', $validated['amount']);

            // The new stock level becomes the new "full" level (starting stock)
            $ingredient->refresh();
            $ingredient->update(['starting_stock' => $ingredient->current_stock]);

            Expense::create([
                'description' => "Restock: {$ingredient->name} (+{$validated['amount']} {$ingredient->unit})",
                // Lahat ng materyales (cup, straw, atbp.) ay supplies
                'category' => 'Cups & supplies',
                'ingredient_id' => $ingredient->id,
                'amount' => $validated['cost'],
                'expense_date' => now()->toDateString(),
            ]);

            ActivityNotification::create([
                'type' => 'ingredient_restocked',
                'ingredient_id' => $ingredient->id,
                'message' => "Restocked: {$ingredient->name} (+{$validated['amount']} {$ingredient->unit})",
                'created_at' => now(),
            ]);
        });

        return redirect()->back()->with('success', 'Stock updated and recorded in Expenses.');
    }

    /**
     * Bawasan ang stock dahil sira / natapon / expired.
     * Hindi ito Expense: nabayaran na ito noong nag-restock, kaya doble ang bilang kung itatala pa ulit.
     * Itinatala lang sa stock_adjustments para may bakas kung bakit nabawasan.
     */
    public function reduce(Request $request, Ingredient $ingredient)
    {
        $validated = $request->validate([
            'quantity' => 'required|numeric|gt:0|max:99999999',
            'reason' => 'required|in:damaged,spilled,expired,other',
            'note' => 'nullable|string|max:255',
        ], [
            'quantity.required' => 'Enter how many were damaged.',
            'quantity.gt' => 'The quantity must be greater than 0.',
            'reason.required' => 'Choose a reason.',
        ]);

        DB::transaction(function () use ($ingredient, $validated) {
            // I-lock ang row para tama ang bilang kahit may sabay na benta
            $current = (float) Ingredient::whereKey($ingredient->id)->lockForUpdate()->value('current_stock');
            $quantity = (float) $validated['quantity'];

            if ($quantity > $current) {
                $left = rtrim(rtrim(number_format($current, 2, '.', ''), '0'), '.');

                throw ValidationException::withMessages([
                    'quantity' => "Not enough stock: only {$left} {$ingredient->unit} left.",
                ]);
            }

            Ingredient::whereKey($ingredient->id)->decrement('current_stock', $quantity);

            StockAdjustment::create([
                'raw_material_id' => $ingredient->id,
                'quantity' => $quantity,
                'reason' => $validated['reason'],
                'note' => $validated['note'] ?? null,
                'user_id' => Auth::id(),
            ]);
        });

        return redirect()->back()->with('success', 'Stock reduced and logged.');
    }

    /**
     * Delete a stock reduction record. The quantity is added back to the
     * material's stock, as if the reduction never happened.
     */
    public function destroyAdjustment(StockAdjustment $adjustment)
    {
        DB::transaction(function () use ($adjustment) {
            Ingredient::whereKey($adjustment->raw_material_id)->increment('current_stock', (float) $adjustment->quantity);

            $adjustment->delete();
        });

        return redirect()->back()->with('success', 'Record deleted and the quantity was added back to stock.');
    }

    public function destroy(Ingredient $ingredient)
    {
        $name = $ingredient->name;

        try {
            DB::transaction(function () use ($ingredient) {
                // Remove it from every size recipe first, then delete the item itself
                DB::table('product_size_materials')->where('ingredient_id', $ingredient->id)->delete();

                $ingredient->delete();
            });
        } catch (QueryException $e) {
            // Some other table (e.g. old records) still points to this item
            return redirect()->back()->withErrors([
                'delete' => "Can't delete \"{$name}\" because other records still use it.",
            ]);
        }

        return redirect()->back()->with('success', "{$name} deleted.");
    }
}