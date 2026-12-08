<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Sale extends Model
{
    protected $fillable = [
        'order_id',
        'product_id',
        'product_size_id',
        'flavor_id',
        'quantity',
        'has_loyalty_card',
        'payment_method',
        'total_price',
        'sale_date',
    ];

    protected $casts = [
        'sale_date' => 'datetime',
        'has_loyalty_card' => 'boolean',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function productSize(): BelongsTo
    {
        return $this->belongsTo(ProductSize::class);
    }

    public function flavor(): BelongsTo
    {
        return $this->belongsTo(ProductFlavor::class, 'flavor_id');
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}