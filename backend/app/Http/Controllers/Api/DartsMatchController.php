<?php

namespace App\Http\Controllers\Api;

use App\Models\DartsMatch;
use App\Models\MatchPlayer;
use App\Models\UserStats;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Log;

class DartsMatchController extends Controller
{
    public function store(Request $request)
    {
        Log::info('Match store request:', $request->all());

        try {
            // 1. Match opslaan — koppel direct aan de ingelogde user
            $match = DartsMatch::create([
                'user_id'        => $request->user()?->id,
                'settings'       => $request->input('settings'),
                'winner'         => $request->input('winner'),
                'legs_won'       => $request->input('legsWon'),
                'match_history'  => $request->input('matchHistory'),
                'legs_history'   => $request->input('legsHistory'),
                'stats'          => $request->input('stats'),
            ]);

            // 2. Spelers + stats opslaan
            $stats      = $request->input('stats', []);
            $players    = $request->input('players', []);
            $legsWon    = $request->input('legsWon', []);
            $winner     = $request->input('winner');
            $legsHistory = $request->input('legsHistory', []);
            $settings   = $request->input('settings', []);

            // Bepaal winner_user_id op basis van winnende spelersnaam
            $winnerUserId = null;
            foreach ($players as $player) {
                $userId = is_array($player) ? ($player['userId'] ?? null) : null;
                $index  = is_array($player) ? ($player['index'] ?? 0) : 0;
                if ($userId && isset($settings['players'][$index]) && $settings['players'][$index] === $winner) {
                    $winnerUserId = $userId;
                    break;
                }
            }

            $match->update(['winner_user_id' => $winnerUserId]);

            foreach ($players as $player) {
                $userId = is_array($player) ? ($player['userId'] ?? null) : null;
                $index = is_array($player) ? ($player['index'] ?? 0) : 0;

                MatchPlayer::create([
                    'match_id'     => $match->id,
                    'user_id'      => $userId,
                    'player_index' => $index,
                    'legs_won'     => $legsWon[$index] ?? 0,
                    'darts_thrown' => $stats['dartsThrown'][$index] ?? 0,
                    'score_180s'   => $stats['180s'][$index] ?? 0,
                    'score_140s'   => $stats['140s'][$index] ?? 0,
                    'average'      => $stats['averages'][$index] ?? 0,
                    'first9'       => $stats['first9'][$index] ?? 0,
                ]);

                // 3. Update user_stats (alleen voor ingelogde users)
                if ($userId) {
                    $this->updateUserStats(
                        $userId,
                        $index,
                        $stats,
                        $legsWon,
                        $winner,
                        $settings,
                        $legsHistory
                    );
                }
            }

            Log::info('Match saved successfully', ['match_id' => $match->id]);

            return response()->json([
                'match' => $match->load('players'),
            ], 201);
        } catch (\Exception $e) {
            Log::error('Match store error:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
                'file' => $e->getFile()
            ], 500);
        }
    }

    private function updateUserStats($userId, $playerIndex, $stats, $legsWon, $winner, $settings, $legsHistory = [])
    {
        $userStats = UserStats::firstOrCreate(
            ['user_id' => $userId],
            [
                'total_games' => 0,
                'win_percentage' => 0,
                'total_180s' => 0,
                'highest_checkout' => 0,
                'average_score' => 0,
                'total_darts_thrown' => 0,
            ]
        );

        // Update totals
        $userStats->total_games += 1;
        $userStats->total_180s += $stats['180s'][$playerIndex] ?? 0;
        $userStats->total_darts_thrown += $stats['dartsThrown'][$playerIndex] ?? 0;

        // Check if player won
        $playerName = $settings['players'][$playerIndex] ?? '';
        $didWin = ($winner === $playerName);

        // Calculate new win percentage
        $totalWins = round(($userStats->win_percentage / 100) * ($userStats->total_games - 1));
        if ($didWin) {
            $totalWins += 1;
        }
        $userStats->win_percentage = ($totalWins / $userStats->total_games) * 100;

        // Update average score (weighted average)
        $oldAvg = $userStats->average_score;
        $newAvg = $stats['averages'][$playerIndex] ?? 0;
        $totalGames = $userStats->total_games;
        $userStats->average_score = (($oldAvg * ($totalGames - 1)) + $newAvg) / $totalGames;

        // Bereken highest checkout uit legs_history
        // Elke leg is een array van { player, score } entries
        // De checkout is de laatste gooi van de winnaar (score waarmee de leg op 0 eindigde)
        $highestCheckout = 0;
        foreach ($legsHistory as $leg) {
            if (!is_array($leg) || empty($leg)) continue;
            $lastThrow = end($leg);
            if (!is_array($lastThrow)) continue;
            // Controleer of deze speler de leg gewonnen heeft
            if (($lastThrow['player'] ?? -1) === $playerIndex) {
                $checkout = $lastThrow['score'] ?? 0;
                if ($checkout > $highestCheckout) {
                    $highestCheckout = $checkout;
                }
            }
        }
        if ($highestCheckout > $userStats->highest_checkout) {
            $userStats->highest_checkout = $highestCheckout;
        }

        $userStats->save();

        Log::info('User stats updated', [
            'user_id' => $userId,
            'total_games' => $userStats->total_games,
            'win_percentage' => $userStats->win_percentage,
        ]);
    }

    public function index(Request $request)
    {
        $userId  = $request->user()->id;
        $perPage = (int) $request->query('per_page', 10);
        $page    = (int) $request->query('page', 1);

        $query = DartsMatch::where('user_id', $userId)
            ->with(['players' => function ($query) {
                $query->with('user:id,name');
            }])
            ->orderBy('created_at', 'desc');

        $total    = $query->count();
        $matches  = $query->skip(($page - 1) * $perPage)
            ->take($perPage)
            ->get()
            ->map(function ($match) use ($userId) {
                $match->user_won = $match->winner_user_id === $userId;
                return $match;
            });

        return response()->json([
            'matches'  => $matches,
            'total'    => $total,
            'page'     => $page,
            'per_page' => $perPage,
            'has_more' => ($page * $perPage) < $total,
        ]);
    }

    public function show($id)
    {
        $match = DartsMatch::with(['players.user'])->findOrFail($id);

        return response()->json([
            'match' => $match
        ]);
    }
}
