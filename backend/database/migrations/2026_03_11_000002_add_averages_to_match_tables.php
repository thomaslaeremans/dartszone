<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('group_matches', function (Blueprint $table) {
            $table->decimal('player1_average', 6, 2)->nullable()->after('player2_legs_won');
            $table->decimal('player2_average', 6, 2)->nullable()->after('player1_average');
        });

        Schema::table('knockout_matches', function (Blueprint $table) {
            $table->decimal('player1_average', 6, 2)->nullable()->after('player2_legs_won');
            $table->decimal('player2_average', 6, 2)->nullable()->after('player1_average');
        });
    }

    public function down(): void
    {
        Schema::table('group_matches', function (Blueprint $table) {
            $table->dropColumn(['player1_average', 'player2_average']);
        });

        Schema::table('knockout_matches', function (Blueprint $table) {
            $table->dropColumn(['player1_average', 'player2_average']);
        });
    }
};
