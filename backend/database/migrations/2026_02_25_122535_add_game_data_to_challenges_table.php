<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('challenges', function (Blueprint $table) {
            $table->json('match_history')->nullable();
            $table->json('leg_history')->nullable();
            $table->json('stats')->nullable();
            $table->integer('current_leg')->default(0);
            $table->string('current_turn')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('challenges', function (Blueprint $table) {
            $table->dropColumn(['match_history', 'leg_history', 'stats', 'current_leg', 'current_turn']);
        });
    }
};
