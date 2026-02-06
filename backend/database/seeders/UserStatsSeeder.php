<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\UserStats;

class UserStatsSeeder extends Seeder
{
    public function run(): void
    {
        // Loop door alle users
        User::all()->each(function ($user) {

            // Random stats genereren
            $totalGames = rand(10, 200);
            $wins = rand(0, $totalGames);
            $winPercentage = $totalGames > 0
                ? ($wins / $totalGames) * 100
                : 0;

            UserStats::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'total_games'        => $totalGames,
                    'win_percentage'     => round($winPercentage, 2),
                    'total_180s'         => rand(0, $totalGames * 3),
                    'highest_checkout'   => rand(0, 170),
                    'average_score'      => rand(40, 100) + rand(0, 99) / 100,
                    'total_darts_thrown' => $totalGames * rand(45, 90), // realistisch bereik
                ]
            );
        });
    }
}
