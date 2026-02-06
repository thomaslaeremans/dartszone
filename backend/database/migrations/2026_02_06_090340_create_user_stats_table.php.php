<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_stats', function (Blueprint $table) {
            $table->id();

            // Relatie met users
            $table->foreignId('user_id')
                ->constrained()
                ->onDelete('cascade');

            // Statistieken
            $table->unsignedInteger('total_games')->default(0);
            $table->decimal('win_percentage', 5, 2)->default(0); // bv. 62.50%
            $table->unsignedInteger('total_180s')->default(0);
            $table->unsignedInteger('highest_checkout')->default(0);
            $table->decimal('average_score', 6, 2)->default(0);

            // Nieuwe kolom: totaal aantal gegooide darts
            $table->unsignedInteger('total_darts_thrown')->default(0);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_stats');
    }
};
