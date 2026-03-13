<?php

namespace App\Http\Controllers\Api;

use App\Models\Tournament;
use App\Models\Address;
use App\Models\TournamentParticipant;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Log;
use App\Models\TournamentGroup;
use App\Models\TournamentGroupParticipant;
use App\Models\GroupMatch;
use Illuminate\Support\Facades\DB;
use App\Models\KnockoutMatch;

class TournamentController extends Controller
{
    public function index()
    {
        $tournaments = Tournament::with(['address', 'user'])
            ->orderBy('start_date', 'desc')
            ->get();

        return response()->json(['tournaments' => $tournaments]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'tournament_type' => 'required|in:enkel,dubbel',
            'gender' => 'required|in:heren,dames,gemengd,aspiranten,junioren,g-darts,ander',
            'start_date' => 'required|date|after_or_equal:today',
            'start_time' => 'required',
            'max_players' => 'required|integer|min:2|max:128',
            'has_group_stage' => 'boolean',
            'has_consolation_knockout' => 'boolean',
            'allow_online_registration' => 'boolean',
            'registration_deadline_date' => 'nullable|date|before:start_date',
            'registration_deadline_time' => 'nullable',
            'registration_fee' => 'nullable|numeric|min:0',
            'tablet_scoring' => 'boolean',
            'money_in_out' => 'boolean',
            'street' => 'required|string',
            'house_number' => 'required|string',
            'bus_number' => 'nullable|string',
            'postal_code' => 'required|string|size:4',
            'city' => 'required|string',
            'country' => 'required|string',
        ]);

