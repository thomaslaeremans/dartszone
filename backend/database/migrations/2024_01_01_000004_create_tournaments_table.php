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

            // Basisinfo
            $table->string('name');
            $table->text('description')->nullable();

            // Relaties
            $table->foreignId('address_id')->constrained('addresses')->onDelete('cascade');
            $table->foreignId('created_by')->constrained('users')->onDelete('cascade');

            // Instellingen
            $table->integer('max_participants')->default(16);
            $table->boolean('has_group_stage')->default(true);

            // Status
            $table->enum('status', ['upcoming', 'in_progress', 'completed'])->default('upcoming');

            // Tijdstippen
            $table->timestamp('registration_opens_at')->nullable();
            $table->timestamp('registration_closes_at')->nullable();
            $table->timestamp('starts_at')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tournaments');
    }
};
