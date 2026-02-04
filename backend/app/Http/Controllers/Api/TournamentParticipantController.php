<?php

namespace App\Http\Controllers\Api;

use App\Models\Tournament;
use App\Models\User;
use App\Models\TournamentParticipant;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class TournamentParticipantController extends Controller
{
    public function store(Request $request, Tournament $tournament)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
        ]);

        $participant = TournamentParticipant::create([
            'tournament_id' => $tournament->id,
            'name' => $validated['name'],
            'user_id' => null,
        ]);

        return response()->json([
            'data' => [
                'id' => $participant->id,
                'name' => $participant->name,
            ],
        ]);
    }

    public function join(Request $request, Tournament $tournament)
    {
        $user = $request->user();

        // Check of user al deelnemer is
        $exists = TournamentParticipant::where('tournament_id', $tournament->id)
            ->where('user_id', $user->id)
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Je bent al ingeschreven voor dit toernooi.'
            ], 409);
        }

        $participant = TournamentParticipant::create([
            'tournament_id' => $tournament->id,
            'user_id' => $user->id,
            'name' => null, // user heeft een naam
        ]);

        return response()->json([
            'data' => [
                'id' => $participant->id,
                'name' => $user->name,
                'user_id' => $user->id,
            ]
        ]);
    }

    // user uitschrijven uit tornooi
    public function leave(Request $request, Tournament $tournament)
    {
        $user = $request->user();

        TournamentParticipant::where('tournament_id', $tournament->id)
            ->where('user_id', $user->id)
            ->delete();

        return response()->json([
            'message' => 'Je bent uitgeschreven.'
        ]);
    }
}
