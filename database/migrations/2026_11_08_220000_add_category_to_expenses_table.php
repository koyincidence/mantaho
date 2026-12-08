<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            if (! Schema::hasColumn('expenses', 'category')) {
                $table->string('category', 40)->default('Others')->after('description');
            }
            // Kung galing sa restock ng ingredient, para malaman kung saan galing
            if (! Schema::hasColumn('expenses', 'ingredient_id')) {
                $table->foreignId('ingredient_id')->nullable()->after('category')
                    ->constrained('ingredients')->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            if (Schema::hasColumn('expenses', 'ingredient_id')) {
                $table->dropConstrainedForeignId('ingredient_id');
            }
            if (Schema::hasColumn('expenses', 'category')) {
                $table->dropColumn('category');
            }
        });
    }
};