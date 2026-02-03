<?php

namespace App\Http\Controllers\Api;

use App\Models\Tournament;
use App\Http\Controllers\Controller;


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
}
