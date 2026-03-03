<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up()
    {
        DB::statement("ALTER TABLE challenges ALTER COLUMN status TYPE VARCHAR(255)");
        DB::statement("ALTER TABLE challenges ALTER COLUMN status SET DEFAULT 'pending'");
    }

    public function down()
    {
        // nothing to revert
    }
};
