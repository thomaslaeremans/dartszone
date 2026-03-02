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
            'current_turn' => 'challenger',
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
        $completedLegs = $challenge->completed_legs ?? [];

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

            // Save the completed leg before resetting
            $completedLegs[] = [
                [
                    'player' => 0,
                    'throws' => $legHistory[0]['throws'],
                ],
                [
                    'player' => 1,
                    'throws' => $legHistory[1]['throws'],
                ],
            ];

            // Check if won match
            $legsToWin = ceil($challenge->best_of / 2);
            if ($matchHistory[$playerIndex]['legs_won'] >= $legsToWin) {
                $challenge->update([
                    'status' => 'completed',
                    'match_history' => $matchHistory,
                    'leg_history' => $legHistory,
                    'stats' => $stats,
                    'completed_legs' => $completedLegs,
                ]);

                // ✅ Save to darts_matches table
                $this->saveToDartsMatches($request, $challenge, $matchHistory, $completedLegs, $stats);

                return response()->json([
                    'challenge' => $challenge->fresh(),
                ]);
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
            'completed_legs' => $completedLegs,
        ]);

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

    private function saveToDartsMatches($request, $challenge, $matchHistory, $completedLegs, $stats)
    {
        // Determine winner
        $winner = $matchHistory[0]['legs_won'] > $matchHistory[1]['legs_won']
            ? $challenge->challenger->name
            : $challenge->opponent->name;

        // ✅ Convert completed_legs to the correct format
        $formattedLegsHistory = [];
        foreach ($completedLegs as $leg) {
            $legThrows = [];
            $maxThrows = max(count($leg[0]['throws']), count($leg[1]['throws']));

            for ($i = 0; $i < $maxThrows; $i++) {
                // Add player 0's throw
                if (isset($leg[0]['throws'][$i])) {
                    $legThrows[] = ['player' => 0, 'score' => $leg[0]['throws'][$i]];
                }
                // Add player 1's throw
                if (isset($leg[1]['throws'][$i])) {
                    $legThrows[] = ['player' => 1, 'score' => $leg[1]['throws'][$i]];
                }
            }

            $formattedLegsHistory[] = $legThrows;
        }

        // Bereken alle stats uit formattedLegsHistory
        $first9 = [0, 0];
        $total140s = [0, 0];
        $highestCheckout = [0, 0];

        for ($playerIdx = 0; $playerIdx < 2; $playerIdx++) {
            $allThrows = [];
            foreach ($formattedLegsHistory as $leg) {
                foreach ($leg as $throw) {
                    if ($throw['player'] === $playerIdx) {
                        $allThrows[] = $throw['score'];
                    }
                }
            }

            // First 9
            $firstThree = array_slice($allThrows, 0, 3);
            $darts = count($firstThree) * 3;
            if ($darts > 0) {
                $first9[$playerIdx] = round((array_sum($firstThree) / $darts) * 3, 2);
            }

            // 140+
            $total140s[$playerIdx] = count(array_filter($allThrows, fn($s) => $s >= 140 && $s < 180));

            // Highest checkout (laatste gooi van elke leg die door deze speler gewonnen is)
            foreach ($formattedLegsHistory as $leg) {
                if (empty($leg)) continue;
                $last = end($leg);
                if ($last['player'] === $playerIdx && $last['score'] > $highestCheckout[$playerIdx]) {
                    $highestCheckout[$playerIdx] = $last['score'];
                }
            }
        }

        // Prepare match data
        $matchData = [
            'settings' => [
                'mode' => 'classic',
                'startScore' => (string)$challenge->start_score,
                'bestOf' => (string)$challenge->best_of,
                'players' => [$challenge->challenger->name, $challenge->opponent->name],
                'botAverage' => null,
            ],
            'winner' => $winner,
            'legsWon' => [$matchHistory[0]['legs_won'], $matchHistory[1]['legs_won']],
            'matchHistory' => $formattedLegsHistory,
            'legsHistory' => $formattedLegsHistory,
            'stats' => [
                'averages' => [$stats[0]['average'], $stats[1]['average']],
                'first9' => $first9,
                'dartsThrown' => [$stats[0]['total_throws'] * 3, $stats[1]['total_throws'] * 3],
                '180s' => [$stats[0]['total_180s'], $stats[1]['total_180s']],
                '140s' => $total140s,
                'highestCheckout' => $highestCheckout,
            ],
            'players' => [
                ['userId' => $challenge->challenger_id, 'index' => 0],
                ['userId' => $challenge->opponent_id, 'index' => 1],
            ],
        ];

        // Call the existing DartsMatchController
        $matchController = new DartsMatchController();
        $fakeRequest = new \Illuminate\Http\Request($matchData);
        $fakeRequest->setUserResolver(fn() => $request->user());

        $matchController->store($fakeRequest);
    }
}
