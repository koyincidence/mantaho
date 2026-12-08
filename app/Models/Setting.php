<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = ['key', 'value'];

    public static function get(string $key, ?string $default = null): ?string
    {
        return static::where('key', $key)->value('value') ?? $default;
    }

    public static function put(string $key, string $value): void
    {
        static::updateOrCreate(['key' => $key], ['value' => $value]);
    }

    public static function onlineOrderingEnabled(): bool
    {
        return static::get('online_ordering', '1') === '1';
    }

    public static function setOnlineOrdering(bool $enabled): void
    {
        static::put('online_ordering', $enabled ? '1' : '0');
    }
}