<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Recipe kada SIZE: ilang ingredient ang nauubos sa 1 cup ng size na iyon.
        Schema::create('product_size_ingredients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_size_id')->constrained()->cascadeOnDelete();
            $table->foreignId('ingredient_id')->constrained()->cascadeOnDelete();
            $table->decimal('quantity_used', 10, 2);
            $table->timestamps();

            $table->unique(['product_size_id', 'ingredient_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_size_ingredients');
    }
};