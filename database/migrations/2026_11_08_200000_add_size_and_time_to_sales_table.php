<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            // Para malaman kung anong size (munti/sulit/malaki) ang nabenta
            if (! Schema::hasColumn('sales', 'product_size_id')) {
                $table->foreignId('product_size_id')->nullable()->after('product_id')
                    ->constrained('product_sizes')->nullOnDelete();
            }
        });

        // Para may oras na (hindi laging 8:00 AM)
        Schema::table('sales', function (Blueprint $table) {
            $table->dateTime('sale_date')->change();
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            if (Schema::hasColumn('sales', 'product_size_id')) {
                $table->dropConstrainedForeignId('product_size_id');
            }
        });
    }
};