<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\DartsMatchController;
use App\Http\Controllers\Api\TournamentController;
use App\Http\Controllers\Api\FriendController;
use App\Http\Controllers\Api\ChallengeController;
use App\Http\Controllers\Api\LobbyController;
use App\Http\Controllers\Api\TabletController;

// Public routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/email/resend', [AuthController::class, 'resendVerification']);
Route::get('/health', function () {
    return response()->json(['status' => 'ok']);
});
Route::get('/tournaments/{tournamentId}/results', [TabletController::class, 'getTournamentResults']);

// Email verification route
Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->name('verification.verify');

// ── Tablet routes (eigen token-auth via middleware) ───────────────
Route::post('/tablet/connect', [TabletController::class, 'connect']);

Route::middleware(\App\Http\Middleware\TabletSessionMiddleware::class)->group(function () {
    Route::get('/tablet/block', [TabletController::class, 'getBlock']);
    Route::get('/tablet/tournament-averages', [TabletController::class, 'getTournamentAverages']);
    Route::post('/tablet/matches/{id}/start', [TabletController::class, 'startMatch']);
    Route::post('/tablet/matches/{id}/score', [TabletController::class, 'updateScore']);
    Route::post('/tablet/heartbeat', [TabletController::class, 'heartbeat']);
    Route::delete('/tablet/disconnect', [TabletController::class, 'disconnect']);
});

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'getUser']);
    Route::put('/user/profile', [AuthController::class, 'updateProfile']);
    Route::put('/user/password', [AuthController::class, 'updatePassword']);
    Route::post('/user/avatar', [AuthController::class, 'updateAvatar']);
    Route::get('/users/search', [UserController::class, 'search']);
    Route::get('/users/{id}', [UserController::class, 'show']);

    // Match routes
    Route::post('/matches', [DartsMatchController::class, 'store']);
    Route::get('/matches', [DartsMatchController::class, 'index']);
    Route::get('/matches/{id}', [DartsMatchController::class, 'show']);

    // Tournament routes
    Route::get('/tournaments', [TournamentController::class, 'index']);
    Route::post('/tournaments', [TournamentController::class, 'store']);
    Route::get('/tournaments/{id}', [TournamentController::class, 'show']);
    Route::put('/tournaments/{id}', [TournamentController::class, 'update']);
    Route::post('/tournaments/{id}/groups', [TournamentController::class, 'saveGroups']);
    Route::post('/tournaments/{id}/generate-matches', [TournamentController::class, 'generateGroupMatches']);
    Route::post('/tournaments/{id}/start-group-stage', [TournamentController::class, 'startGroupStage']);
    Route::post('/tournaments/{id}/start-knockout', [TournamentController::class, 'startKnockout']);
    Route::put('/tournaments/{id}/matches/{matchId}/score', [TournamentController::class, 'updateMatchScore']);
    Route::put('/tournaments/{id}/knockout-round/{round}', [TournamentController::class, 'updateKnockoutRound']);
    Route::get('/tournaments/{id}/matches/{matchId}', [TournamentController::class, 'getMatchDetail']);
    Route::post('/tournaments/{id}/end-group-stage', [TournamentController::class, 'endGroupStage']);
    Route::patch('/tournaments/{id}/matches/{matchId}/block', [TournamentController::class, 'assignMatchBlock']);
    Route::patch('/tournaments/{id}/group-matches/{matchId}/block', [TournamentController::class, 'assignGroupMatchBlock']);

    // Tablet blok-beheer (admin)
    Route::get('/tournaments/{id}/blocks', [TabletController::class, 'getBlocks']);
    Route::post('/tournaments/{id}/blocks', [TabletController::class, 'createBlock']);
    Route::get('/tournaments/{id}/knockout-rounds', [TabletController::class, 'getKnockoutRounds']);
    Route::put('/blocks/{id}', [TabletController::class, 'updateBlock']);
    Route::post('/blocks/{id}/reset-qr', [TabletController::class, 'resetQr']);
    Route::post('/blocks/{id}/link-knockout-rounds', [TabletController::class, 'linkKnockoutRounds']);
    Route::post('/tournament-groups/{id}/link-block', [TabletController::class, 'linkGroupToBlock']);
    Route::delete('/tablet-sessions/{id}', [TabletController::class, 'forceDisconnect']);

    // Participant routes
    Route::post('/tournaments/{id}/participants', [TournamentController::class, 'addParticipant']);
    Route::delete('/tournaments/{id}/participants/{participantId}', [TournamentController::class, 'removeParticipant']);

    // Friends
    Route::get('/friends', [FriendController::class, 'index']);
    Route::post('/friends/add', [FriendController::class, 'add']);
    Route::post('/friends/{id}/accept', [FriendController::class, 'accept']);
    Route::delete('/friends/{id}', [FriendController::class, 'remove']);

    // Lobbies
    Route::get('/lobbies', [LobbyController::class, 'index']);
    Route::get('/lobbies/my', [LobbyController::class, 'myLobby']);
    Route::post('/lobbies', [LobbyController::class, 'store']);
    Route::get('/lobbies/{id}', [LobbyController::class, 'show']);
    Route::post('/lobbies/{id}/join', [LobbyController::class, 'join']);
    Route::post('/lobbies/{id}/accept', [LobbyController::class, 'accept']);
    Route::post('/lobbies/{id}/decline', [LobbyController::class, 'decline']);
    Route::post('/lobbies/{id}/cancel', [LobbyController::class, 'cancel']);
    Route::post('/lobbies/{id}/throw', [LobbyController::class, 'throw']);

    // Challenges
    Route::get('/challenges', [ChallengeController::class, 'index']);
    Route::post('/challenges', [ChallengeController::class, 'store']);
    Route::post('/challenges/{id}/accept', [ChallengeController::class, 'accept']);
    Route::post('/challenges/{id}/decline', [ChallengeController::class, 'decline']);
    Route::post('/challenges/{id}/throw', [ChallengeController::class, 'throw']);
    Route::get('/challenges/{id}', [ChallengeController::class, 'show']);
    Route::post('/challenges/{id}/complete', [ChallengeController::class, 'complete']);
});
