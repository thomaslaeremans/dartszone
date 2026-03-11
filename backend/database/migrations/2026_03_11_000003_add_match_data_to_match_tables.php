<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('group_matches', function (Blueprint $table) {
            $table->json('match_data')->nullable()->after('player2_average');
            // match_data bevat: { history: [{player, score}], legs_history: [[{player, score}]], checkout_darts: int }
        });

        Schema::table('knockout_matches', function (Blueprint $table) {
            $table->json('match_data')->nullable()->after('player2_average');
        });
    }

    public function down(): void
    {
        Schema::table('group_matches', function (Blueprint $table) {
            $table->dropColumn('match_data');
        });

        Schema::table('knockout_matches', function (Blueprint $table) {
            $table->dropColumn('match_data');
        });
    }
};
