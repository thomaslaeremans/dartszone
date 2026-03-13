<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up()
    {
        DB::statement("ALTER TABLE challenges MODIFY COLUMN status VARCHAR(255) NOT NULL DEFAULT 'pending'");
    }

    public function down()
    {
        DB::statement("ALTER TABLE challenges MODIFY COLUMN status ENUM('pending','accepted','declined','cancelled','completed') NOT NULL DEFAULT 'pending'");
    }
};
