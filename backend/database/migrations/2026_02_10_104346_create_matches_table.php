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
        Schema::create('matches', function (Blueprint $table) {
            $table->id();
            $table->text('settings');        // ← TEXT niet JSON
            $table->string('winner');
            $table->text('legs_won');        // ← TEXT niet JSON
            $table->text('match_history');   // ← TEXT niet JSON
            $table->text('legs_history');    // ← TEXT niet JSON
            $table->text('stats');           // ← TEXT niet JSON
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('matches');
    }
};
