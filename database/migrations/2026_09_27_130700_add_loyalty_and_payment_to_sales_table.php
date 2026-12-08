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
    Schema::table('sales', function (Blueprint $table) {
        $table->boolean('has_loyalty_card')->default(false)->after('quantity');
        $table->enum('payment_method', ['cash', 'gcash'])->default('cash')->after('has_loyalty_card');
    });
}

public function down(): void
{
    Schema::table('sales', function (Blueprint $table) {
        $table->dropColumn(['has_loyalty_card', 'payment_method']);
    });
}
};
