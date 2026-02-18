<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tournament_groups', function (Blueprint $table) {
            $table->integer('legs')->default(1);
            $table->integer('start_score')->default(501);
        });
    }

    public function down(): void
    {
        Schema::table('tournament_groups', function (Blueprint $table) {
            $table->dropColumn(['legs', 'start_score']);
        });
    }
};
