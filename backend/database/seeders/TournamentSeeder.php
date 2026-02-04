<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Tournament;
use Carbon\Carbon;

class TournamentSeeder extends Seeder
{
    public function run(): void
    {
        // UPCOMING
        Tournament::create([
            'name' => 'Winter Championship',
            'description' => 'Een spannend darts toernooi voor gevorderde spelers.',
            'status' => 'upcoming',
            'max_participants' => 32,
            'has_group_stage' => false,
            'created_by' => 1,
            'address_id' => 1,
            'registration_opens_at' => Carbon::now()->addDays(2),
            'registration_closes_at' => Carbon::now()->addDays(7),
            'starts_at' => Carbon::now()->addDays(10),
        ]);

        // IN PROGRESS
        Tournament::create([
            'name' => 'Summer Masters',
            'description' => 'Toernooi is momenteel bezig.',
            'status' => 'in_progress',
            'max_participants' => 24,
            'has_group_stage' => true,
            'created_by' => 1,
            'address_id' => 1,
            'registration_opens_at' => Carbon::now()->subDays(10),
            'registration_closes_at' => Carbon::now()->subDays(5),
            'starts_at' => Carbon::now()->subDay(),
        ]);

        // COMPLETED
        Tournament::create([
            'name' => 'Autumn Finals',
            'description' => 'Het toernooi is succesvol afgerond.',
            'status' => 'completed',
            'max_participants' => 32,
            'has_group_stage' => false,
            'created_by' => 1,
            'address_id' => 1,
            'registration_opens_at' => Carbon::now()->subMonths(2),
            'registration_closes_at' => Carbon::now()->subMonths(2)->addDays(5),
            'starts_at' => Carbon::now()->subMonths(2)->addDays(10),
        ]);
    }
}
