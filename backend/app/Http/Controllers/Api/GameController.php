<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DartThrow;
use App\Models\Game;
use App\Models\GamePlayer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GameController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'game_type' => 'required|in:170,301,501,701,cricket',
            'starting_score' => 'required|integer',
            'legs_to_win' => 'required|integer',
            'player_name' => 'required|string',
            'opponent_name' => 'required|string',
            'player_throws' => 'required|array',
            'opponent_throws' => 'required|array',
            'player_legs_won' => 'required|integer',
            'opponent_legs_won' => 'required|integer',
            'winner' => 'required|string',
            'player_average' => 'required|numeric',
            'opponent_average' => 'required|numeric',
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
                'started_at' => now()->subMinutes(count($validated['player_throws']) * 2),
                'completed_at' => now(),
            ]);

            // Calculate stats for player
            $playerStats = $this->calculatePlayerStats(
                $validated['player_throws'],
                $validated['player_legs_won'],
                $validated['winner'] === 'player'
            );

            // Create player record
            GamePlayer::create([
                'game_id' => $game->id,
                'user_id' => $request->user()->id,
                'position' => 1,
                'current_score' => $validated['player_throws'][count($validated['player_throws']) - 1]['remaining'] ?? 0,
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
                    'dart_1' => null, // We hebben alleen totaal, niet individuele darts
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
                'game' => $game->load('players', 'throws'),
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();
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
}
