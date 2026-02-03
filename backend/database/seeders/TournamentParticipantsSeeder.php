<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TournamentParticipantsSeeder extends Seeder
{
    public function run(): void
    {
        // Aantal tournaments en users in je DB
        $tournamentCount = DB::table('tournaments')->count();
        $userCount = DB::table('users')->count();

        if ($tournamentCount === 0 || $userCount === 0) {
            return;
        }

        $statuses = ['registered', 'confirmed', 'eliminated', 'withdrawn'];

        // Voor elk toernooi 5–12 deelnemers genereren
        for ($t = 1; $t <= $tournamentCount; $t++) {

            // Random aantal deelnemers
            $participants = rand(5, 12);

            // Random unieke users selecteren
            $userIds = DB::table('users')
                ->inRandomOrder()
                ->limit($participants)
                ->pluck('id');

            $seed = 1;

            foreach ($userIds as $userId) {
                DB::table('tournament_participants')->insert([
                    'tournament_id' => $t,
                    'user_id' => $userId,
                    'seed' => $seed++,
                    'status' => $statuses[array_rand($statuses)],
                    'matches_played' => rand(0, 5),
                    'matches_won' => rand(0, 3),
                    'matches_lost' => rand(0, 3),
                    'final_position' => null,
                    'registered_at' => now()->subDays(rand(1, 30)),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }
}
