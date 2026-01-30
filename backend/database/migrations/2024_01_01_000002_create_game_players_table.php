<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('game_players', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_id')->constrained()->onDelete('cascade');
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->integer('position')->default(1); // Speler 1, 2, 3, etc.
            $table->integer('current_score')->default(501); // Huidige score in game
            $table->integer('legs_won')->default(0);
            $table->integer('darts_thrown')->default(0);
            $table->integer('total_score')->default(0); // Totaal aantal punten gescoord
            $table->decimal('average', 5, 2)->default(0); // 3-dart average
            $table->integer('checkout_attempts')->default(0);
            $table->integer('successful_checkouts')->default(0);
            $table->integer('highest_checkout')->default(0);
            $table->integer('ton_80s')->default(0); // 180 scores
            $table->integer('ton_40_plus')->default(0); // 140+ scores
            $table->integer('ton_plus')->default(0); // 100+ scores
            $table->boolean('is_winner')->default(false);
            $table->timestamps();
            
            // Ensure unique player per game
            $table->unique(['game_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_players');
    }
};
