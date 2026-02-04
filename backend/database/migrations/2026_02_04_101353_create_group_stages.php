<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('group_stages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tournament_id')->constrained()->onDelete('cascade');
            $table->integer('best_of')->default(3); // 3, 5 of 7
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('group_stages');
    }
};
