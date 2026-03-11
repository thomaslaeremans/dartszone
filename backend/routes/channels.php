<?php

use Illuminate\Support\Facades\Broadcast;
use App\Models\Tournament;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('tournament.{tournamentId}', function ($user, $tournamentId) {
    return $user->id === Tournament::find($tournamentId)?->owner_id;
});

Broadcast::channel('board.{token}', function ($user, $token) {
    return true; // publiek kanaal voor tablets
});
