<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tournaments', function (Blueprint $table) {
            $table->integer('knockout_legs')->default(3)->after('has_consolation_knockout');
            $table->integer('knockout_final_legs')->default(5)->after('knockout_legs');
            $table->integer('consolation_legs')->default(3)->after('knockout_final_legs');
            $table->integer('consolation_final_legs')->default(3)->after('consolation_legs');
            $table->integer('knockout_start_score')->default(501)->after('consolation_final_legs');
        });
    }

    public function down(): void
    {
        Schema::table('tournaments', function (Blueprint $table) {
            $table->dropColumn([
                'knockout_legs',
                'knockout_final_legs',
                'consolation_legs',
                'consolation_final_legs',
                'knockout_start_score',
            ]);
        });
    }
};
