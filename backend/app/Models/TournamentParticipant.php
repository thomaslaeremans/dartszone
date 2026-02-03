<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TournamentParticipant extends Model
{
    protected $fillable = [
        'tournament_id',
        'user_id',
        'seed',
        'status',
        'matches_played',
        'matches_won',
        'matches_lost',
        'final_position',
        'registered_at',
    ];

    protected $casts = [
        'registered_at' => 'datetime',
    ];

    /**
     * Get the tournament
     */
    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    /**
     * Get the user/participant
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Calculate win rate
     */
    public function getWinRateAttribute(): float
    {
        if ($this->matches_played === 0) {
            return 0;
        }

        return round(($this->matches_won / $this->matches_played) * 100, 1);
    }

    /**
     * Check if participant is active
     */
    public function isActive(): bool
    {
        return in_array($this->status, ['registered', 'confirmed']);
    }

    /**
     * Check if participant is eliminated
     */
    public function isEliminated(): bool
    {
        return $this->status === 'eliminated';
    }
}
