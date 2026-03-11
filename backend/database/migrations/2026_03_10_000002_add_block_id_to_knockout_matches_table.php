<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('knockout_matches', function (Blueprint $table) {
            $table->foreignId('block_id')->nullable()->after('tournament_id')
                  ->constrained('blocks')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('knockout_matches', function (Blueprint $table) {
            $table->dropForeign(['block_id']);
            $table->dropColumn('block_id');
        });
    }
};
