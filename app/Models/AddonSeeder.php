<?php

namespace Database\Seeders;

use App\Models\Addon;
use Illuminate\Database\Seeder;

class AddonSeeder extends Seeder
{
    /**
     * Ito ang listahan ng add-ons. Palitan ang pangalan at presyo ayon sa gusto mo.
     * Ligtas patakbuhin nang maraming beses: hindi nagdodoble ang add-on na may parehong pangalan.
     */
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