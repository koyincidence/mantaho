<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Ingredient extends Model
{
    use HasFactory;

    // Pinalitan ang pangalan ng table: ingredients -> raw_materials
    protected $table = 'raw_materials';

    protected $fillable = [
        'name',
        'unit',
        'current_stock',
        'starting_stock',
        'low_stock_threshold',
        'per_cup_quantity',
    ];

    protected $casts = [
        'per_cup_quantity' => 'float',
    ];

    /**
     * Mga size na gumagamit ng material na ito (recipe).
     */
    public function sizes(): BelongsToMany
    {
        return $this->belongsToMany(ProductSize::class, 'product_size_materials', 'ingredient_id', 'product_size_id')
            ->withPivot('quantity_used')
            ->withTimestamps();
    }

    /**
     * Kung may "per cup" (hal. straw): ikabit sa LAHAT ng size, at i-update ang dami.
     */
    public function applyToAllSizes(): void
    {
        if ($this->per_cup_quantity === null) {
            return;
        }

        $payload = ProductSize::pluck('id')
            ->mapWithKeys(fn ($id) => [$id => ['quantity_used' => $this->per_cup_quantity]])
            ->all();

        $this->sizes()->syncWithoutDetaching($payload);
    }
}