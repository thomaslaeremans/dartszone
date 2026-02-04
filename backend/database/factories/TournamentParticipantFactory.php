<?php

namespace Database\Factories;

use App\Models\Tournament;
use App\Models\User;
use App\Models\TournamentParticipant;
use Illuminate\Database\Eloquent\Factories\Factory;

class TournamentParticipantFactory extends Factory
{
    protected $model = TournamentParticipant::class;

    public function definition()
    {
        return [
            'tournament_id' => Tournament::factory(),
            'user_id' => User::factory(),
        ];
    }
}
