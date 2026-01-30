<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Game;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class GameController extends Controller
{
    /**
     * Display a listing of games for the authenticated user
     */
    public function index(Request $request)
    {
        try {
            $user = $request->user();

            if (!$user) {
                return response()->json(['error' => 'Unauthenticated'], 401);
            }

            // Get games where user is a participant
            $games = Game::whereHas('players', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })
                ->with(['winner', 'players.user'])
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'success' => true,
                'games' => $games
            ]);
        } catch (\Exception $e) {
            Log::error('GameController index error: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'error' => 'Er is iets fout gegaan',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    // ... rest of your methods
}
