<?php

namespace App\Http\Controllers\Api;

use App\Models\Tournament;
use App\Models\Address;
use App\Models\TournamentParticipant;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;
use App\Models\TournamentGroup;
use App\Models\TournamentGroupParticipant;
use App\Models\GroupMatch;
use Illuminate\Support\Facades\DB;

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
            'groups.matches.winner'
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
        ]);

        $match = GroupMatch::where('id', $matchId)
            ->whereHas('group', function ($query) use ($id) {
                $query->where('tournament_id', $id);
            })
            ->firstOrFail();

        // Bepaal winnaar
        $winnerId = null;
        if ($validated['player1_legs_won'] > $validated['player2_legs_won']) {
            $winnerId = $match->player1_id;
        } elseif ($validated['player2_legs_won'] > $validated['player1_legs_won']) {
            $winnerId = $match->player2_id;
        }

        $match->update([
            'player1_legs_won' => $validated['player1_legs_won'],
            'player2_legs_won' => $validated['player2_legs_won'],
            'winner_id' => $winnerId,
            'status' => 'completed',
            'played_at' => now(),
        ]);

        return response()->json([
            'message' => 'Score bijgewerkt',
            'match' => $match->load(['player1', 'player2', 'winner']),
        ]);
    }
}
