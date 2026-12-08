<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
   public function up(): void
{
    Schema::rename('ingredients', 'raw_materials');
    Schema::rename('product_size_ingredients', 'product_size_materials');
    Schema::dropIfExists('product_ingredients');
}

public function down(): void
{
    Schema::rename('product_size_materials', 'product_size_ingredients');
    Schema::rename('raw_materials', 'ingredients');
}
};
