<?php

namespace Database\Seeders;

use App\Models\Addon;
use Illuminate\Database\Seeder;

class AddonSeeder extends Seeder
{
    public function run(): void
    {
        $addons = [
            ['name' => 'Extra Sago',    'price' => 5],
            ['name' => 'Extra Arnibal', 'price' => 5],
            ['name' => 'Extra Taho',    'price' => 10],
        ];

        foreach ($addons as $addon) {
            Addon::updateOrCreate(
                ['name' => $addon['name']],
                ['price' => $addon['price'], 'is_active' => true],
            );
        }
    }
}
