<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\DartsMatchController;
use App\Http\Controllers\Api\TournamentController;
use App\Http\Controllers\Api\FriendController;
use App\Http\Controllers\Api\ChallengeController;

// Public routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'getUser']);
    Route::put('/user/profile', [AuthController::class, 'updateProfile']);
    Route::put('/user/password', [AuthController::class, 'updatePassword']);
    Route::post('/user/avatar', [AuthController::class, 'updateAvatar']);
    Route::get('/users/search', [UserController::class, 'search']); // user search
    Route::get('/users/{id}', [UserController::class, 'show']);

    // Match routes
    Route::post('/matches', [DartsMatchController::class, 'store']);
    Route::get('/matches', [DartsMatchController::class, 'index']); // Recente matches
    Route::get('/matches/{id}', [DartsMatchController::class, 'show']); // Match detail

    // Tournament routes
    Route::get('/tournaments', [TournamentController::class, 'index']); // overzicht tornooi
    Route::post('/tournaments', [TournamentController::class, 'store']); // create tornooi
    Route::get('/tournaments/{id}', [TournamentController::class, 'show']); // detailpagina tornooi
    Route::put('/tournaments/{id}', [TournamentController::class, 'update']); // update tornooi instellingen
    Route::post('/tournaments/{id}/groups', [TournamentController::class, 'saveGroups']); // Groepen opslagen
    Route::post('/tournaments/{id}/generate-matches', [TournamentController::class, 'generateGroupMatches']); // Wedstrijden groepsfase genereren
    Route::post('/tournaments/{id}/start-group-stage', [TournamentController::class, 'startGroupStage']); // groepsfase starten
    Route::put('/tournaments/{id}/matches/{matchId}/score', [TournamentController::class, 'updateMatchScore']); // Match score invullen
    Route::post('/tournaments/{id}/end-group-stage', [TournamentController::class, 'endGroupStage']); // groepsfase beeindigen en brackets maken

    // Friends
    Route::get('/friends', [FriendController::class, 'index']);
    Route::post('/friends/add', [FriendController::class, 'add']);
    Route::post('/friends/{id}/accept', [FriendController::class, 'accept']);
    Route::delete('/friends/{id}', [FriendController::class, 'remove']);


    // Challenges
    Route::get('/challenges', [ChallengeController::class, 'index']);
    Route::post('/challenges', [ChallengeController::class, 'store']);
    Route::post('/challenges/{id}/accept', [ChallengeController::class, 'accept']);
    Route::post('/challenges/{id}/decline', [ChallengeController::class, 'decline']);
    Route::post('/challenges/{id}/throw', [ChallengeController::class, 'throw']);
    Route::get('/challenges/{id}', [ChallengeController::class, 'show']);
    Route::post('/challenges/{id}/complete', [ChallengeController::class, 'complete']);



    // Participant routes
    Route::post('/tournaments/{id}/participants', [TournamentController::class, 'addParticipant']);
    Route::delete('/tournaments/{id}/participants/{participantId}', [TournamentController::class, 'removeParticipant']);
});
