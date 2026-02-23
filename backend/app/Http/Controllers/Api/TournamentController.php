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

        return response()->json([
            'tournaments' => $tournaments
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'tournament_type' => 'required|in:enkel,dubbel',
            'gender' => 'required|in:heren,dames,gemengd,aspiranten,junioren,g-darts,ander',
            'start_date' => 'required|date|after:today',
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
            // 1. Maak eerst het adres aan
            $address = Address::create([
                'street' => $validated['street'],
                'house_number' => $validated['house_number'],
                'bus_number' => $validated['bus_number'] ?? null,
                'postal_code' => $validated['postal_code'],
                'city' => $validated['city'],
                'country' => $validated['country'],
            ]);

            // 2. Maak het toernooi aan met address_id en user_id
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
            Log::error('Tournament create error:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'Er is een fout opgetreden bij het aanmaken van het toernooi',
                'error' => $e->getMessage()
            ], 500);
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
            'knockoutMatches.winner'
        ])->findOrFail($id);

        $isOwner = false;
        if ($request->user()) {
            $isOwner = $tournament->user_id === $request->user()->id;
        }

        return response()->json([
            'tournament' => $tournament,
            'isOwner' => $isOwner
        ]);
    }

    public function update(Request $request, $id)
    {
        $tournament = Tournament::findOrFail($id);

        // Check if user is owner
        if ($tournament->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Unauthorized'
            ], 403);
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
            // Update tournament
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

            // Update address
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
            Log::error('Tournament update error:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'Er is een fout opgetreden',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function addParticipant(Request $request, $id)
    {
        $tournament = Tournament::findOrFail($id);

        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id',
            'name' => 'required|string|max:255',
        ]);

        // Check if tournament is full
        $currentParticipants = $tournament->participants()->count();
        if ($currentParticipants >= $tournament->max_players) {
            return response()->json([
                'message' => 'Toernooi is vol'
            ], 400);
        }

        // Check if user already registered
        if ($validated['user_id']) {
            $exists = TournamentParticipant::where('tournament_id', $id)
                ->where('user_id', $validated['user_id'])
                ->exists();

            if ($exists) {
                return response()->json([
                    'message' => 'Deze gebruiker is al ingeschreven'
                ], 400);
            }
        }

        $participant = TournamentParticipant::create([
            'tournament_id' => $id,
            'user_id' => $validated['user_id'],
            'name' => $validated['name'],
        ]);

        return response()->json([
            'message' => 'Deelnemer toegevoegd',
            'participant' => $participant->load('user'),
        ], 201);
    }

    // Remove participant
    public function removeParticipant(Request $request, $id, $participantId)
    {
        $tournament = Tournament::findOrFail($id);

        $participant = TournamentParticipant::where('tournament_id', $id)
            ->where('id', $participantId)
            ->firstOrFail();

        // Allow if: owner OR user is removing themselves
        $isOwner = $tournament->user_id === $request->user()->id;
        $isOwnParticipant = $participant->user_id === $request->user()->id;

        if (!$isOwner && !$isOwnParticipant) {
            return response()->json([
                'message' => 'Unauthorized'
            ], 403);
        }

        $participant->delete();

        return response()->json([
            'message' => 'Deelnemer verwijderd'
        ]);
    }

    public function saveGroups(Request $request, $id)
    {
        $tournament = Tournament::findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'groups' => 'required|array',
            'groups.*.name' => 'required|string|max:255',
            'groups.*.participants' => 'array',
            'groups.*.participants.*.id' => 'required|exists:tournament_participants,id',
            'settings' => 'required|array',
            'settings.legs' => 'required|integer',
            'settings.startScore' => 'required|integer',
        ]);

        try {
            TournamentGroup::where('tournament_id', $id)->delete();

            foreach ($validated['groups'] as $groupData) {
                $group = TournamentGroup::create([
                    'tournament_id' => $id,
                    'name' => $groupData['name'],
                    'legs' => $validated['settings']['legs'],
                    'start_score' => $validated['settings']['startScore'],
                ]);

                foreach ($groupData['participants'] ?? [] as $participant) {
                    TournamentGroupParticipant::create([
                        'group_id' => $group->id,
                        'participant_id' => $participant['id'],
                    ]);
                }
            }

            return response()->json([
                'message' => 'Groepen opgeslagen',
                'groups' => TournamentGroup::where('tournament_id', $id)
                    ->with('groupParticipants.participant')
                    ->get(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Er is een fout opgetreden',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function generateGroupMatches(Request $request, $id)
    {
        $tournament = Tournament::with('groups.groupParticipants.participant')->findOrFail($id);

        // Alleen owner mag matches genereren
        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        try {
            $matchesGenerated = 0;

            foreach ($tournament->groups as $group) {
                // Verwijder oude matches als ze er zijn
                GroupMatch::where('group_id', $group->id)->delete();

                $participants = $group->groupParticipants->pluck('participant')->all();
                $participantCount = count($participants);

                if ($participantCount < 2) {
                    continue; // Skip groepen met minder dan 2 spelers
                }

                // Round-robin: iedereen speelt tegen iedereen
                $matchNumber = 1;
                for ($i = 0; $i < $participantCount; $i++) {
                    for ($j = $i + 1; $j < $participantCount; $j++) {
                        GroupMatch::create([
                            'group_id' => $group->id,
                            'player1_id' => $participants[$i]->id,
                            'player2_id' => $participants[$j]->id,
                            'match_number' => $matchNumber,
                            'status' => 'scheduled',
                        ]);
                        $matchNumber++;
                        $matchesGenerated++;
                    }
                }
            }

            return response()->json([
                'message' => 'Wedstrijdschema gegenereerd',
                'matches_generated' => $matchesGenerated,
                'groups' => TournamentGroup::where('tournament_id', $id)
                    ->with(['matches.player1', 'matches.player2', 'matches.winner'])
                    ->get(),
            ]);
        } catch (\Exception $e) {
            Log::error('Match generation error:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'message' => 'Er is een fout opgetreden',
                'error' => $e->getMessage()
            ], 500);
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

        $totalParticipants = $tournament->participants->count();
        $assignedParticipants = $tournament->groups->sum(function ($group) {
            return $group->groupParticipants->count();
        });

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
                $participantCount = count($participants);

                if ($participantCount < 2) {
                    continue;
                }

                // Berger tables algorithm voor balanced scheduling
                $matches = $this->generateBalancedRoundRobin($participants);

                $matchNumber = 1;
                foreach ($matches as $match) {
                    GroupMatch::create([
                        'group_id' => $group->id,
                        'player1_id' => $match[0]->id,
                        'player2_id' => $match[1]->id,
                        'match_number' => $matchNumber,
                        'status' => 'scheduled',
                    ]);
                    $matchNumber++;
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
                'groups.matches.winner'
            ])->findOrFail($id);

            return response()->json([
                'message' => 'Groepsfase gestart!',
                'matches_generated' => $matchesGenerated,
                'tournament' => $tournament,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Er is een fout opgetreden',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Generate balanced round-robin schedule using circle method
     * Zorgt dat spelers niet direct achter elkaar spelen
     */
    private function generateBalancedRoundRobin(array $participants)
    {
        $n = count($participants);
        $matches = [];

        // Als oneven aantal, voeg dummy speler toe
        if ($n % 2 !== 0) {
            $participants[] = null; // dummy voor bye
            $n++;
        }

        // Circle method
        for ($round = 0; $round < $n - 1; $round++) {
            for ($i = 0; $i < $n / 2; $i++) {
                $home = ($round + $i) % ($n - 1);
                $away = ($n - 1 - $i + $round) % ($n - 1);

                // Als i == 0, laatste speler speelt tegen roterende speler
                if ($i == 0) {
                    $away = $n - 1;
                }

                // Skip als één van beide een bye is
                if ($participants[$home] !== null && $participants[$away] !== null) {
                    $matches[] = [$participants[$home], $participants[$away]];
                }
            }
        }

        return $matches;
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
            'match_type' => 'required|in:group,knockout', // ← ADD
        ]);

        // Bepaal winnaar
        $winnerId = null;
        if ($validated['player1_legs_won'] > $validated['player2_legs_won']) {
            $winnerId = 'player1_id';
        } elseif ($validated['player2_legs_won'] > $validated['player1_legs_won']) {
            $winnerId = 'player2_id';
        }

        if ($validated['match_type'] === 'knockout') {
            $match = KnockoutMatch::where('tournament_id', $id)
                ->where('id', $matchId)
                ->firstOrFail();

            $match->update([
                'player1_legs_won' => $validated['player1_legs_won'],
                'player2_legs_won' => $validated['player2_legs_won'],
                'winner_id' => $match->$winnerId,
                'status' => 'completed',
                'played_at' => now(),
            ]);

            // Promoveer winnaar naar volgende ronde (als die bestaat)
            $this->promoteWinnerToNextRound($match);

            return response()->json([
                'message' => 'Score bijgewerkt',
                'match' => $match->load(['player1', 'player2', 'winner']),
            ]);
        } else {
            // Bestaande group match logic...
            $match = GroupMatch::where('id', $matchId)
                ->whereHas('group', function ($query) use ($id) {
                    $query->where('tournament_id', $id);
                })
                ->firstOrFail();

            $match->update([
                'player1_legs_won' => $validated['player1_legs_won'],
                'player2_legs_won' => $validated['player2_legs_won'],
                'winner_id' => $match->$winnerId,
                'status' => 'completed',
                'played_at' => now(),
            ]);

            return response()->json([
                'message' => 'Score bijgewerkt',
                'match' => $match->load(['player1', 'player2', 'winner']),
            ]);
        }
    }

    private function promoteWinnerToNextRound($match)
    {
        if (!$match->winner_id || $match->round <= 1) {
            return; // Geen winnaar of dit is al de finale
        }

        // Zoek de next round match
        $nextRound = $match->round - 1;
        $nextPosition = floor($match->position / 2);

        $nextMatch = KnockoutMatch::where('tournament_id', $match->tournament_id)
            ->where('bracket_type', $match->bracket_type)
            ->where('round', $nextRound)
            ->where('position', $nextPosition)
            ->first();

        if (!$nextMatch) {
            // Maak next round match aan
            $nextMatch = KnockoutMatch::create([
                'tournament_id' => $match->tournament_id,
                'bracket_type' => $match->bracket_type,
                'round' => $nextRound,
                'position' => $nextPosition,
                'legs' => $match->legs,
                'start_score' => $match->start_score,
                'status' => 'scheduled',
            ]);
        }

        // Zet winnaar in de juiste positie (even position = player1, odd = player2)
        if ($match->position % 2 === 0) {
            $nextMatch->update(['player1_id' => $match->winner_id]);
        } else {
            $nextMatch->update(['player2_id' => $match->winner_id]);
        }
    }

    public function endGroupStage(Request $request, $id)
    {
        $tournament = Tournament::with([
            'groups.groupParticipants.participant',
            'groups.matches'
        ])->findOrFail($id);

        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Check of alle group matches compleet zijn
        $allMatchesCompleted = $tournament->groups->every(function ($group) {
            return $group->matches->every(function ($match) {
                return $match->status === 'completed';
            });
        });

        if (!$allMatchesCompleted) {
            return response()->json([
                'message' => 'Niet alle groepswedstrijden zijn afgelopen'
            ], 400);
        }

        // Bereken standings per groep en haal winnaars + verliezers op
        $winners = [];
        $losers = [];

        foreach ($tournament->groups as $group) {
            $standings = $this->calculateGroupStandings($group);

            // Top 2 gaan door naar main knockout
            if (count($standings) >= 2) {
                $winners[] = $standings[0]['player_id'];
                $winners[] = $standings[1]['player_id'];

                // Rest gaat naar consolation (als enabled)
                if ($tournament->has_consolation_knockout) {
                    for ($i = 2; $i < count($standings); $i++) {
                        $losers[] = $standings[$i]['player_id'];
                    }
                }
            }
        }

        // Genereer main knockout bracket
        $mainMatches = $this->generateKnockoutBracket(
            $tournament->id,
            $winners,
            'main',
            $tournament->knockout_legs ?? 5,
            $tournament->knockout_start_score ?? 501
        );

        // Genereer consolation knockout (als enabled)
        $consolationMatches = 0;
        if ($tournament->has_consolation_knockout && count($losers) > 0) {
            $consolationMatches = $this->generateKnockoutBracket(
                $tournament->id,
                $losers,
                'consolation',
                $tournament->knockout_legs ?? 3,
                $tournament->knockout_start_score ?? 501
            );
        }

        return response()->json([
            'message' => 'Groepsfase beëindigd',
            'main_matches_generated' => $mainMatches,
            'consolation_matches_generated' => $consolationMatches,
        ]);
    }

    private function calculateGroupStandings($group)
    {
        $standings = [];

        // Initialiseer standings
        foreach ($group->groupParticipants as $gp) {
            $standings[$gp->participant->id] = [
                'player_id' => $gp->participant->id,
                'player_name' => $gp->participant->name,
                'points' => 0,
                'won' => 0,
                'lost' => 0,
                'legs_for' => 0,
                'legs_against' => 0,
                'legs_diff' => 0,
            ];
        }

        // Bereken stats
        foreach ($group->matches as $match) {
            if ($match->status === 'completed' && $match->winner_id) {
                $p1 = &$standings[$match->player1_id];
                $p2 = &$standings[$match->player2_id];

                $p1['legs_for'] += $match->player1_legs_won;
                $p1['legs_against'] += $match->player2_legs_won;
                $p2['legs_for'] += $match->player2_legs_won;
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

        // Bereken leg verschil
        foreach ($standings as &$s) {
            $s['legs_diff'] = $s['legs_for'] - $s['legs_against'];
        }

        // Sorteer
        usort($standings, function ($a, $b) use ($group) {
            if ($b['points'] !== $a['points']) {
                return $b['points'] - $a['points'];
            }

            // Check onderling resultaat bij gelijke punten
            $headToHead = $group->matches->first(function ($m) use ($a, $b) {
                return $m->status === 'completed'
                    && $m->winner_id
                    && (($m->player1_id === $a['player_id'] && $m->player2_id === $b['player_id'])
                        || ($m->player1_id === $b['player_id'] && $m->player2_id === $a['player_id']));
            });

            if ($headToHead && $headToHead->winner_id) {
                if ($headToHead->winner_id === $a['player_id']) return -1;
                if ($headToHead->winner_id === $b['player_id']) return 1;
            }

            if ($b['legs_diff'] !== $a['legs_diff']) {
                return $b['legs_diff'] - $a['legs_diff'];
            }

            return $b['legs_for'] - $a['legs_for'];
        });

        return $standings;
    }

    private function generateKnockoutBracket($tournamentId, $playerIds, $bracketType, $legs, $startScore)
    {
        // Shuffle voor random seeding
        shuffle($playerIds);

        // Bereken aantal rondes (log2 van aantal spelers, afgerond naar boven)
        $playerCount = count($playerIds);
        $totalRounds = ceil(log($playerCount, 2));

        // Vul aan naar macht van 2 met nulls (byes)
        $nextPowerOf2 = pow(2, $totalRounds);
        while (count($playerIds) < $nextPowerOf2) {
            $playerIds[] = null;
        }

        $matchesCreated = 0;

        // Maak eerste ronde matches
        for ($i = 0; $i < count($playerIds); $i += 2) {
            KnockoutMatch::create([
                'tournament_id' => $tournamentId,
                'bracket_type' => $bracketType,
                'round' => $totalRounds,
                'position' => $i / 2,
                'player1_id' => $playerIds[$i],
                'player2_id' => $playerIds[$i + 1],
                'legs' => $legs,
                'start_score' => $startScore,
                'status' => 'scheduled',
            ]);
            $matchesCreated++;
        }

        return $matchesCreated;
    }
}
