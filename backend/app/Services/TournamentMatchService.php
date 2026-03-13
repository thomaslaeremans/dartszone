<?php

namespace App\Services;

use App\Models\DartsMatch;
use App\Models\MatchPlayer;
use App\Models\TournamentParticipant;
use App\Models\UserStats;
use Illuminate\Support\Facades\Log;

class TournamentMatchService
{
    /**
     * Registreer een afgesloten tornooi-match in de matches tabel
     * en update user_stats voor alle deelnemers met een user_id.
     *
     * @param  int         $player1ParticipantId  tournament_participants.id
     * @param  int         $player2ParticipantId  tournament_participants.id
     * @param  int|null    $winnerParticipantId   tournament_participants.id van de winnaar
     * @param  int         $player1LegsWon
     * @param  int         $player2LegsWon
     * @param  float|null  $player1Average
     * @param  float|null  $player2Average
     * @param  int         $startScore            bijv. 501
     * @param  array|null  $matchData             ruwe match_data van het tablet
     */
    public function record(
        int $player1ParticipantId,
        int $player2ParticipantId,
        ?int $winnerParticipantId,
        int $player1LegsWon,
        int $player2LegsWon,
        ?float $player1Average,
        ?float $player2Average,
        int $startScore = 501,
        ?array $matchData = null
    ): void {
        $p1 = TournamentParticipant::find($player1ParticipantId);
        $p2 = TournamentParticipant::find($player2ParticipantId);

        if (!$p1 || !$p2) return;

        // Bepaal welke participant de winnaar is op naam
        $winnerName = null;
        if ($winnerParticipantId === $player1ParticipantId) $winnerName = $p1->name;
        elseif ($winnerParticipantId === $player2ParticipantId) $winnerName = $p2->name;

        // Bepaal winner_user_id (null als winnaar een guest is)
        $winnerUserId = null;
        if ($winnerParticipantId === $player1ParticipantId) $winnerUserId = $p1->user_id;
        elseif ($winnerParticipantId === $player2ParticipantId) $winnerUserId = $p2->user_id;

        // Gebruik user_id van p1 als eigenaar van de match (of p2 als p1 guest is)
        $matchOwnerId = $p1->user_id ?? $p2->user_id;

        // Sla de match op — alleen als minstens één speler een account heeft
        if (!$p1->user_id && !$p2->user_id) return;

        $legsHistory = $matchData['legs_history'] ?? [];
        $history     = $matchData['history'] ?? [];

        // Bereken stats per speler uit match_data
        $stats = $this->extractStats($history, $legsHistory);

        $match = DartsMatch::create([
            'user_id'        => $matchOwnerId,
            'winner_user_id' => $winnerUserId,
            'winner'         => $winnerName,
            'settings'       => [
                'players'    => [$p1->name, $p2->name],
                'startScore' => $startScore,
                'source'     => 'tournament',
            ],
            'legs_won'       => [$player1LegsWon, $player2LegsWon],
            'match_history'  => $matchData ? ($matchData['history'] ?? null) : null,
            'legs_history'   => $matchData ? ($matchData['legs_history'] ?? null) : null,
            'stats'          => $stats,
        ]);

        // Sla match_players op voor beide spelers met een account
        foreach (
            [
                ['participant' => $p1, 'index' => 0],
                ['participant' => $p2, 'index' => 1],
            ] as $side
        ) {
            $participant = $side['participant'];
            if (!$participant->user_id) continue;

            MatchPlayer::create([
                'match_id'      => $match->id,
                'user_id'       => $participant->user_id,
                'player_index'  => $side['index'],
                'legs_won'      => $side['index'] === 0 ? $player1LegsWon : $player2LegsWon,
                'darts_thrown'  => $stats['dartsThrown'][$side['index']] ?? 0,
                'score_180s'    => $stats['180s'][$side['index']] ?? 0,
                'score_140s'    => $stats['140s'][$side['index']] ?? 0,
                'average'       => $side['index'] === 0 ? $player1Average : $player2Average,
                'first9'        => $stats['first9'][$side['index']] ?? 0,
            ]);

            // Update user_stats
            $this->updateUserStats(
                userId: $participant->user_id,
                playerIndex: $side['index'],
                playerName: $participant->name,
                winnerName: $winnerName,
                average: $side['index'] === 0 ? ($player1Average ?? 0) : ($player2Average ?? 0),
                stats: $stats,
                legsHistory: $legsHistory,
            );
        }
    }

