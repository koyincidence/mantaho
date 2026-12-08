<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockAdjustment extends Model
{
    protected $fillable = [
        'raw_material_id',
        'quantity',
        'reason',
        'note',
        'user_id',
    ];

    protected $casts = [
        'quantity' => 'float',
    ];

    public function material(): BelongsTo
    {
        return $this->belongsTo(Ingredient::class, 'raw_material_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}