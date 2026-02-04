<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tournament;
use App\Models\Address;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;


class TournamentController extends Controller
{
    /**
     * Haal alle toernooien op.
     */
    public function index()
    {
        $tournaments = Tournament::orderBy('starts_at', 'asc')->get();

        return response()->json([
            'success' => true,
            'data' => $tournaments,
        ]);
    }

    public function show(Tournament $tournament)
    {
        $tournament->load(['participantRecords.user']);
        $tournament->load(['address', 'participantRecords.user']);
        return response()->json([
            'success' => true,
            'data' => $tournament,
        ]);
    }

    public function store(Request $request)
    {
        // Log incoming request
        logger()->info('Tournament creation request', $request->all());
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'max_participants' => 'required|integer|min:4|max:128',
            'has_group_stage' => 'boolean',
            'registration_opens_at' => 'nullable|date',
            'registration_closes_at' => 'nullable|date|after:registration_opens_at',
            'starts_at' => 'nullable|date',

            // Address fields
            'street' => 'required|string',
            'house_number' => 'required|string',
            'bus_number' => 'nullable|string',
            'postal_code' => 'required|string',
            'city' => 'required|string',
            'country' => 'required|string',
        ]);

        try {
            DB::beginTransaction();

            // Create address first
            $address = Address::create([
                'street' => $validated['street'],
                'house_number' => $validated['house_number'],
                'bus_number' => $validated['bus_number'] ?? null,
                'postal_code' => $validated['postal_code'],
                'city' => $validated['city'],
                'country' => $validated['country'],
            ]);

            // Create tournament
            $tournament = Tournament::create([
                'name' => $validated['name'],
                'description' => $validated['description'],
                'address_id' => $address->id,
                'created_by' => $request->user()->id,
                'max_participants' => $validated['max_participants'],
                'has_group_stage' => $validated['has_group_stage'] ?? false,
                'status' => 'upcoming',
                'registration_opens_at' => $validated['registration_opens_at'],
                'registration_closes_at' => $validated['registration_closes_at'],
                'starts_at' => $validated['starts_at'],
            ]);

            DB::commit();

            return response()->json([
                'message' => 'Tournament created successfully',
                'tournament' => $tournament->load('address'),
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Error creating tournament',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
