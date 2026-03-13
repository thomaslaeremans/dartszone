<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GroupMatch extends Model
{
    protected $fillable = [
        'group_id',
        'player1_id',
        'player2_id',
        'match_number',
        'block_id',
        'status',
        'winner_id',
        'player1_legs_won',
        'player2_legs_won',
        'player1_average',
        'player2_average',
        'match_data',
        'played_at',
    ];

    protected $casts = [
        'match_data' => 'array',
        'played_at'  => 'datetime',
    ];

    public function group(): BelongsTo
    {
        return $this->belongsTo(TournamentGroup::class, 'group_id');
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

    public function block(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Block::class);
    }
}
