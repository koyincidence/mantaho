<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ingredients', function (Blueprint $table) {
            // Stock level noong huling restock (o noong ginawa). Ito ang "full" para sa current/starting at sa kulay ng bar.
            $table->decimal('starting_stock', 12, 2)->nullable()->after('current_stock');
        });

        // Para sa mga dati nang ingredient, ang kasalukuyang stock muna ang starting stock
        DB::table('ingredients')->update(['starting_stock' => DB::raw('current_stock')]);
    }

    public function down(): void
    {
        Schema::table('ingredients', function (Blueprint $table) {
            $table->dropColumn('starting_stock');
        });
    }
};