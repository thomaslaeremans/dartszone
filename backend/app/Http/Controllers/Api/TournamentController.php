<?php

namespace App\Http\Controllers\Api;

use App\Models\Tournament;
use App\Models\Address;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth; // ← ADD THIS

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

    public function show($id)
    {
        $tournament = Tournament::with(['address', 'user'])->findOrFail($id);

        // Use Auth facade
        $isOwner = Auth::check() && $tournament->user_id === Auth::id();

        return response()->json([
            'tournament' => $tournament,
            'isOwner' => $isOwner
        ]);
    }
}
