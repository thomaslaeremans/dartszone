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
        Schema::create('match_players', function (Blueprint $table) {
            $table->id();

            $table->foreignId('match_id')
                ->constrained()
                ->onDelete('cascade');

            // user_id mag NULL zijn → guest player
            $table->foreignId('user_id')
                ->nullable()
                ->constrained()
                ->onDelete('cascade');

            $table->unsignedTinyInteger('player_index'); // 0 of 1

            // Statistieken van deze speler in deze match
            $table->unsignedInteger('legs_won')->default(0);
            $table->unsignedInteger('darts_thrown')->default(0);
            $table->unsignedInteger('score_180s')->default(0);
            $table->unsignedInteger('score_140s')->default(0);
            $table->decimal('average', 6, 2)->default(0);
            $table->decimal('first9', 6, 2)->default(0);

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('match_players');
    }
};
