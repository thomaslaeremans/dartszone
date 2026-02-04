<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('addresses', function (Blueprint $table) {
            $table->id();
            $table->string('street');        // straat
            $table->string('house_number');  // huisnummer
            $table->string('bus_number')->nullable();
            $table->string('postal_code');   // postcode
            $table->string('city');          // gemeente
            $table->string('country');       // land
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('addresses');
    }
};