        try {
            $address = Address::create([
                'street' => $validated['street'],
                'house_number' => $validated['house_number'],
                'bus_number' => $validated['bus_number'] ?? null,
                'postal_code' => $validated['postal_code'],
                'city' => $validated['city'],
                'country' => $validated['country'],
            ]);

            $tournament = Tournament::create([
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'tournament_type' => $validated['tournament_type'],
                'gender' => $validated['gender'],
                'start_date' => $validated['start_date'],
                'start_time' => $validated['start_time'],
                'max_players' => $validated['max_players'],
                'has_group_stage' => $validated['has_group_stage'] ?? false,
                'has_consolation_knockout' => $validated['has_consolation_knockout'] ?? false,
                'allow_online_registration' => $validated['allow_online_registration'] ?? true,
                'registration_deadline_date' => $validated['registration_deadline_date'] ?? null,
                'registration_deadline_time' => $validated['registration_deadline_time'] ?? null,
                'registration_fee' => $validated['registration_fee'] ?? null,
                'tablet_scoring' => $validated['tablet_scoring'] ?? false,
                'money_in_out' => $validated['money_in_out'] ?? false,
                'address_id' => $address->id,
                'user_id' => $request->user()->id,
            ]);

            return response()->json([
                'message' => 'Toernooi succesvol aangemaakt',
                'tournament' => $tournament->load('address'),
            ], 201);
        } catch (\Exception $e) {
            Log::error('Tournament create error:', ['message' => $e->getMessage()]);
            return response()->json(['message' => 'Er is een fout opgetreden', 'error' => $e->getMessage()], 500);
        }
    }

    public function show(Request $request, $id)
    {
        $tournament = Tournament::with([
            'address',
            'user',
            'participants',
            'groups.groupParticipants.participant',
            'groups.matches.player1',
            'groups.matches.player2',
            'groups.matches.winner',
            'groups.block',
            'blocks',
            'knockoutMatches.player1',
            'knockoutMatches.player2',
            'knockoutMatches.winner',
        ])->findOrFail($id);

        $isOwner = false;
        if ($request->user()) {
            $isOwner = $tournament->user_id === $request->user()->id;
        }

        return response()->json(['tournament' => $tournament, 'isOwner' => $isOwner]);
    }

    public function update(Request $request, $id)
    {
        $tournament = Tournament::findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'tournament_type' => 'required|in:enkel,dubbel',
            'gender' => 'required|in:heren,dames,gemengd,aspiranten,junioren,g-darts,ander',
            'start_date' => 'required|date',
            'start_time' => 'required',
            'max_players' => 'required|integer|min:2|max:128',
            'has_group_stage' => 'boolean',
            'has_consolation_knockout' => 'boolean',
            'allow_online_registration' => 'boolean',
            'registration_deadline_date' => 'nullable|date',
            'registration_deadline_time' => 'nullable',
            'registration_fee' => 'nullable|numeric|min:0',
            'tablet_scoring' => 'boolean',
            'money_in_out' => 'boolean',
            'address' => 'required|array',
            'address.street' => 'required|string',
            'address.house_number' => 'required|string',
            'address.bus_number' => 'nullable|string',
            'address.postal_code' => 'required|string|size:4',
            'address.city' => 'required|string',
            'address.country' => 'required|string',
        ]);

        try {
            $tournament->update([
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'tournament_type' => $validated['tournament_type'],
                'gender' => $validated['gender'],
                'start_date' => $validated['start_date'],
                'start_time' => $validated['start_time'],
                'max_players' => $validated['max_players'],
                'has_group_stage' => $validated['has_group_stage'] ?? false,
                'has_consolation_knockout' => $validated['has_consolation_knockout'] ?? false,
                'allow_online_registration' => $validated['allow_online_registration'] ?? true,
                'registration_deadline_date' => $validated['registration_deadline_date'] ?? null,
                'registration_deadline_time' => $validated['registration_deadline_time'] ?? null,
                'registration_fee' => $validated['registration_fee'] ?? null,
                'tablet_scoring' => $validated['tablet_scoring'] ?? false,
                'money_in_out' => $validated['money_in_out'] ?? false,
            ]);

            $tournament->address->update([
                'street' => $validated['address']['street'],
                'house_number' => $validated['address']['house_number'],
                'bus_number' => $validated['address']['bus_number'] ?? null,
                'postal_code' => $validated['address']['postal_code'],
                'city' => $validated['address']['city'],
                'country' => $validated['address']['country'],
            ]);

            return response()->json([
                'message' => 'Toernooi succesvol bijgewerkt',
                'tournament' => $tournament->load('address'),
            ]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Er is een fout opgetreden', 'error' => $e->getMessage()], 500);
        }
    }

    public function addParticipant(Request $request, $id)
    {
        $tournament = Tournament::findOrFail($id);

        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id',
            'name' => 'required|string|max:255',
        ]);

        if ($tournament->participants()->count() >= $tournament->max_players) {
            return response()->json(['message' => 'Toernooi is vol'], 400);
        }

        if ($validated['user_id']) {
            $exists = TournamentParticipant::where('tournament_id', $id)
                ->where('user_id', $validated['user_id'])->exists();
            if ($exists) {
                return response()->json(['message' => 'Deze gebruiker is al ingeschreven'], 400);
            }
        }

        $participant = TournamentParticipant::create([
            'tournament_id' => $id,
            'user_id' => $validated['user_id'],
            'name' => $validated['name'],
        ]);

        return response()->json(['message' => 'Deelnemer toegevoegd', 'participant' => $participant->load('user')], 201);
    }

    public function removeParticipant(Request $request, $id, $participantId)
    {
        $tournament = Tournament::findOrFail($id);
        $participant = TournamentParticipant::where('tournament_id', $id)->where('id', $participantId)->firstOrFail();

        $isOwner = $tournament->user_id === $request->user()->id;
        $isOwnParticipant = $participant->user_id === $request->user()->id;

        if (!$isOwner && !$isOwnParticipant) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $participant->delete();
        return response()->json(['message' => 'Deelnemer verwijderd']);
    }

    // ─────────────────────────────────────────────────────────────
    // DIRECT KNOCKOUT (geen groepsfase)
    // ─────────────────────────────────────────────────────────────

    public function startKnockout(Request $request, $id)
    {
        $tournament = Tournament::with('participants')->findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        if ($tournament->status !== 'upcoming') {
            return response()->json(['message' => 'Toernooi is al gestart'], 400);
        }
        if ($tournament->has_group_stage) {
            return response()->json(['message' => 'Dit toernooi heeft een groepsfase'], 400);
        }
        if ($tournament->participants->count() < 2) {
            return response()->json(['message' => 'Minimum 2 deelnemers vereist'], 400);
        }

        $validated = $request->validate([
            'knockout_legs'          => 'required|integer|min:1',
            'knockout_final_legs'    => 'required|integer|min:1',
            'consolation_legs'       => 'nullable|integer|min:1',
            'consolation_final_legs' => 'nullable|integer|min:1',
            'start_score'            => 'required|integer|in:170,301,501,701',
        ]);

        try {
            DB::beginTransaction();

            $tournament->update([
                'status'                => 'ongoing',
                'knockout_legs'         => $validated['knockout_legs'],
                'knockout_final_legs'   => $validated['knockout_final_legs'],
                'consolation_legs'      => $validated['consolation_legs'] ?? 3,
                'consolation_final_legs' => $validated['consolation_final_legs'] ?? 3,
                'knockout_start_score'  => $validated['start_score'],
            ]);

            KnockoutMatch::where('tournament_id', $id)->delete();

            $playerIds = $tournament->participants->pluck('id')->shuffle()->values()->toArray();

            $matchesCreated = $this->generateKnockoutBracket(
                $tournament->id,
                $playerIds,
                'main',
                $validated['knockout_legs'],
                $validated['knockout_final_legs'],
                $validated['start_score']
            );

            // Pre-generate consolation bracket structure based on number of real first-round losers.
            // This must happen here so we know the bracket shape (including byes) before any match is played.
            if ($tournament->has_consolation_knockout) {
                $firstRoundNumber = KnockoutMatch::where('tournament_id', $tournament->id)
                    ->where('bracket_type', 'main')
                    ->max('round');

                $loserCount = KnockoutMatch::where('tournament_id', $tournament->id)
                    ->where('bracket_type', 'main')
                    ->where('round', $firstRoundNumber)
                    ->whereNotNull('player1_id')
                    ->whereNotNull('player2_id')
                    ->count();

                if ($loserCount >= 2) {
                    $this->generateConsolationBracketStructure(
                        $tournament->id,
                        $loserCount,
                        $validated['consolation_legs'] ?? 3,
                        $validated['consolation_final_legs'] ?? 3,
                        $validated['start_score']
                    );
                }
            }

            DB::commit();

            $tournament = Tournament::with([
                'address',
                'user',
                'participants',
                'knockoutMatches.player1',
                'knockoutMatches.player2',
                'knockoutMatches.winner',
            ])->findOrFail($id);

            return response()->json([
                'message'          => 'Knockout gestart!',
                'matches_generated' => $matchesCreated,
                'tournament'       => $tournament,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Er is een fout opgetreden', 'error' => $e->getMessage()], 500);
        }
    }

    // ─────────────────────────────────────────────────────────────
    // GROUP STAGE
    // ─────────────────────────────────────────────────────────────

    public function saveGroups(Request $request, $id)
    {
        $tournament = Tournament::findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'groups'                              => 'required|array',
            'groups.*.name'                       => 'required|string|max:255',
            'groups.*.participants'               => 'array',
            'groups.*.participants.*.id'          => 'required|exists:tournament_participants,id',
            'settings'                            => 'required|array',
            'settings.legs'                       => 'required|integer',
            'settings.startScore'                 => 'required|integer',
            'settings.qualifiersPerGroup'         => 'required|integer|min:1',
            'settings.knockoutLegs'               => 'required|integer',
            'settings.knockoutFinalLegs'          => 'required|integer',
            'settings.consolationLegs'            => 'nullable|integer',
            'settings.consolationFinalLegs'       => 'nullable|integer',
        ]);

        try {
            TournamentGroup::where('tournament_id', $id)->delete();

            foreach ($validated['groups'] as $groupData) {
                $group = TournamentGroup::create([
                    'tournament_id'        => $id,
                    'name'                 => $groupData['name'],
                    'legs'                 => $validated['settings']['legs'],
                    'start_score'          => $validated['settings']['startScore'],
                    'qualifiers_per_group' => $validated['settings']['qualifiersPerGroup'],
                    'knockout_legs'        => $validated['settings']['knockoutLegs'],
                    'knockout_final_legs'  => $validated['settings']['knockoutFinalLegs'],
                    'consolation_legs'     => $validated['settings']['consolationLegs'] ?? 3,
                    'consolation_final_legs' => $validated['settings']['consolationFinalLegs'] ?? 3,
                ]);

                foreach ($groupData['participants'] ?? [] as $participant) {
                    TournamentGroupParticipant::create([
                        'group_id'       => $group->id,
                        'participant_id' => $participant['id'],
                    ]);
                }
            }

            return response()->json([
                'message' => 'Groepen opgeslagen',
                'groups'  => TournamentGroup::where('tournament_id', $id)
                    ->with('groupParticipants.participant')->get(),
            ]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Er is een fout opgetreden', 'error' => $e->getMessage()], 500);
        }
    }

    public function startGroupStage(Request $request, $id)
    {
        $tournament = Tournament::with('groups.groupParticipants.participant')->findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        if ($tournament->status !== 'upcoming') {
            return response()->json(['message' => 'Tournament is already started or completed'], 400);
        }
        if ($tournament->groups->isEmpty()) {
            return response()->json(['message' => 'Geen groepen aangemaakt'], 400);
        }

        $totalParticipants   = $tournament->participants->count();
        $assignedParticipants = $tournament->groups->sum(fn($g) => $g->groupParticipants->count());

        if ($totalParticipants !== $assignedParticipants) {
            return response()->json(['message' => 'Niet alle spelers zijn ingedeeld'], 400);
        }

        try {
            DB::beginTransaction();
            $tournament->update(['status' => 'ongoing']);
            $matchesGenerated = 0;

            foreach ($tournament->groups as $group) {
                GroupMatch::where('group_id', $group->id)->delete();
                $participants = $group->groupParticipants->pluck('participant')->all();
                if (count($participants) < 2) continue;

                $matches = $this->generateBalancedRoundRobin($participants);
                $matchNumber = 1;
                foreach ($matches as $match) {
                    GroupMatch::create([
                        'group_id'     => $group->id,
                        'player1_id'   => $match[0]->id,
                        'player2_id'   => $match[1]->id,
                        'match_number' => $matchNumber++,
                        'status'       => 'scheduled',
                    ]);
                    $matchesGenerated++;
                }
            }

            DB::commit();

            $tournament = Tournament::with([
                'address',
                'user',
                'participants',
                'groups.groupParticipants.participant',
                'groups.matches.player1',
                'groups.matches.player2',
                'groups.matches.winner',
            ])->findOrFail($id);

            return response()->json([
                'message'          => 'Groepsfase gestart!',
                'matches_generated' => $matchesGenerated,
                'tournament'       => $tournament,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Er is een fout opgetreden', 'error' => $e->getMessage()], 500);
        }
    }

    private function generateBalancedRoundRobin(array $participants)
    {
        $n = count($participants);
        $matches = [];

        if ($n % 2 !== 0) {
            $participants[] = null;
            $n++;
        }

        for ($round = 0; $round < $n - 1; $round++) {
            for ($i = 0; $i < $n / 2; $i++) {
                $home = ($round + $i) % ($n - 1);
                $away = $i === 0 ? $n - 1 : ($n - 1 - $i + $round) % ($n - 1);
                if ($participants[$home] !== null && $participants[$away] !== null) {
                    $matches[] = [$participants[$home], $participants[$away]];
                }
            }
        }

        return $matches;
    }

    public function endGroupStage(Request $request, $id)
    {
        $tournament = Tournament::with([
            'groups.groupParticipants.participant',
            'groups.matches',
        ])->findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $allMatchesCompleted = $tournament->groups->every(
            fn($g) => $g->matches
                ->filter(fn($m) => $m->player1_id !== null && $m->player2_id !== null)
                ->every(fn($m) => $m->status === 'completed')
        );

        if (!$allMatchesCompleted) {
            return response()->json(['message' => 'Niet alle groepswedstrijden zijn afgelopen'], 400);
        }

        $firstGroup        = $tournament->groups->first();
        $qualifiersPerGroup = $firstGroup->qualifiers_per_group ?? 2;
        $knockoutLegs      = $firstGroup->knockout_legs ?? 3;
        $knockoutFinalLegs = $firstGroup->knockout_final_legs ?? 5;
        $consolationLegs   = $firstGroup->consolation_legs ?? 3;
        $consolationFinalLegs = $firstGroup->consolation_final_legs ?? 3;
        $startScore        = $firstGroup->start_score ?? 501;

        $groupStandings = [];
        foreach ($tournament->groups as $group) {
            $groupStandings[] = $this->calculateGroupStandings($group);
        }

        $winners = [];
        $losers  = [];
        $maxPosition = max(array_map('count', $groupStandings));

        for ($pos = 0; $pos < $maxPosition; $pos++) {
            foreach ($groupStandings as $standings) {
                if (!isset($standings[$pos])) continue;
                if ($pos < $qualifiersPerGroup) {
                    $winners[] = $standings[$pos]['player_id'];
                } elseif ($tournament->has_consolation_knockout) {
                    $losers[] = $standings[$pos]['player_id'];
                }
            }
        }

        $mainMatches = 0;
        if (count($winners) >= 2) {
            $mainMatches = $this->generateKnockoutBracket(
                $tournament->id,
                $winners,
                'main',
                $knockoutLegs,
                $knockoutFinalLegs,
                $startScore
            );
        }

        $consolationMatches = 0;
        if ($tournament->has_consolation_knockout && count($losers) >= 2) {
            $consolationMatches = $this->generateKnockoutBracket(
                $tournament->id,
                $losers,
                'consolation',
                $consolationLegs,
                $consolationFinalLegs,
                $startScore
            );
        }

        $tournament->update(['group_stage_ended' => true]);

        return response()->json([
            'message'                    => 'Groepsfase beëindigd',
            'main_matches_generated'     => $mainMatches,
            'consolation_matches_generated' => $consolationMatches,
        ]);
    }

    // ─────────────────────────────────────────────────────────────
    // MATCH SCORES
    // ─────────────────────────────────────────────────────────────

    public function getMatchDetail(Request $request, $id, $matchId)
    {
        // Probeer group match
        $match = GroupMatch::with(['player1', 'player2', 'winner', 'group'])
            ->where('id', $matchId)
            ->whereHas('group', fn($q) => $q->where('tournament_id', $id))
            ->first();

        if ($match) {
            return response()->json([
                'match_type'       => 'group',
                'id'               => $match->id,
                'status'           => $match->status,
                'player1'          => $match->player1 ? ['id' => $match->player1->id, 'name' => $match->player1->name] : null,
                'player2'          => $match->player2 ? ['id' => $match->player2->id, 'name' => $match->player2->name] : null,
                'winner'           => $match->winner  ? ['id' => $match->winner->id,  'name' => $match->winner->name]  : null,
                'player1_legs_won' => $match->player1_legs_won,
                'player2_legs_won' => $match->player2_legs_won,
                'player1_average'  => $match->player1_average,
                'player2_average'  => $match->player2_average,
                'match_data'       => $match->match_data,
                'legs'             => $match->group->legs ?? 1,
                'start_score'      => $match->group->start_score ?? 501,
            ]);
        }

        // Probeer knockout match
        $match = KnockoutMatch::with(['player1', 'player2', 'winner'])
            ->where('id', $matchId)
            ->where('tournament_id', $id)
            ->first();

        if ($match) {
            return response()->json([
                'match_type'       => 'knockout',
                'id'               => $match->id,
                'status'           => $match->status,
                'player1'          => $match->player1 ? ['id' => $match->player1->id, 'name' => $match->player1->name] : null,
                'player2'          => $match->player2 ? ['id' => $match->player2->id, 'name' => $match->player2->name] : null,
                'winner'           => $match->winner  ? ['id' => $match->winner->id,  'name' => $match->winner->name]  : null,
                'player1_legs_won' => $match->player1_legs_won,
                'player2_legs_won' => $match->player2_legs_won,
                'player1_average'  => $match->player1_average,
                'player2_average'  => $match->player2_average,
                'match_data'       => $match->match_data,
                'legs'             => $match->legs,
                'start_score'      => $match->start_score ?? 501,
            ]);
        }

        return response()->json(['message' => 'Match niet gevonden'], 404);
    }

    public function updateMatchScore(Request $request, $id, $matchId)
    {
        $tournament = Tournament::findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'player1_legs_won' => 'required|integer|min:0',
            'player2_legs_won' => 'required|integer|min:0',
            'match_type'       => 'required|in:group,knockout',
        ]);

        $winnerId = null;
        if ($validated['player1_legs_won'] > $validated['player2_legs_won']) {
            $winnerId = 'player1_id';
        } elseif ($validated['player2_legs_won'] > $validated['player1_legs_won']) {
            $winnerId = 'player2_id';
        }

        if ($validated['match_type'] === 'knockout') {
            $match = KnockoutMatch::where('tournament_id', $id)->where('id', $matchId)->firstOrFail();
            $match->update([
                'player1_legs_won' => $validated['player1_legs_won'],
                'player2_legs_won' => $validated['player2_legs_won'],
                'winner_id'        => $match->$winnerId,
                'status'           => 'completed',
                'played_at'        => now(),
            ]);
            $this->promoteWinnerToNextRound($match, $tournament);
            return response()->json(['message' => 'Score bijgewerkt', 'match' => $match->load(['player1', 'player2', 'winner'])]);
        } else {
            $match = GroupMatch::where('id', $matchId)
                ->whereHas('group', fn($q) => $q->where('tournament_id', $id))
                ->firstOrFail();
            $match->update([
                'player1_legs_won' => $validated['player1_legs_won'],
                'player2_legs_won' => $validated['player2_legs_won'],
                'winner_id'        => $match->$winnerId,
                'status'           => 'completed',
                'played_at'        => now(),
            ]);
            return response()->json(['message' => 'Score bijgewerkt', 'match' => $match->load(['player1', 'player2', 'winner'])]);
        }
    }

    public function updateKnockoutRound(Request $request, $id, $round)
    {
        $tournament = Tournament::findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'legs'         => 'required|integer|min:1',
            'bracket_type' => 'required|in:main,consolation',
        ]);

        $matches = KnockoutMatch::where('tournament_id', $id)
            ->where('round', $round)
            ->where('bracket_type', $validated['bracket_type'])
            ->where('status', '!=', 'completed')
            ->get();

        foreach ($matches as $match) {
            $match->update(['legs' => $validated['legs']]);
        }

        return response()->json(['message' => 'Ronde instellingen bijgewerkt', 'updated' => $matches->count()]);
    }

    private function promoteWinnerToNextRound(KnockoutMatch $match, Tournament $tournament)
    {
        if (!$match->winner_id) return;

        // Get settings — group stage settings take priority
        $group = TournamentGroup::where('tournament_id', $match->tournament_id)->first();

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

        // Check if this is the first (outermost) round of the main bracket
        $isMainBracket = $match->bracket_type === 'main';
        $isFirstRound  = false;

        if ($isMainBracket) {
            $maxRound     = KnockoutMatch::where('tournament_id', $match->tournament_id)
                ->where('bracket_type', 'main')->max('round');
            $isFirstRound = $match->round === $maxRound;
        }

        // Send loser to consolation bracket (only for direct knockout, first round)
        if ($isMainBracket && $isFirstRound && $tournament->has_consolation_knockout && !$tournament->has_group_stage) {
            $loserId = $match->winner_id === $match->player1_id
                ? $match->player2_id
                : $match->player1_id;

            if ($loserId) {
                $this->addLoserToConsolation($match, $loserId, $consolationLegs, $consolationFinalLegs, $startScore);
            }
        }

        // Promote winner to next round
        if ($match->round <= 1) return;

        $nextRound    = $match->round - 1;
        $nextPosition = (int) floor($match->position / 2);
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

        if ($match->position % 2 === 0) {
            $nextMatch->update(['player1_id' => $match->winner_id]);
        } else {
            $nextMatch->update(['player2_id' => $match->winner_id]);
        }
    }

    /**
     * Dynamically place a loser into the consolation bracket.
     *
     * Strategy: each first-round main match position maps 1-to-1 to a consolation match.
     * Main positions 0&1 → consolation first-round matches at positions 0 and 1
     * (which then feed into consolation second round position 0).
     */
    /**
     * Pre-generate the consolation bracket structure (empty matches + bye advances).
     * Treats consolation exactly like a fresh tournament bracket:
     * losers get seed indices 0..n-1, placed via getBracketOrder.
     * Byes advance to next-round empty match slots.
     * Players are filled in later by addLoserToConsolation as main matches complete.
     */
    private function generateConsolationBracketStructure(
        int $tournamentId,
        int $loserCount,
        int $consolationLegs,
        int $consolationFinalLegs,
        int $startScore
    ): void {
        if ($loserCount < 2) return;

        $totalRounds = (int) ceil(log($loserCount, 2));
        $bracketSize = (int) pow(2, $totalRounds);
        $order       = $this->getBracketOrder($bracketSize);

        // Mark which bracket slots are "real" (will have a loser) vs bye
        $realSlots = array_fill(0, $bracketSize, false);
        for ($i = 0; $i < $loserCount; $i++) {
            $realSlots[$order[$i]] = true;
        }

        for ($i = 0; $i < $bracketSize; $i += 2) {
            $slot1Real = $realSlots[$i];
            $slot2Real = $realSlots[$i + 1];
            $position  = $i / 2;

            if (!$slot1Real && !$slot2Real) continue; // double bye, skip

            if (!$slot1Real || !$slot2Real) {
                // Single bye: pre-create the next-round match so the real loser can be placed there
                if ($totalRounds <= 1) continue;

                $nextRound    = $totalRounds - 1;
                $nextPosition = (int) floor($position / 2);
                $nextLegs     = $nextRound === 1 ? $consolationFinalLegs : $consolationLegs;

                KnockoutMatch::firstOrCreate(
                    [
                        'tournament_id' => $tournamentId,
                        'bracket_type' => 'consolation',
                        'round' => $nextRound,
                        'position' => $nextPosition
                    ],
                    ['legs' => $nextLegs, 'start_score' => $startScore, 'status' => 'scheduled']
                );
                continue;
            }

            // Both real: create a first-round consolation match (empty, filled later)
            $roundLegs = $totalRounds === 1 ? $consolationFinalLegs : $consolationLegs;
            KnockoutMatch::firstOrCreate(
                [
                    'tournament_id' => $tournamentId,
                    'bracket_type' => 'consolation',
                    'round' => $totalRounds,
                    'position' => $position
                ],
                ['legs' => $roundLegs, 'start_score' => $startScore, 'status' => 'scheduled']
            );
        }
    }

    /**
     * Place a loser from the main bracket first round into the consolation bracket.
     *
     * The consolation bracket structure is pre-generated. We derive each loser's
     * consolation seed index from their arrival order (sorted by main match position),
     * then use getBracketOrder to find their consolation bracket slot.
     */
    private function addLoserToConsolation(
        KnockoutMatch $mainMatch,
        int $loserId,
        int $consolationLegs,
        int $consolationFinalLegs,
        int $startScore
    ): void {
        $tournamentId = $mainMatch->tournament_id;

        // All real first-round main matches, sorted by position — this gives seed order
        $firstRoundMainMatches = KnockoutMatch::where('tournament_id', $tournamentId)
            ->where('bracket_type', 'main')
            ->where('round', $mainMatch->round)
            ->whereNotNull('player1_id')
            ->whereNotNull('player2_id')
            ->orderBy('position')
            ->pluck('position')
            ->toArray();

        $loserCount = count($firstRoundMainMatches);
        if ($loserCount < 2) return;

        // Seed index = position of this match in the sorted list
        $seedIndex = array_search($mainMatch->position, $firstRoundMainMatches);
        if ($seedIndex === false) return;

        $totalRounds = (int) ceil(log($loserCount, 2));
        $bracketSize = (int) pow(2, $totalRounds);
        $order       = $this->getBracketOrder($bracketSize);

        // Which bracket slot does this loser occupy?
        $bracketSlot = $order[$seedIndex];

        // Is the pair slot also real?
        $realSlots = array_fill(0, $bracketSize, false);
        for ($i = 0; $i < $loserCount; $i++) {
            $realSlots[$order[$i]] = true;
        }

        // Pair slot = the other slot in the same match pair
        $pairSlot     = ($bracketSlot % 2 === 0) ? $bracketSlot + 1 : $bracketSlot - 1;
        $matchPosition = (int) floor(min($bracketSlot, $pairSlot) / 2);

        if (!$realSlots[$pairSlot]) {
            // Bye: this loser advances directly to the next-round match
            if ($totalRounds <= 1) return;

            $nextRound    = $totalRounds - 1;
            $nextPosition = (int) floor($matchPosition / 2);

            $nextMatch = KnockoutMatch::where('tournament_id', $tournamentId)
                ->where('bracket_type', 'consolation')
                ->where('round', $nextRound)
                ->where('position', $nextPosition)
                ->first();

            if ($nextMatch) {
                // matchPosition even → player1 slot of next match, odd → player2
                if ($matchPosition % 2 === 0) {
                    $nextMatch->update(['player1_id' => $loserId]);
                } else {
                    $nextMatch->update(['player2_id' => $loserId]);
                }
            }
            return;
        }

        // Real match: find the first-round consolation match and fill the correct slot
        $consolMatch = KnockoutMatch::where('tournament_id', $tournamentId)
            ->where('bracket_type', 'consolation')
            ->where('round', $totalRounds)
            ->where('position', $matchPosition)
            ->first();

        if (!$consolMatch) return;

        // bracketSlot even within its pair → player1, odd → player2
        if ($bracketSlot % 2 === 0) {
            $consolMatch->update(['player1_id' => $loserId]);
        } else {
            $consolMatch->update(['player2_id' => $loserId]);
        }
    }

    // ─────────────────────────────────────────────────────────────
    // HELPERS
    // ─────────────────────────────────────────────────────────────

    private function calculateGroupStandings($group): array
    {
        $standings = [];

        foreach ($group->groupParticipants as $gp) {
            $standings[$gp->participant->id] = [
                'player_id'    => $gp->participant->id,
                'player_name'  => $gp->participant->name,
                'points'       => 0,
                'won' => 0,
                'lost' => 0,
                'legs_for'     => 0,
                'legs_against' => 0,
                'legs_diff' => 0,
            ];
        }

        foreach ($group->matches as $match) {
            if ($match->status === 'completed' && $match->winner_id) {
                $p1 = &$standings[$match->player1_id];
                $p2 = &$standings[$match->player2_id];

                $p1['legs_for']     += $match->player1_legs_won;
                $p1['legs_against'] += $match->player2_legs_won;
                $p2['legs_for']     += $match->player2_legs_won;
                $p2['legs_against'] += $match->player1_legs_won;

                if ($match->winner_id === $match->player1_id) {
                    $p1['won']++;
                    $p1['points'] += 3;
                    $p2['lost']++;
                } else {
                    $p2['won']++;
                    $p2['points'] += 3;
                    $p1['lost']++;
                }
            }
        }

        foreach ($standings as &$s) {
            $s['legs_diff'] = $s['legs_for'] - $s['legs_against'];
        }

        usort($standings, function ($a, $b) use ($group) {
            if ($b['points'] !== $a['points']) return $b['points'] - $a['points'];

            $h2h = $group->matches->first(function ($m) use ($a, $b) {
                return $m->status === 'completed' && $m->winner_id
                    && (($m->player1_id === $a['player_id'] && $m->player2_id === $b['player_id'])
                        || ($m->player1_id === $b['player_id'] && $m->player2_id === $a['player_id']));
            });

            if ($h2h?->winner_id) {
                if ($h2h->winner_id === $a['player_id']) return -1;
                if ($h2h->winner_id === $b['player_id']) return 1;
            }

            if ($b['legs_diff'] !== $a['legs_diff']) return $b['legs_diff'] - $a['legs_diff'];
            return $b['legs_for'] - $a['legs_for'];
        });

        return array_values($standings);
    }

    private function getBracketOrder(int $size): array
    {
        if ($size === 2) return [0, 1];
        $half   = $this->getBracketOrder($size / 2);
        $result = [];
        foreach ($half as $pos) {
            $result[] = $pos;
            $result[] = $size - 1 - $pos;
        }
        return $result;
    }

    private function generateKnockoutBracket(
        int $tournamentId,
        array $playerIds,
        string $bracketType,
        int $legs,
        int $finalLegs,
        int $startScore
    ): int {
        if (count($playerIds) < 2) return 0;

        $n            = count($playerIds);
        $totalRounds  = (int) ceil(log($n, 2));
        $bracketSize  = (int) pow(2, $totalRounds);

        $order        = $this->getBracketOrder($bracketSize);
        $bracketSlots = array_fill(0, $bracketSize, null);
        foreach ($playerIds as $seedIndex => $playerId) {
            $bracketSlots[$order[$seedIndex]] = $playerId;
        }

        $matchesCreated = 0;

        for ($i = 0; $i < $bracketSize; $i += 2) {
            $p1       = $bracketSlots[$i];
            $p2       = $bracketSlots[$i + 1];
            $position = $i / 2;

            if ($p1 === null && $p2 === null) continue;

            if ($p1 === null || $p2 === null) {
                $realPlayer = $p1 ?? $p2;

                if ($totalRounds === 1) {
                    KnockoutMatch::create([
                        'tournament_id' => $tournamentId,
                        'bracket_type'  => $bracketType,
                        'round'         => $totalRounds,
                        'position'      => $position,
                        'player1_id'    => $realPlayer,
                        'player2_id'    => null,
                        'legs'          => $finalLegs,
                        'start_score'   => $startScore,
                        'status'        => 'scheduled',
                    ]);
                    $matchesCreated++;
                    continue;
                }

                $nextRound    = $totalRounds - 1;
                $nextPosition = (int) floor($position / 2);
                $nextRoundLegs = $nextRound === 1 ? $finalLegs : $legs;

                $nextMatch = KnockoutMatch::where('tournament_id', $tournamentId)
                    ->where('bracket_type', $bracketType)
                    ->where('round', $nextRound)
                    ->where('position', $nextPosition)
                    ->first();

                if (!$nextMatch) {
                    $nextMatch = KnockoutMatch::create([
                        'tournament_id' => $tournamentId,
                        'bracket_type'  => $bracketType,
                        'round'         => $nextRound,
                        'position'      => $nextPosition,
                        'legs'          => $nextRoundLegs,
                        'start_score'   => $startScore,
                        'status'        => 'scheduled',
                    ]);
                }

                if ($position % 2 === 0) {
                    $nextMatch->update(['player1_id' => $realPlayer]);
                } else {
                    $nextMatch->update(['player2_id' => $realPlayer]);
                }
                continue;
            }

            $roundLegs = $totalRounds === 1 ? $finalLegs : $legs;

            KnockoutMatch::create([
                'tournament_id' => $tournamentId,
                'bracket_type'  => $bracketType,
                'round'         => $totalRounds,
                'position'      => $position,
                'player1_id'    => $p1,
                'player2_id'    => $p2,
                'legs'          => $roundLegs,
                'start_score'   => $startScore,
                'status'        => 'scheduled',
            ]);
            $matchesCreated++;
        }

        return $matchesCreated;
    }

    public function assignMatchBlock(Request $request, $id, $matchId)
    {
        $tournament = Tournament::findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $match = KnockoutMatch::where('tournament_id', $id)->findOrFail($matchId);

        if ($match->status === 'in_progress') {
            return response()->json(['message' => 'Kan blok niet wijzigen tijdens een lopende wedstrijd.'], 422);
        }

        $match->update(['block_id' => $request->input('block_id')]);

        return response()->json(['success' => true, 'block_id' => $match->block_id]);
    }

    public function assignGroupMatchBlock(Request $request, $id, $matchId)
    {
        $tournament = Tournament::findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $match = GroupMatch::whereHas('group', fn($q) => $q->where('tournament_id', $id))
            ->findOrFail($matchId);

        if ($match->status === 'in_progress') {
            return response()->json(['message' => 'Kan blok niet wijzigen tijdens een lopende wedstrijd.'], 422);
        }

        $match->update(['block_id' => $request->input('block_id')]);

        return response()->json(['success' => true, 'block_id' => $match->block_id]);
    }
}
