<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Challenge extends Model
{
    protected $fillable = [
        'challenger_id',
        'opponent_id',
        'start_score',
        'best_of',
        'status',
        'match_id',
        'match_history',
        'leg_history',
        'stats',
        'current_leg',
        'current_turn',
        'completed_legs',
    ];

    protected $casts = [
        'match_history' => 'array',
        'leg_history' => 'array',
        'stats' => 'array',
        'completed_legs' => 'array'
    ];

    public function challenger(): BelongsTo
    {
        return $this->belongsTo(User::class, 'challenger_id');
    }

    public function opponent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'opponent_id');
    }

    public function match(): BelongsTo
    {
        return $this->belongsTo(DartsMatch::class, 'match_id');
    }
}
