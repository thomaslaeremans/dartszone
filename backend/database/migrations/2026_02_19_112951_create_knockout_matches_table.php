<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('knockout_matches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tournament_id')->constrained()->onDelete('cascade');
            $table->enum('bracket_type', ['main', 'consolation']); // main of troost
            $table->integer('round'); // 1 = finale, 2 = halve finale, 3 = kwart finale, etc.
            $table->integer('position'); // positie in de ronde
            $table->foreignId('player1_id')->nullable()->constrained('tournament_participants')->onDelete('cascade');
            $table->foreignId('player2_id')->nullable()->constrained('tournament_participants')->onDelete('cascade');
            $table->foreignId('winner_id')->nullable()->constrained('tournament_participants')->onDelete('set null');
            $table->enum('status', ['scheduled', 'in_progress', 'completed'])->default('scheduled');
            $table->integer('player1_legs_won')->default(0);
            $table->integer('player2_legs_won')->default(0);
            $table->integer('legs'); // best of X
            $table->integer('start_score'); // 301, 501, etc.
            $table->timestamp('played_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('knockout_matches');
    }
};
