<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('throws', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_id')->constrained()->onDelete('cascade');
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->integer('round_number'); // Welke ronde/beurt
            $table->integer('dart_1')->nullable(); // Eerste dart
            $table->integer('dart_2')->nullable(); // Tweede dart
            $table->integer('dart_3')->nullable(); // Derde dart
            $table->integer('total_score'); // Totaal van deze 3 darts
            $table->integer('remaining_score'); // Score over na deze beurt
            $table->boolean('is_bust')->default(false); // Te veel gegooid
            $table->boolean('is_checkout')->default(false); // Game gewonnen met deze beurt
            $table->timestamps();
            
            $table->index(['game_id', 'user_id', 'round_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('throws');
    }
};
