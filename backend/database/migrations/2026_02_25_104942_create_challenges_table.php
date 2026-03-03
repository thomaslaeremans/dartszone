<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('challenges', function (Blueprint $table) {
            $table->id();
            $table->foreignId('challenger_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('opponent_id')->constrained('users')->onDelete('cascade');
            $table->integer('start_score')->default(501);
            $table->integer('best_of')->default(3);
            $table->enum('status', ['pending', 'accepted', 'declined', 'cancelled', 'completed'])->default('pending');
            $table->unsignedBigInteger('match_id')->nullable();
            $table->timestamps();
        });

        Schema::table('challenges', function (Blueprint $table) {
            $table->foreign('match_id')->references('id')->on('darts_matches')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('challenges');
    }
};
