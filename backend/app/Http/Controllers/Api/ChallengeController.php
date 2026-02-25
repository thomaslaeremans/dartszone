<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Challenge;
use Illuminate\Http\Request;

class ChallengeController extends Controller
{
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        // Haal ALLE uitdagingen op waar deze user bij betrokken is
        $challenges = Challenge::where(function ($query) use ($userId) {
            $query->where('opponent_id', $userId)  // Uitdagingen die JIJ hebt ontvangen
                ->orWhere('challenger_id', $userId); // Uitdagingen die JIJ hebt verstuurd
        })
            ->with('challenger')
            ->latest()
            ->get();

        return response()->json(['challenges' => $challenges]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'opponent_id' => 'required|exists:users,id',
            'start_score' => 'required|integer|min:101',
            'best_of' => 'required|integer|min:1|max:99',
        ]);

        // Check of niet jezelf uitdaagt
        if ($validated['opponent_id'] == $request->user()->id) {
            return response()->json(['message' => 'Je kunt jezelf niet uitdagen'], 400);
        }

        // Check of al een pending challenge bestaat
        $existing = Challenge::where('challenger_id', $request->user()->id)
            ->where('opponent_id', $validated['opponent_id'])
            ->where('status', 'pending')
            ->first();

        if ($existing) {
            return response()->json(['message' => 'Je hebt al een uitdaging verstuurd naar deze speler'], 400);
        }

        $challenge = Challenge::create([
            'challenger_id' => $request->user()->id,
            'opponent_id' => $validated['opponent_id'],
            'start_score' => $validated['start_score'],
            'best_of' => $validated['best_of'],
        ]);

        // TODO: Broadcast event naar opponent

        return response()->json([
            'message' => 'Uitdaging verstuurd!',
            'challenge' => $challenge->load('opponent'),
        ]);
    }

    public function accept(Request $request, $id)
    {
        $challenge = Challenge::where('id', $id)
            ->where('opponent_id', $request->user()->id)
            ->where('status', 'pending')
            ->firstOrFail();

        // Initialize match history
        $matchHistory = [
            [
                'player' => $challenge->challenger->name,
                'score' => $challenge->start_score,
                'legs_won' => 0,
            ],
            [
                'player' => $challenge->opponent->name,
                'score' => $challenge->start_score,
                'legs_won' => 0,
            ],
        ];

        // Initialize leg history
        $legHistory = [
            [
                'player' => $challenge->challenger->name,
                'throws' => [],
            ],
            [
                'player' => $challenge->opponent->name,
                'throws' => [],
            ],
        ];

        // Initialize stats
        $stats = [
            [
                'player' => $challenge->challenger->name,
                'average' => 0,
                'total_throws' => 0,
                'total_score' => 0,
                'highest_checkout' => 0,
                'total_180s' => 0,
            ],
            [
                'player' => $challenge->opponent->name,
                'average' => 0,
                'total_throws' => 0,
                'total_score' => 0,
                'highest_checkout' => 0,
                'total_180s' => 0,
            ],
        ];

        $challenge->update([
            'status' => 'accepted',
            'match_history' => $matchHistory,
            'leg_history' => $legHistory,
            'stats' => $stats,
            'current_leg' => 0,
            'current_turn' => 'challenger', // Challenger begint
        ]);

        return response()->json([
            'message' => 'Uitdaging geaccepteerd!',
            'challenge' => $challenge->fresh(),
        ]);
    }

    public function decline(Request $request, $id)
    {
        $challenge = Challenge::where('id', $id)
            ->where('opponent_id', $request->user()->id)
            ->where('status', 'pending')
            ->firstOrFail();

        $challenge->update(['status' => 'declined']);

        return response()->json(['message' => 'Uitdaging geweigerd']);
    }

    public function throw(Request $request, $id)
    {
        $validated = $request->validate([
            'score' => 'required|integer|min:0|max:180',
        ]);

        $challenge = Challenge::findOrFail($id);

        // Check if it's this player's turn
        $userId = $request->user()->id;
        $isChallenger = $userId === $challenge->challenger_id;
        $expectedTurn = $challenge->current_turn;

        if (($expectedTurn === 'challenger' && !$isChallenger) ||
            ($expectedTurn === 'opponent' && $isChallenger)
        ) {
            return response()->json(['message' => 'Het is niet jouw beurt'], 400);
        }

        $matchHistory = $challenge->match_history;
        $legHistory = $challenge->leg_history;
        $stats = $challenge->stats;

        $playerIndex = $isChallenger ? 0 : 1;

        // Update current score
        $matchHistory[$playerIndex]['score'] -= $validated['score'];

        // Add throw to leg history
        $legHistory[$playerIndex]['throws'][] = $validated['score'];

        // Update stats
        $stats[$playerIndex]['total_throws']++;
        $stats[$playerIndex]['total_score'] += $validated['score'];
        $stats[$playerIndex]['average'] = round(
            $stats[$playerIndex]['total_score'] / $stats[$playerIndex]['total_throws'],
            2
        );

        if ($validated['score'] === 180) {
            $stats[$playerIndex]['total_180s']++;
        }

        // Check if won leg
        if ($matchHistory[$playerIndex]['score'] === 0) {
            $matchHistory[$playerIndex]['legs_won']++;

            // Check if won match
            $legsToWin = ceil($challenge->best_of / 2);
            if ($matchHistory[$playerIndex]['legs_won'] >= $legsToWin) {
                $challenge->update(['status' => 'completed']);
            } else {
                // Reset for next leg
                $matchHistory[0]['score'] = $challenge->start_score;
                $matchHistory[1]['score'] = $challenge->start_score;
                $legHistory[0]['throws'] = [];
                $legHistory[1]['throws'] = [];
            }
        }

        // Switch turn
        $nextTurn = $challenge->current_turn === 'challenger' ? 'opponent' : 'challenger';

        $challenge->update([
            'match_history' => $matchHistory,
            'leg_history' => $legHistory,
            'stats' => $stats,
            'current_turn' => $nextTurn,
        ]);

        // TODO: Broadcast update to both players

        return response()->json([
            'challenge' => $challenge->fresh(),
        ]);
    }

    public function show($id)
    {
        $challenge = Challenge::with(['challenger', 'opponent'])->findOrFail($id);

        return response()->json([
            'challenge' => $challenge
        ]);
    }
}
