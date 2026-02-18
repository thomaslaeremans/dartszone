<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('group_matches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained('tournament_groups')->onDelete('cascade');
            $table->foreignId('player1_id')->constrained('tournament_participants')->onDelete('cascade');
            $table->foreignId('player2_id')->constrained('tournament_participants')->onDelete('cascade');
            $table->integer('match_number');
            $table->enum('status', ['scheduled', 'in_progress', 'completed'])->default('scheduled');
            $table->foreignId('winner_id')->nullable()->constrained('tournament_participants')->onDelete('set null');
            $table->integer('player1_legs_won')->default(0);
            $table->integer('player2_legs_won')->default(0);
            $table->timestamp('played_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('group_matches');
    }
};
