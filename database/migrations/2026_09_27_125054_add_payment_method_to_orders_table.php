<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // pickup | delivery
            if (! Schema::hasColumn('orders', 'fulfillment_type')) {
                $table->string('fulfillment_type', 20)->default('pickup');
            }

            // cash | gcash. May payment_method na pala sa Order model, kaya
            // idinadagdag lang ito kung wala pa sa table.
            if (! Schema::hasColumn('orders', 'payment_method')) {
                $table->string('payment_method', 20)->default('cash');
            }

            // required lang kapag delivery
            if (! Schema::hasColumn('orders', 'delivery_address')) {
                $table->text('delivery_address')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['fulfillment_type', 'delivery_address']);
            // Hindi dinadrop ang payment_method dahil maaaring umiral na ito bago ang migration na ito.
        });
    }
};