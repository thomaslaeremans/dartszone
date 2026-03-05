<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Lobby extends Model
{
    protected $fillable = [
        'host_id',
        'guest_id',
        'start_score',
        'best_of',
        'status',
        'match_id',
        'match_history',
        'leg_history',
        'stats',
        'completed_legs',
        'current_leg',
        'current_turn',
    ];

    protected $casts = [
        'match_history' => 'array',
        'leg_history' => 'array',
        'stats' => 'array',
        'completed_legs' => 'array',
    ];

    public function host(): BelongsTo
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    public function guest(): BelongsTo
    {
        return $this->belongsTo(User::class, 'guest_id');
    }
}
