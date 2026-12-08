<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProductSize extends Model
{
    protected $fillable = [
        'product_id',
        'size',
        'price',
    ];

    // Automatic cup: munti = Small, sulit = Medium, malaki = Large (1 pc per cup)
    private const DEFAULT_CUP = [
        'munti' => 'small',
        'sulit' => 'medium',
        'malaki' => 'large',
    ];

    protected static function booted(): void
    {
        // When a new size is created, attach the correct cup right away
        static::created(function (ProductSize $size) {
            $size->applyDefaultCup();
        });
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * Recipe of this size (ingredients + the quantity used per 1 cup).
     */
    public function ingredients(): BelongsToMany
    {
        return $this->belongsToMany(Ingredient::class, 'product_size_materials')
            ->withPivot('quantity_used')
            ->withTimestamps();
    }

    /**
     * 1) Attaches the correct Cup Size if the size has NO recipe yet.
     * 2) Attaches the "per cup" materials (e.g. straw) that are not in the recipe yet.
     *    Cups are never treated as "per cup" extras: each size has only its own cup.
     * The quantities already in the recipe are not touched.
     */
    public function applyDefaultCup(): void
    {
        if (! $this->ingredients()->exists()) {
            $word = self::DEFAULT_CUP[$this->size] ?? null;

            if ($word !== null) {
                $cup = Ingredient::query()
                    ->whereRaw('LOWER(name) LIKE ?', ['%cup%'])
                    ->whereRaw('LOWER(name) LIKE ?', ["%{$word}%"])
                    ->first();

                if ($cup) {
                    $this->ingredients()->syncWithoutDetaching([$cup->id => ['quantity_used' => 1]]);
                }
            }
        }

        $materialsTable = (new Ingredient)->getTable();
        $attached = $this->ingredients()->pluck("{$materialsTable}.id");

        $extras = Ingredient::query()
            ->whereNotNull('per_cup_quantity')
            ->whereRaw('LOWER(name) NOT LIKE ?', ['%cup%'])
            ->whereNotIn('id', $attached)
            ->get();

        if ($extras->isNotEmpty()) {
            $this->ingredients()->syncWithoutDetaching(
                $extras->mapWithKeys(fn (Ingredient $m) => [$m->id => ['quantity_used' => $m->per_cup_quantity]])->all(),
            );
        }

        $this->unsetRelation('ingredients');
    }

    /**
     * The recipe to use: the recipe of the size (cup).
     */
    private function activeRecipe()
    {
        return $this->ingredients;
    }

    /**
     * Block the sale/order if there is no recipe or not enough stock for $cups.
     * Call inside a DB::transaction so the rows are locked while checking.
     */
    public function assertInStock(int $cups): void
    {
        $recipe = $this->activeRecipe();

        if ($recipe->isEmpty()) {
            // Try to attach the correct cup automatically first
            $this->applyDefaultCup();
            $this->load('ingredients');
            $recipe = $this->activeRecipe();
        }

        if ($recipe->isEmpty()) {
            throw ValidationException::withMessages([
                'stock' => 'Cannot sell: this size has no cup set yet. Add a cup in Inventory (e.g. Cup Size Small) and restock it first.',
            ]);
        }

        $stocks = DB::table('raw_materials')
            ->whereIn('id', $recipe->pluck('id'))
            ->lockForUpdate()
            ->pluck('current_stock', 'id');

        $short = [];

        foreach ($recipe as $ingredient) {
            $need = (float) $ingredient->pivot->quantity_used * $cups;
            $have = (float) ($stocks[$ingredient->id] ?? 0);

            if ($have < $need) {
                $short[] = $have <= 0
                    ? "{$ingredient->name} (out of stock)"
                    : "{$ingredient->name} (only {$have} {$ingredient->unit} left, need {$need})";
            }
        }

        if ($short) {
            throw ValidationException::withMessages([
                'stock' => 'Not enough stock: ' . implode(', ', $short) . '. Please restock in Inventory first.',
            ]);
        }
    }

    /**
     * Deduct the ingredient stock for the $cups sold.
     * Stock never goes below zero.
     */
    public function deductIngredients(int $cups): void
    {
        foreach ($this->activeRecipe() as $ingredient) {
            $amount = (float) $ingredient->pivot->quantity_used * $cups;

            DB::update(
                'UPDATE raw_materials SET current_stock = GREATEST(current_stock - ?, 0), updated_at = ? WHERE id = ?',
                [$amount, now(), $ingredient->id],
            );
        }
    }
}