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

            // Basis informatie
            $table->string('name');
            $table->text('description')->nullable();
            $table->enum('tournament_type', ['enkel', 'dubbel']);
            $table->enum('gender', ['heren', 'dames', 'gemengd', 'aspiranten', 'junioren', 'g-darts', 'ander']);
            $table->date('start_date');
            $table->time('start_time');

            // Toernooi instellingen
            $table->integer('max_players')->default(16);
            $table->boolean('has_group_stage')->default(false);
            $table->boolean('has_consolation_knockout')->default(false);

            // Registratie & opties
            $table->boolean('allow_online_registration')->default(true);
            $table->date('registration_deadline_date')->nullable();
            $table->time('registration_deadline_time')->nullable();
            $table->decimal('registration_fee', 8, 2)->nullable();
            $table->boolean('tablet_scoring')->default(false);
            $table->boolean('money_in_out')->default(false);

            // Locatie (foreign key naar addresses)
            $table->foreignId('address_id')->constrained('addresses')->onDelete('cascade');

            // Organisator
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tournaments');
    }
};
