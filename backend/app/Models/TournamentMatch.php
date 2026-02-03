<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TournamentMatch extends Model
{
    protected $fillable = [
        'tournament_id',
        'game_id',
        'round',
        'match_number',
        'player1_id',
        'player2_id',
        'winner_id',
        'player1_legs',
        'player2_legs',
        'status',
        'scheduled_at',
    ];

    protected $casts = [
        'scheduled_at' => 'datetime',
    ];

    /**
     * Get the tournament
     */
    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    /**
     * Get the associated game
     */
    public function game(): BelongsTo
    {
        return $this->belongsTo(Game::class);
    }

    /**
     * Get player 1
     */
    public function player1(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player1_id');
    }

    /**
     * Get player 2
     */
    public function player2(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player2_id');
    }

    /**
     * Get the winner
     */
    public function winner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'winner_id');
    }

    /**
     * Get the loser
     */
    public function getLoserAttribute(): ?User
    {
        if (!$this->winner_id) {
            return null;
        }

        if ($this->winner_id === $this->player1_id) {
            return $this->player2;
        }

        return $this->player1;
    }

    /**
     * Check if match is ready to be played
     */
    public function isReady(): bool
    {
        return $this->status === 'ready' &&
            $this->player1_id !== null &&
            $this->player2_id !== null;
    }

    /**
     * Check if match is completed
     */
    public function isCompleted(): bool
    {
        return $this->status === 'completed' && $this->winner_id !== null;
    }

    /**
     * Check if user is playing in this match
     */
    public function hasPlayer(int $userId): bool
    {
        return $this->player1_id === $userId || $this->player2_id === $userId;
    }

    /**
     * Get opponent for a given user
     */
    public function getOpponent(int $userId): ?User
    {
        if ($this->player1_id === $userId) {
            return $this->player2;
        }

        if ($this->player2_id === $userId) {
            return $this->player1;
        }

        return null;
    }

    /**
     * Get score for display (e.g., "3-1")
     */
    public function getScoreAttribute(): string
    {
        return "{$this->player1_legs}-{$this->player2_legs}";
    }

    /**
     * Scope for pending matches
     */
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    /**
     * Scope for ready matches
     */
    public function scopeReady($query)
    {
        return $query->where('status', 'ready')
            ->whereNotNull('player1_id')
            ->whereNotNull('player2_id');
    }

    /**
     * Scope for completed matches
     */
    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    /**
     * Scope for specific round
     */
    public function scopeRound($query, string $round)
    {
        return $query->where('round', $round);
    }
}
