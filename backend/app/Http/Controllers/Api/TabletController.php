<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Block;
use App\Models\GroupMatch;
use App\Models\KnockoutMatch;
use App\Models\TabletSession;
use App\Models\Tournament;
use App\Models\TournamentGroup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TabletController extends Controller
{
    // ── POST /api/tablet/connect ───────────────────────────────────
    public function connect(Request $request)
    {
        $validated = $request->validate([
            'qr_code'     => 'required|string',
            'device_name' => 'nullable|string|max:100',
        ]);

        $block = Block::where('qr_code', $validated['qr_code'])
            ->where('is_active', true)
            ->with('tournament')
            ->first();

        if (!$block) {
            return response()->json(['message' => 'Ongeldige QR-code of blok is niet actief.'], 404);
        }

        // Verwijder bestaande sessies voor dit blok
        TabletSession::where('block_id', $block->id)->delete();

        $session = TabletSession::create([
            'block_id'    => $block->id,
            'device_name' => $validated['device_name'] ?? null,
            'ip_address'  => $request->ip(),
            'expires_at'  => now()->addHours(12),
        ]);

        return response()->json([
            'token'           => $session->token,
            'block_id'        => $block->id,
            'block_name'      => $block->name,
            'tournament_id'   => $block->tournament_id,
            'tournament_name' => $block->tournament->name ?? '',
            'expires_at'      => $session->expires_at->toISOString(),
        ]);
    }

    // ── GET /api/tablet/block ──────────────────────────────────────
    public function getBlock(Request $request)
    {
        /** @var TabletSession $session */
        $session = $request->attributes->get('tabletSession');
        $block   = $session->block;

        $tournament = Tournament::with([
            'groups.groupParticipants.participant',
            'groups.matches.player1',
            'groups.matches.player2',
            'groups.matches.winner',
        ])->find($block->tournament_id);

        $matches = [];

        // Groepswedstrijden van gekoppelde groepen
        $groups = TournamentGroup::where('block_id', $block->id)
            ->with(['matches.player1', 'matches.player2', 'matches.winner'])
            ->get();

        foreach ($groups as $group) {
            foreach ($group->matches as $match) {
                if (!$match->player1_id || !$match->player2_id) continue;
                $matches[] = [
                    'id'               => $match->id,
                    'match_type'       => 'group',
                    'group_name'       => $group->name,
                    'status'           => $match->status,
                    'player1'          => ['id' => $match->player1->id, 'name' => $match->player1->name],
                    'player2'          => ['id' => $match->player2->id, 'name' => $match->player2->name],
                    'winner'           => $match->winner ? ['id' => $match->winner->id, 'name' => $match->winner->name] : null,
                    'player1_legs_won' => $match->player1_legs_won,
                    'player2_legs_won' => $match->player2_legs_won,
                    'legs'             => $group->legs ?? 1,
                    'start_score'      => $group->start_score ?? 501,
                    'match_number'     => $match->match_number,
                ];
            }
        }

        // Knockout wedstrijden gekoppeld aan dit blok
        $knockoutMatches = KnockoutMatch::where('block_id', $block->id)
            ->with(['player1', 'player2', 'winner'])
            ->get();

        foreach ($knockoutMatches as $match) {
            if (!$match->player1_id || !$match->player2_id) continue;
            $matches[] = [
                'id'               => $match->id,
                'match_type'       => 'knockout',
                'group_name'       => $this->getRoundName($match->round, $match->bracket_type),
                'status'           => $match->status,
                'player1'          => ['id' => $match->player1->id, 'name' => $match->player1->name],
                'player2'          => ['id' => $match->player2->id, 'name' => $match->player2->name],
                'winner'           => $match->winner ? ['id' => $match->winner->id, 'name' => $match->winner->name] : null,
                'player1_legs_won' => $match->player1_legs_won,
                'player2_legs_won' => $match->player2_legs_won,
                'legs'             => $match->legs,
                'start_score'      => $match->start_score ?? 501,
                'match_number'     => $match->position,
            ];
        }

        return response()->json([
            'block'           => [
                'id'         => $block->id,
                'name'       => $block->name,
            ],
            'tournament'      => [
                'id'   => $block->tournament_id,
                'name' => $block->tournament->name ?? '',
            ],
            'matches'         => $matches,
            'session_expires' => $session->expires_at->toISOString(),
        ]);
    }

    // ── POST /api/tablet/matches/{id}/score ───────────────────────
    public function updateScore(Request $request, int $matchId)
    {
        /** @var TabletSession $session */
        $session = $request->attributes->get('tabletSession');

        $validated = $request->validate([
            'player1_legs_won' => 'required|integer|min:0',
            'player2_legs_won' => 'required|integer|min:0',
            'match_type'       => 'required|in:group,knockout',
        ]);

        try {
            DB::beginTransaction();

            if ($validated['match_type'] === 'group') {
                $match = GroupMatch::with(['group', 'player1', 'player2'])
                    ->findOrFail($matchId);

                // Verifieer dat wedstrijd tot blok behoort
                if ($match->group->block_id !== $session->block_id) {
                    return response()->json(['message' => 'Deze wedstrijd behoort niet tot jouw blok.'], 403);
                }

                $legsNeeded = (int) ceil(($match->group->legs ?? 1) / 2) + ($match->group->legs % 2 === 0 ? 0 : 0);
                $legsNeeded = (int) ceil(($match->group->legs ?? 1) / 2);
                // Bij best-of X: winnen bij ceil(X/2) legs
                $legsToWin = (int) ceil(($match->group->legs ?? 1) / 2);

                $isComplete = $validated['player1_legs_won'] >= $legsToWin
                    || $validated['player2_legs_won'] >= $legsToWin;

                $winnerId = null;
                if ($validated['player1_legs_won'] > $validated['player2_legs_won']) {
                    $winnerId = $match->player1_id;
                } elseif ($validated['player2_legs_won'] > $validated['player1_legs_won']) {
                    $winnerId = $match->player2_id;
                }

                $match->update([
                    'player1_legs_won' => $validated['player1_legs_won'],
                    'player2_legs_won' => $validated['player2_legs_won'],
                    'winner_id'        => $isComplete ? $winnerId : null,
                    'status'           => $isComplete ? 'completed' : 'in_progress',
                    'played_at'        => $isComplete ? now() : $match->played_at,
                ]);

                DB::commit();
                return response()->json([
                    'message'  => 'Score bijgewerkt',
                    'match'    => $match->fresh(['player1', 'player2', 'winner']),
                    'complete' => $isComplete,
                ]);
            } else {
                $match = KnockoutMatch::with(['player1', 'player2', 'tournament'])
                    ->findOrFail($matchId);

                // Verifieer blok eigenaarschap
                if ($match->block_id !== $session->block_id) {
                    return response()->json(['message' => 'Deze wedstrijd behoort niet tot jouw blok.'], 403);
                }

                $legsToWin = (int) ceil($match->legs / 2);
                $isComplete = $validated['player1_legs_won'] >= $legsToWin
                    || $validated['player2_legs_won'] >= $legsToWin;

                $winnerId = null;
                if ($validated['player1_legs_won'] > $validated['player2_legs_won']) {
                    $winnerId = $match->player1_id;
                } elseif ($validated['player2_legs_won'] > $validated['player1_legs_won']) {
                    $winnerId = $match->player2_id;
                }

                $match->update([
                    'player1_legs_won' => $validated['player1_legs_won'],
                    'player2_legs_won' => $validated['player2_legs_won'],
                    'winner_id'        => $isComplete ? $winnerId : null,
                    'status'           => $isComplete ? 'completed' : 'in_progress',
                    'played_at'        => $isComplete ? now() : $match->played_at,
                ]);

                // Automatische doorstroom bij knockout
                if ($isComplete && $winnerId) {
                    $tournament = $match->tournament;
                    $this->promoteWinner($match, $tournament);
                }

                DB::commit();
                return response()->json([
                    'message'  => 'Score bijgewerkt',
                    'match'    => $match->fresh(['player1', 'player2', 'winner']),
                    'complete' => $isComplete,
                ]);
            }
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Tablet score update error:', ['message' => $e->getMessage()]);
            return response()->json(['message' => 'Er is een fout opgetreden.', 'error' => $e->getMessage()], 500);
        }
    }

    // ── POST /api/tablet/matches/{id}/start ──────────────────────
    public function startMatch(Request $request, int $matchId)
    {
        /** @var TabletSession $session */
        $session = $request->attributes->get('tabletSession');

        $validated = $request->validate([
            'match_type' => 'required|in:group,knockout',
        ]);

        try {
            if ($validated['match_type'] === 'group') {
                $match = GroupMatch::with('group')->findOrFail($matchId);

                if ($match->group->block_id !== $session->block_id) {
                    return response()->json(['message' => 'Deze wedstrijd behoort niet tot jouw blok.'], 403);
                }

                $match->update(['status' => 'in_progress']);
            } else {
                $match = KnockoutMatch::with('block')->findOrFail($matchId);

                if ($match->block_id !== $session->block_id) {
                    return response()->json(['message' => 'Deze wedstrijd behoort niet tot jouw blok.'], 403);
                }

                $match->update(['status' => 'in_progress']);
            }

            return response()->json(['message' => 'Wedstrijd gestart', 'status' => 'in_progress']);
        } catch (\Exception $e) {
            Log::error('Tablet start match error:', ['message' => $e->getMessage()]);
            return response()->json(['message' => 'Er is een fout opgetreden.', 'error' => $e->getMessage()], 500);
        }
    }

    // ── POST /api/tablet/heartbeat ────────────────────────────────
    public function heartbeat(Request $request)
    {
        /** @var TabletSession $session */
        $session = $request->attributes->get('tabletSession');
        $session->update(['last_seen_at' => now()]);

        return response()->json([
            'status'     => 'ok',
            'expires_at' => $session->expires_at->toISOString(),
        ]);
    }

    // ── DELETE /api/tablet/disconnect ─────────────────────────────
    public function disconnect(Request $request)
    {
        /** @var TabletSession $session */
        $session = $request->attributes->get('tabletSession');
        $session->delete();

        return response()->json(['message' => 'Tablet ontkoppeld.']);
    }

    // ── GET /api/tournaments/{id}/blocks ──────────────────────────
    public function getBlocks(Request $request, int $tournamentId)
    {
        $tournament = Tournament::findOrFail($tournamentId);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $blocks = Block::where('tournament_id', $tournamentId)
            ->with(['groups', 'knockoutMatches', 'tabletSessions' => function ($q) {
                $q->where('expires_at', '>', now());
            }])
            ->get()
            ->map(function (Block $block) {
                return [
                    'id'             => $block->id,
                    'name'           => $block->name,
                    'qr_code'        => $block->qr_code,
                    'is_active'      => $block->is_active,
                    'groups'         => $block->groups->map(fn($g) => ['id' => $g->id, 'name' => $g->name]),
                    'knockout_count' => $block->knockoutMatches->count(),
                    'linked_rounds'  => $block->knockoutMatches->map(fn($m) => [
                        'round'        => $m->round,
                        'bracket_type' => $m->bracket_type,
                    ])->unique(fn($m) => $m['round'] . '-' . $m['bracket_type'])->values(),
                    'has_active_session' => $block->tabletSessions->isNotEmpty(),
                    'active_session' => $block->tabletSessions->first() ? [
                        'id'          => $block->tabletSessions->first()->id,
                        'device_name' => $block->tabletSessions->first()->device_name,
                        'last_seen_at' => $block->tabletSessions->first()->last_seen_at,
                        'expires_at'  => $block->tabletSessions->first()->expires_at,
                    ] : null,
                ];
            });

        return response()->json(['blocks' => $blocks]);
    }

    // ── POST /api/tournaments/{id}/blocks ─────────────────────────
    public function createBlock(Request $request, int $tournamentId)
    {
        $tournament = Tournament::findOrFail($tournamentId);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        $block = Block::create([
            'tournament_id' => $tournamentId,
            'name'          => $validated['name'],
            'is_active'     => true,
        ]);

        return response()->json(['block' => $block], 201);
    }

    // ── PUT /api/blocks/{id} ──────────────────────────────────────
    public function updateBlock(Request $request, int $blockId)
    {
        $block = Block::with('tournament')->findOrFail($blockId);

        if ($block->tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name'        => 'sometimes|string|max:100',
            'is_active'   => 'sometimes|boolean',
            'group_ids'   => 'sometimes|array',
            'group_ids.*' => 'integer',
        ]);

        $block->update(\Illuminate\Support\Arr::except($validated, ['group_ids']));

        // Koppel groepen aan dit blok
        if (array_key_exists('group_ids', $validated)) {
            // Ontkoppel groepen die niet meer aan dit blok horen
            \App\Models\TournamentGroup::where('block_id', $block->id)
                ->whereNotIn('id', $validated['group_ids'])
                ->update(['block_id' => null]);

            // Koppel de geselecteerde groepen
            if (!empty($validated['group_ids'])) {
                \App\Models\TournamentGroup::whereIn('id', $validated['group_ids'])
                    ->where('tournament_id', $block->tournament_id)
                    ->update(['block_id' => $block->id]);
            }
        }

        return response()->json(['block' => $block->fresh(['groups'])]);
    }

    // ── POST /api/blocks/{id}/reset-qr ───────────────────────────
    public function resetQr(Request $request, int $blockId)
    {
        $block = Block::with('tournament')->findOrFail($blockId);

        if ($block->tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Verwijder actieve sessies bij QR reset
        TabletSession::where('block_id', $blockId)->delete();
        $block->regenerateQrCode();

        return response()->json(['qr_code' => $block->qr_code]);
    }

    // ── POST /api/tournament-groups/{id}/link-block ───────────────
    public function linkGroupToBlock(Request $request, int $groupId)
    {
        $group = \App\Models\TournamentGroup::with('tournament')->findOrFail($groupId);

        if ($group->tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'block_id' => 'nullable|integer|exists:blocks,id',
        ]);

        $group->update(['block_id' => $validated['block_id']]);

        return response()->json(['message' => 'Gekoppeld', 'block_id' => $validated['block_id']]);
    }

    // ── GET /api/tournaments/{id}/knockout-rounds ─────────────────
    // Geeft alle beschikbare rondes terug (voor de koppel-dialog)
    public function getKnockoutRounds(Request $request, int $tournamentId)
    {
        $tournament = Tournament::findOrFail($tournamentId);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $rounds = KnockoutMatch::where('tournament_id', $tournamentId)
            ->select('round', 'bracket_type')
            ->distinct()
            ->orderByDesc('round')
            ->get()
            ->map(fn($m) => [
                'round'        => $m->round,
                'bracket_type' => $m->bracket_type,
                'label'        => $this->getRoundName($m->round, $m->bracket_type),
                'match_count'  => KnockoutMatch::where('tournament_id', $tournamentId)
                    ->where('round', $m->round)
                    ->where('bracket_type', $m->bracket_type)
                    ->count(),
            ]);

        return response()->json(['rounds' => $rounds]);
    }

    // ── POST /api/blocks/{id}/link-knockout-rounds ─────────────────
    public function linkKnockoutRounds(Request $request, int $blockId)
    {
        $block = Block::with('tournament')->findOrFail($blockId);

        if ($block->tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'rounds'                => 'present|array',
            'rounds.*.round'        => 'required|integer|min:1',
            'rounds.*.bracket_type' => 'required|string',
        ]);

        // Ontkoppel alle huidige knockout matches van dit blok
        KnockoutMatch::where('block_id', $blockId)->update(['block_id' => null]);

        // Koppel de geselecteerde rondes per round+bracket_type combinatie
        foreach ($validated['rounds'] as $r) {
            KnockoutMatch::where('tournament_id', $block->tournament_id)
                ->where('round', $r['round'])
                ->where('bracket_type', $r['bracket_type'])
                ->update(['block_id' => $blockId]);
        }

        $count = KnockoutMatch::where('block_id', $blockId)->count();

        return response()->json([
            'message'       => 'Knockout rondes gekoppeld',
            'match_count'   => $count,
        ]);
    }

    // ── DELETE /api/tablet-sessions/{id} ─────────────────────────
    public function forceDisconnect(Request $request, int $sessionId)
    {
        $session = TabletSession::with('block.tournament')->findOrFail($sessionId);

        if ($session->block->tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $session->delete();

        return response()->json(['message' => 'Sessie beëindigd.']);
    }

    // ── Helpers ───────────────────────────────────────────────────
    private function getRoundName(int $round, string $bracketType): string
    {
        $prefix = $bracketType === 'consolation' ? 'Troost ' : '';
        return match ($round) {
            1 => $prefix . 'Finale',
            2 => $prefix . 'Halve finale',
            3 => $prefix . 'Kwartfinale',
            4 => $prefix . '1/8e finale',
            default => $prefix . "Ronde {$round}",
        };
    }

    private function promoteWinner(KnockoutMatch $match, $tournament): void
    {
        if (!$match->winner_id) return;

        if ($match->round <= 1) return;

        // Zelfde legs-instellingen als TournamentController
        $group = \App\Models\TournamentGroup::where('tournament_id', $match->tournament_id)->first();
        if ($group) {
            $knockoutLegs         = $group->knockout_legs ?? 3;
            $knockoutFinalLegs    = $group->knockout_final_legs ?? 5;
            $consolationLegs      = $group->consolation_legs ?? 3;
            $consolationFinalLegs = $group->consolation_final_legs ?? 3;
            $startScore           = $group->start_score ?? 501;
        } else {
            $knockoutLegs         = $tournament->knockout_legs ?? 3;
            $knockoutFinalLegs    = $tournament->knockout_final_legs ?? 5;
            $consolationLegs      = $tournament->consolation_legs ?? 3;
            $consolationFinalLegs = $tournament->consolation_final_legs ?? 3;
            $startScore           = $tournament->knockout_start_score ?? 501;
        }

        $nextRound    = $match->round - 1;
        $nextPosition = (int) floor($match->position / 2);   // ← floor, niet ceil
        $isFinal      = $nextRound === 1;

        $legs = $match->bracket_type === 'main'
            ? ($isFinal ? $knockoutFinalLegs    : $knockoutLegs)
            : ($isFinal ? $consolationFinalLegs : $consolationLegs);

        $nextMatch = KnockoutMatch::where('tournament_id', $match->tournament_id)
            ->where('bracket_type', $match->bracket_type)
            ->where('round', $nextRound)
            ->where('position', $nextPosition)
            ->first();

        if (!$nextMatch) {
            $nextMatch = KnockoutMatch::create([
                'tournament_id' => $match->tournament_id,
                'bracket_type'  => $match->bracket_type,
                'round'         => $nextRound,
                'position'      => $nextPosition,
                'legs'          => $legs,
                'start_score'   => $startScore,
                'status'        => 'scheduled',
            ]);
        }

        // Even positie → player1, oneven → player2 (zelfde als TournamentController)
        if ($match->position % 2 === 0) {
            $nextMatch->update(['player1_id' => $match->winner_id]);
        } else {
            $nextMatch->update(['player2_id' => $match->winner_id]);
        }
    }
}
