<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tournament_groups', function (Blueprint $table) {
            $table->integer('qualifiers_per_group')->default(2)->after('start_score');
            $table->integer('knockout_legs')->default(3)->after('qualifiers_per_group');
            $table->integer('knockout_final_legs')->default(5)->after('knockout_legs');
            $table->integer('consolation_legs')->default(3)->after('knockout_final_legs');
            $table->integer('consolation_final_legs')->default(3)->after('consolation_legs');
        });
    }

    public function down(): void
    {
        Schema::table('tournament_groups', function (Blueprint $table) {
            $table->dropColumn([
                'qualifiers_per_group',
                'knockout_legs',
                'knockout_final_legs',
                'consolation_legs',
                'consolation_final_legs',
            ]);
        });
    }
};
