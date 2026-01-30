<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tournaments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();
            $table->enum('game_type', ['501', '301', 'cricket'])->default('501');
            $table->enum('format', ['single_elimination', 'double_elimination', 'round_robin'])->default('single_elimination');
            $table->enum('status', ['upcoming', 'registration', 'in_progress', 'completed', 'cancelled'])->default('upcoming');
            $table->integer('max_participants')->default(16);
            $table->integer('legs_per_match')->default(3); // Best of 3
            $table->foreignId('created_by')->constrained('users')->onDelete('cascade');
            $table->foreignId('winner_id')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('registration_opens_at')->nullable();
            $table->timestamp('registration_closes_at')->nullable();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tournaments');
    }
};
