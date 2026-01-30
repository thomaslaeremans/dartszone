<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cricket_scores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_id')->constrained()->onDelete('cascade');
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->integer('score_15')->default(0); // Marks on 15
            $table->integer('score_16')->default(0); // Marks on 16
            $table->integer('score_17')->default(0); // Marks on 17
            $table->integer('score_18')->default(0); // Marks on 18
            $table->integer('score_19')->default(0); // Marks on 19
            $table->integer('score_20')->default(0); // Marks on 20
            $table->integer('score_bull')->default(0); // Marks on bull
            $table->integer('points')->default(0); // Total points scored
            $table->timestamps();
            
            $table->unique(['game_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cricket_scores');
    }
};
