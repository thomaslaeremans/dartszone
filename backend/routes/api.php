<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\GameController;
use App\Http\Controllers\Api\TournamentController;
use App\Http\Controllers\Api\TournamentParticipantController;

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

    // Game routes
    Route::get('/games', [GameController::class, 'index']);
    Route::post('/games', [GameController::class, 'store']);
    Route::get('/games/{game}', [GameController::class, 'show']);
    Route::post('/games/{game}/start', [GameController::class, 'start']);
    Route::post('/games/{game}/throw', [GameController::class, 'recordThrow']);
    Route::get('/statistics', [GameController::class, 'statistics']);

    // Tournament Routes
    Route::get('/tournaments', [TournamentController::class, 'index']);
    Route::get('/tournaments/{tournament}', [TournamentController::class, 'show']);
    Route::post('/tournaments', [TournamentController::class, 'store']);
    Route::post('/tournaments/{tournament}/participants', [TournamentParticipantController::class, 'store']);
    Route::post('/tournaments/{tournament}/join', [TournamentParticipantController::class, 'join']);
    Route::delete('/tournaments/{tournament}/leave', [TournamentParticipantController::class, 'leave']);
});
