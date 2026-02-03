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
            'game_type' => '501',
            'format' => 'double_elimination',
            'status' => 'upcoming',
            'max_participants' => 32,
            'legs_per_match' => 3,
            'created_by' => 1,
            'winner_id' => null,
            'registration_opens_at' => Carbon::now()->addDays(2),
            'registration_closes_at' => Carbon::now()->addDays(7),
            'starts_at' => Carbon::now()->addDays(10),
            'completed_at' => null,
            'address_id' => 1,
        ]);

        // IN PROGRESS
        Tournament::create([
            'name' => 'Summer Masters',
            'description' => 'Toernooi is momenteel bezig.',
            'game_type' => '501',
            'format' => 'double_elimination',
            'status' => 'in_progress',
            'max_participants' => 24,
            'legs_per_match' => 5,
            'created_by' => 1,
            'winner_id' => null,
            'registration_opens_at' => Carbon::now()->subDays(10),
            'registration_closes_at' => Carbon::now()->subDays(5),
            'starts_at' => Carbon::now()->subDay(),
            'completed_at' => null,
            'address_id' => 1,
        ]);

        // COMPLETED
        Tournament::create([
            'name' => 'Autumn Finals',
            'description' => 'Het toernooi is succesvol afgerond.',
            'game_type' => '501',
            'format' => 'double_elimination',
            'status' => 'completed',
            'max_participants' => 32,
            'legs_per_match' => 3,
            'created_by' => 1,
            'winner_id' => 2,
            'registration_opens_at' => Carbon::now()->subMonths(2),
            'registration_closes_at' => Carbon::now()->subMonths(2)->addDays(5),
            'starts_at' => Carbon::now()->subMonths(2)->addDays(10),
            'completed_at' => Carbon::now()->subMonths(2)->addDays(12),
            'address_id' => 1,
        ]);
    }
}
