<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Tournament;
use App\Models\User;
use App\Models\TournamentParticipant;

class TournamentParticipantSeeder extends Seeder
{
    public function run(): void
    {
        // Pak een bestaand toernooi of maak er één
        $tournament = Tournament::first() ?? Tournament::factory()->create();

        // Maak 16 testspelers
        for ($i = 1; $i <= 16; $i++) {
            $user = User::factory()->create([
                'name' => "Speler $i",
            ]);

            TournamentParticipant::create([
                'tournament_id' => $tournament->id,
                'user_id' => $user->id,
            ]);
        }
    }
}
