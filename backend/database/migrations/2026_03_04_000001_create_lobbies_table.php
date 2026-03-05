<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lobbies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('host_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('guest_id')->nullable()->constrained('users')->onDelete('set null');
            $table->integer('start_score')->default(501);
            $table->integer('best_of')->default(3);
            $table->enum('status', ['open', 'pending', 'active', 'completed', 'cancelled'])->default('open');
            $table->unsignedBigInteger('match_id')->nullable();
            $table->json('match_history')->nullable();
            $table->json('leg_history')->nullable();
            $table->json('stats')->nullable();
            $table->json('completed_legs')->nullable();
            $table->integer('current_leg')->default(0);
            $table->enum('current_turn', ['host', 'guest'])->default('host');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lobbies');
    }
};
