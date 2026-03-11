<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KnockoutMatch extends Model
{
    protected $fillable = [
        'tournament_id',
        'block_id',
        'bracket_type',
        'round',
        'position',
        'player1_id',
        'player2_id',
        'winner_id',
        'status',
        'player1_legs_won',
        'player2_legs_won',
        'player1_average',
        'player2_average',
        'match_data',
        'legs',
        'start_score',
        'played_at',
    ];

    protected $casts = [
        'match_data' => 'array',
        'played_at'  => 'datetime',
    ];

    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    public function block(): BelongsTo
    {
        return $this->belongsTo(Block::class);
    }

    public function player1(): BelongsTo
    {
        return $this->belongsTo(TournamentParticipant::class, 'player1_id');
    }

    public function player2(): BelongsTo
    {
        return $this->belongsTo(TournamentParticipant::class, 'player2_id');
    }

    public function winner(): BelongsTo
    {
        return $this->belongsTo(TournamentParticipant::class, 'winner_id');
    }
}
