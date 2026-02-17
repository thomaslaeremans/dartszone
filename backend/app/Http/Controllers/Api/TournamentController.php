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
            'groups.groupParticipants.participant'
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

        // Alleen owner mag groepen opslaan
        if ($tournament->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'groups' => 'required|array',
            'groups.*.name' => 'required|string|max:255',
            'groups.*.participants' => 'array',
            'groups.*.participants.*.id' => 'required|exists:tournament_participants,id',
        ]);

        try {
            // Verwijder bestaande groepen
            TournamentGroup::where('tournament_id', $id)->delete();

            // Maak nieuwe groepen aan
            foreach ($validated['groups'] as $groupData) {
                $group = TournamentGroup::create([
                    'tournament_id' => $id,
                    'name' => $groupData['name'],
                ]);

                // Voeg participants toe aan groep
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
}
