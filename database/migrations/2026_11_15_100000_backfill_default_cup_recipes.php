<?php

use App\Models\ProductSize;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // Lahat ng size na walang recipe ay bibigyan ng tamang cup (munti=Small, sulit=Medium, malaki=Large)
        ProductSize::all()->each(fn (ProductSize $size) => $size->applyDefaultCup());
    }

    public function down(): void
    {
        // walang ibabalik
    }
};