<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Lobby;
use Illuminate\Http\Request;

class LobbyController extends Controller
{
    // Alle open lobbies (niet van jezelf)
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $lobbies = Lobby::where('status', 'open')
            ->where('host_id', '!=', $userId)
            ->with('host.stats')
            ->latest()
            ->get();

        return response()->json(['lobbies' => $lobbies]);
    }

    // Jouw actieve lobby of lobby waar je in zit
    public function myLobby(Request $request)
    {
        $userId = $request->user()->id;

        $lobby = Lobby::where(function ($q) use ($userId) {
            $q->where('host_id', $userId)
                ->orWhere('guest_id', $userId);
        })
            ->whereIn('status', ['open', 'pending', 'active'])
            ->with(['host.stats', 'guest'])
            ->latest()
            ->first();

        return response()->json(['lobby' => $lobby]);
    }

    // Lobby aanmaken
    public function store(Request $request)
    {
        $validated = $request->validate([
            'start_score' => 'required|integer|min:101',
            'best_of' => 'required|integer|min:1|max:99',
        ]);

        // Sluit bestaande open lobbies van deze host
        Lobby::where('host_id', $request->user()->id)
            ->whereIn('status', ['open', 'pending'])
            ->update(['status' => 'cancelled']);

        $lobby = Lobby::create([
            'host_id' => $request->user()->id,
            'start_score' => $validated['start_score'],
            'best_of' => $validated['best_of'],
            'status' => 'open',
        ]);

        return response()->json([
            'message' => 'Lobby aangemaakt!',
            'lobby' => $lobby->load('host'),
        ], 201);
    }

    // Gast wil joinen
    public function join(Request $request, $id)
    {
        $lobby = Lobby::where('id', $id)
            ->where('status', 'open')
            ->where('host_id', '!=', $request->user()->id)
            ->firstOrFail();

        $lobby->update([
            'guest_id' => $request->user()->id,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Join request verstuurd!',
            'lobby' => $lobby->fresh()->load(['host', 'guest']),
        ]);
    }

    // Host accepteert de gast
    public function accept(Request $request, $id)
    {
        $lobby = Lobby::where('id', $id)
            ->where('host_id', $request->user()->id)
            ->where('status', 'pending')
            ->firstOrFail();

        $matchHistory = [
            ['player' => $lobby->host->name, 'score' => $lobby->start_score, 'legs_won' => 0],
            ['player' => $lobby->guest->name, 'score' => $lobby->start_score, 'legs_won' => 0],
        ];

        $legHistory = [
            ['player' => $lobby->host->name, 'throws' => []],
            ['player' => $lobby->guest->name, 'throws' => []],
        ];

        $stats = [
            ['player' => $lobby->host->name, 'average' => 0, 'total_throws' => 0, 'total_score' => 0, 'highest_checkout' => 0, 'total_180s' => 0],
            ['player' => $lobby->guest->name, 'average' => 0, 'total_throws' => 0, 'total_score' => 0, 'highest_checkout' => 0, 'total_180s' => 0],
        ];

        $lobby->update([
            'status' => 'active',
            'match_history' => $matchHistory,
            'leg_history' => $legHistory,
            'stats' => $stats,
            'current_leg' => 0,
            'current_turn' => 'host',
        ]);

        return response()->json([
            'message' => 'Spel gestart!',
            'lobby' => $lobby->fresh()->load(['host', 'guest']),
        ]);
    }

    // Host weigert de gast
    public function decline(Request $request, $id)
    {
        $lobby = Lobby::where('id', $id)
            ->where('host_id', $request->user()->id)
            ->where('status', 'pending')
            ->firstOrFail();

        $lobby->update([
            'guest_id' => null,
            'status' => 'open',
        ]);

        return response()->json(['message' => 'Speler geweigerd, lobby is weer open.']);
    }

    // Lobby verlaten / annuleren
    public function cancel(Request $request, $id)
    {
        $userId = $request->user()->id;

        $lobby = Lobby::where('id', $id)
            ->where(function ($q) use ($userId) {
                $q->where('host_id', $userId)->orWhere('guest_id', $userId);
            })
            ->whereIn('status', ['open', 'pending', 'active'])
            ->firstOrFail();

        $lobby->update(['status' => 'cancelled']);

        return response()->json(['message' => 'Lobby geannuleerd.']);
    }

    // Worp registreren (zelfde logica als ChallengeController)
    public function throw(Request $request, $id)
    {
        $validated = $request->validate([
            'score' => 'required|integer|min:0|max:180',
        ]);

        $lobby = Lobby::findOrFail($id);

        $userId = $request->user()->id;
        $isHost = $userId === $lobby->host_id;
        $expectedTurn = $lobby->current_turn;

        if (($expectedTurn === 'host' && !$isHost) ||
            ($expectedTurn === 'guest' && $isHost)
        ) {
            return response()->json(['message' => 'Het is niet jouw beurt'], 400);
        }

        $matchHistory = $lobby->match_history;
        $legHistory = $lobby->leg_history;
        $stats = $lobby->stats;
        $completedLegs = $lobby->completed_legs ?? [];

        $playerIndex = $isHost ? 0 : 1;

        $matchHistory[$playerIndex]['score'] -= $validated['score'];
        $legHistory[$playerIndex]['throws'][] = $validated['score'];

        $stats[$playerIndex]['total_throws']++;
        $stats[$playerIndex]['total_score'] += $validated['score'];
        $stats[$playerIndex]['average'] = round(
            $stats[$playerIndex]['total_score'] / $stats[$playerIndex]['total_throws'],
            2
        );

        if ($validated['score'] === 180) {
            $stats[$playerIndex]['total_180s']++;
        }

        if ($matchHistory[$playerIndex]['score'] === 0) {
            $matchHistory[$playerIndex]['legs_won']++;

            $completedLegs[] = [
                ['player' => 0, 'throws' => $legHistory[0]['throws']],
                ['player' => 1, 'throws' => $legHistory[1]['throws']],
            ];

            $legsToWin = ceil($lobby->best_of / 2);
            if ($matchHistory[$playerIndex]['legs_won'] >= $legsToWin) {
                $lobby->update([
                    'status' => 'completed',
                    'match_history' => $matchHistory,
                    'leg_history' => $legHistory,
                    'stats' => $stats,
                    'completed_legs' => $completedLegs,
                ]);

                return response()->json(['lobby' => $lobby->fresh()->load(['host', 'guest'])]);
            }

            $matchHistory[0]['score'] = $lobby->start_score;
            $matchHistory[1]['score'] = $lobby->start_score;
            $legHistory[0]['throws'] = [];
            $legHistory[1]['throws'] = [];
        }

        $nextTurn = $lobby->current_turn === 'host' ? 'guest' : 'host';

        $lobby->update([
            'match_history' => $matchHistory,
            'leg_history' => $legHistory,
            'stats' => $stats,
            'current_turn' => $nextTurn,
            'completed_legs' => $completedLegs,
        ]);

        return response()->json(['lobby' => $lobby->fresh()->load(['host', 'guest'])]);
    }

    public function show($id)
    {
        $lobby = Lobby::with(['host', 'guest'])->findOrFail($id);
        return response()->json(['lobby' => $lobby]);
    }
}
