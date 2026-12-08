<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Sinisiguro nito na lahat ng checkout columns ay nasa `orders`.
     * Dinadagdag lang ang mga kulang, kaya safe i-run kahit anong ayos ng mga naunang migration.
     */
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            if (! Schema::hasColumn('orders', 'fulfillment_type')) {
                $table->string('fulfillment_type', 20)->default('pickup');
            }
            if (! Schema::hasColumn('orders', 'payment_method')) {
                $table->string('payment_method', 20)->default('cash');
            }
            if (! Schema::hasColumn('orders', 'delivery_address')) {
                $table->text('delivery_address')->nullable();
            }
            if (! Schema::hasColumn('orders', 'delivery_lat')) {
                $table->decimal('delivery_lat', 10, 7)->nullable();
            }
            if (! Schema::hasColumn('orders', 'delivery_lng')) {
                $table->decimal('delivery_lng', 10, 7)->nullable();
            }
        });
    }

    public function down(): void
    {
        // Intentionally empty: pag-aari ng mga naunang migration ang mga column na ito.
    }
};