    // ── Private helpers ──────────────────────────────────────────

    private function extractStats(array $history, array $legsHistory): array
    {
        $stats = [
            'dartsThrown' => [0, 0],
            '180s'        => [0, 0],
            '140s'        => [0, 0],
            'first9'      => [0, 0],
            'averages'    => [0, 0],
        ];

        $totalScore   = [0, 0];
        $dartCount    = [0, 0];

        foreach ($history as $throw) {
            $p = $throw['player'] ?? null;
            if ($p === null || !in_array($p, [0, 1])) continue;

            $score = $throw['score'] ?? 0;
            $darts = $throw['darts'] ?? 3;

            $stats['dartsThrown'][$p] += $darts;
            $totalScore[$p]           += $score;
            $dartCount[$p]            += $darts;

            if ($score === 180) $stats['180s'][$p]++;
            if ($score >= 140 && $score < 180) $stats['140s'][$p]++;
        }

        // Gemiddelde per 3 pijlen
        for ($p = 0; $p <= 1; $p++) {
            if ($dartCount[$p] > 0) {
                $stats['averages'][$p] = round(($totalScore[$p] / $dartCount[$p]) * 3, 2);
            }
        }

        return $stats;
    }

    private function updateUserStats(
        int $userId,
        int $playerIndex,
        string $playerName,
        ?string $winnerName,
        float $average,
        array $stats,
        array $legsHistory
    ): void {
        $userStats = UserStats::firstOrCreate(
            ['user_id' => $userId],
            [
                'total_games'        => 0,
                'win_percentage'     => 0,
                'total_180s'         => 0,
                'highest_checkout'   => 0,
                'average_score'      => 0,
                'total_darts_thrown' => 0,
            ]
        );

        $userStats->total_games += 1;

        // Alleen optellen als we echte data hebben (tablet scoring)
        $has180s        = ($stats['180s'][$playerIndex] ?? 0) > 0;
        $hasDarts       = ($stats['dartsThrown'][$playerIndex] ?? 0) > 0;
        if ($has180s)  $userStats->total_180s         += $stats['180s'][$playerIndex];
        if ($hasDarts) $userStats->total_darts_thrown += $stats['dartsThrown'][$playerIndex];

        // Win percentage
        $didWin    = ($winnerName !== null && $winnerName === $playerName);
        $totalWins = round(($userStats->win_percentage / 100) * ($userStats->total_games - 1));
        if ($didWin) $totalWins++;
        $userStats->win_percentage = ($totalWins / $userStats->total_games) * 100;

        // Gewogen gemiddelde — alleen updaten als we een echte average hebben
        if ($average > 0) {
            $oldAvg = $userStats->average_score;
            $games  = $userStats->total_games;
            // Gebruik alleen games met een gemiddelde voor de weging
            $gamesWithAvg = max(1, $games);
            $userStats->average_score = (($oldAvg * ($games - 1)) + $average) / $gamesWithAvg;
        }

        // Highest checkout uit legs_history
        foreach ($legsHistory as $leg) {
            if (!is_array($leg) || empty($leg)) continue;
            $lastThrow = end($leg);
            if (!is_array($lastThrow)) continue;
            if (($lastThrow['player'] ?? -1) === $playerIndex) {
                $checkout = $lastThrow['score'] ?? 0;
                if ($checkout > $userStats->highest_checkout) {
                    $userStats->highest_checkout = $checkout;
                }
            }
        }

        $userStats->save();

        Log::info('Tournament match stats updated', [
            'user_id'       => $userId,
            'total_games'   => $userStats->total_games,
            'win_percentage' => $userStats->win_percentage,
            'average_score' => $userStats->average_score,
        ]);
    }
}
