<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DartThrow;
use App\Models\Game;
use App\Models\GamePlayer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class GameController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'game_type' => 'required|in:170,301,501,701,cricket',
            'starting_score' => 'required|integer',
            'legs_to_win' => 'required|integer',
            'player_throws' => 'required|array',
            'player_legs_won' => 'required|integer',
            'opponent_legs_won' => 'required|integer',
            'winner' => 'required|string',
            'player_average' => 'required|numeric',
        ]);

        try {
            DB::beginTransaction();

            // Create game
            $game = Game::create([
                'game_type' => $validated['game_type'],
                'status' => 'completed',
                'winner_id' => $validated['winner'] === 'player' ? $request->user()->id : null,
                'starting_score' => $validated['starting_score'],
                'checkout_type' => 'straight_out',
                'legs' => $validated['legs_to_win'],
                'started_at' => now()->subMinutes(count($validated['player_throws'])),
                'completed_at' => now(),
            ]);

            // Calculate stats
            $playerStats = $this->calculatePlayerStats(
                $validated['player_throws'],
                $validated['player_legs_won'],
                $validated['winner'] === 'player'
            );

            // Create ONLY player record (not opponent/computer)
            GamePlayer::create([
                'game_id' => $game->id,
                'user_id' => $request->user()->id,
                'position' => 1,
                'current_score' => count($validated['player_throws']) > 0
                    ? ($validated['player_throws'][count($validated['player_throws']) - 1]['remaining'] ?? 0)
                    : 0, // ← FIX: check if array is not empty
                'legs_won' => $validated['player_legs_won'],
                'darts_thrown' => count($validated['player_throws']) * 3,
                'total_score' => $playerStats['total_score'],
                'average' => $validated['player_average'],
                'highest_checkout' => $playerStats['highest_checkout'],
                'ton_80s' => $playerStats['ton_80s'],
                'ton_40_plus' => $playerStats['ton_40_plus'],
                'ton_plus' => $playerStats['ton_plus'],
                'is_winner' => $validated['winner'] === 'player',
            ]);

            // Save player throws
            foreach ($validated['player_throws'] as $index => $throw) {
                DartThrow::create([
                    'game_id' => $game->id,
                    'user_id' => $request->user()->id,
                    'round_number' => $index + 1,
                    'dart_1' => null,
                    'dart_2' => null,
                    'dart_3' => null,
                    'total_score' => $throw['thrown'],
                    'remaining_score' => $throw['remaining'],
                    'is_bust' => false,
                    'is_checkout' => $throw['remaining'] === 0,
                ]);
            }

            DB::commit();

            return response()->json([
                'message' => 'Game opgeslagen',
                'game' => $game,
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();

            logger()->error('Game save error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'message' => 'Fout bij opslaan game',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    private function calculatePlayerStats($throws, $legsWon, $isWinner)
    {
        $totalScore = 0;
        $ton_80s = 0;
        $ton_40_plus = 0;
        $ton_plus = 0;
        $highestCheckout = 0;

        foreach ($throws as $throw) {
            $score = $throw['thrown'];
            $totalScore += $score;

            // Count high scores
            if ($score == 180) $ton_80s++;
            if ($score >= 140) $ton_40_plus++;
            if ($score >= 100) $ton_plus++;

            // Track highest checkout
            if ($throw['remaining'] === 0 && $score > $highestCheckout) {
                $highestCheckout = $score;
            }
        }

        return [
            'total_score' => $totalScore,
            'ton_80s' => $ton_80s,
            'ton_40_plus' => $ton_40_plus,
            'ton_plus' => $ton_plus,
            'highest_checkout' => $highestCheckout,
        ];
    }

    public function statistics(Request $request)
    {
        $user = $request->user();

        // Get all games played
        $gamesPlayed = GamePlayer::where('user_id', $user->id)->count();

        // Get wins
        $gamesWon = GamePlayer::where('user_id', $user->id)
            ->where('is_winner', true)
            ->count();

        // Calculate overall average
        $overallAverage = GamePlayer::where('user_id', $user->id)
            ->where('average', '>', 0)
            ->avg('average');

        // Get highest checkout
        $highestCheckout = GamePlayer::where('user_id', $user->id)
            ->max('highest_checkout');

        // Get total 180s
        $total180s = GamePlayer::where('user_id', $user->id)
            ->sum('ton_80s');

        // Get recent games
        $recentGames = Game::whereHas('players', function ($query) use ($user) {
            $query->where('user_id', $user->id);
        })
            ->with(['players' => function ($query) use ($user) {
                $query->where('user_id', $user->id);
            }])
            ->orderBy('completed_at', 'desc')
            ->take(5)
            ->get();

        return response()->json([
            'games_played' => $gamesPlayed,
            'games_won' => $gamesWon,
            'win_rate' => $gamesPlayed > 0 ? round(($gamesWon / $gamesPlayed) * 100, 1) : 0,
            'overall_average' => $overallAverage ? round($overallAverage, 2) : 0,
            'highest_checkout' => $highestCheckout ?? 0,
            'total_180s' => $total180s ?? 0,
            'recent_games' => $recentGames,
        ]);
    }
}
