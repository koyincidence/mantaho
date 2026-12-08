<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Ilan ang nauubos sa BAWAT cup, kahit anong size (hal. straw = 1). Walang laman = hindi kasama sa bawat cup.
        Schema::table('raw_materials', function (Blueprint $table) {
            $table->decimal('per_cup_quantity', 8, 2)->nullable()->after('low_stock_threshold');
        });

        // Ang straw na nasa listahan na: gawing 1 kada cup at ikabit sa lahat ng size
        $straws = DB::table('raw_materials')->whereRaw('LOWER(name) LIKE ?', ['%straw%'])->get(['id']);
        $sizeIds = DB::table('product_sizes')->pluck('id');
        $withTimestamps = Schema::hasColumn('product_size_materials', 'created_at');

        foreach ($straws as $straw) {
            DB::table('raw_materials')->where('id', $straw->id)->whereNull('per_cup_quantity')->update(['per_cup_quantity' => 1]);

            foreach ($sizeIds as $sizeId) {
                $row = ['product_size_id' => $sizeId, 'ingredient_id' => $straw->id, 'quantity_used' => 1];
                if ($withTimestamps) {
                    $row['created_at'] = now();
                    $row['updated_at'] = now();
                }
                DB::table('product_size_materials')->insertOrIgnore($row);
            }
        }
    }

    public function down(): void
    {
        Schema::table('raw_materials', function (Blueprint $table) {
            $table->dropColumn('per_cup_quantity');
        });
    }
};