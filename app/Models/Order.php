<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'customer_id',
        'pickup_name',
        'status',
        'fulfillment_type',
        'delivery_address',
        'delivery_lat',
        'delivery_lng',
        'payment_method',
        'total_amount',
        'order_date',
    ];

    protected $casts = [
        'order_date' => 'datetime',
        'delivery_lat' => 'float',
        'delivery_lng' => 'float',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    // Mga add-on na pinili ng customer sa order na ito
    public function addons(): HasMany
    {
        return $this->hasMany(OrderAddon::class);
    }
}