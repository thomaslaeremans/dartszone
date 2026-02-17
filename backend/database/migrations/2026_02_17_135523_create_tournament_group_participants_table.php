<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // tournament_group_participants
        Schema::create('tournament_group_participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained('tournament_groups')->onDelete('cascade');
            $table->foreignId('participant_id')->constrained('tournament_participants')->onDelete('cascade');
            $table->timestamps();

            // Voorkom dat een speler 2x in dezelfde groep zit
            $table->unique(['group_id', 'participant_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tournament_group_participants');
    }
};
