<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tournament extends Model
{
    protected $fillable = [
        'name',
        'description',
        'game_type',
        'format',
        'status',
        'max_participants',
        'legs_per_match',
        'created_by',
        'winner_id',
        'registration_opens_at',
        'registration_closes_at',
        'starts_at',
        'completed_at',
    ];

    protected $casts = [
        'registration_opens_at' => 'datetime',
        'registration_closes_at' => 'datetime',
        'starts_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    /**
     * Get the user who created the tournament
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the tournament winner
     */
    public function winner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'winner_id');
    }

    /**
     * Get all participants of the tournament
     */
    public function participants(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'tournament_participants')
            ->withPivot([
                'seed',
                'status',
                'matches_played',
                'matches_won',
                'matches_lost',
                'final_position',
                'registered_at'
            ])
            ->withTimestamps();
    }

    /**
     * Get all tournament participant records
     */
    public function participantRecords(): HasMany
    {
        return $this->hasMany(TournamentParticipant::class);
    }

    /**
     * Get all matches in this tournament
     */
    public function matches(): HasMany
    {
        return $this->hasMany(TournamentMatch::class);
    }

    /**
     * Check if registration is open
     */
    public function isRegistrationOpen(): bool
    {
        $now = now();

        return $this->status === 'registration' &&
            ($this->registration_opens_at === null || $this->registration_opens_at <= $now) &&
            ($this->registration_closes_at === null || $this->registration_closes_at > $now);
    }

    /**
     * Check if tournament is full
     */
    public function isFull(): bool
    {
        return $this->participants()->count() >= $this->max_participants;
    }

    /**
     * Get current participant count
     */
    public function getParticipantCountAttribute(): int
    {
        return $this->participants()->count();
    }

    /**
     * Check if user is participating
     */
    public function hasParticipant(int $userId): bool
    {
        return $this->participants()->where('user_id', $userId)->exists();
    }

    /**
     * Scope for upcoming tournaments
     */
    public function scopeUpcoming($query)
    {
        return $query->where('status', 'upcoming')
            ->orWhere('status', 'registration')
            ->orderBy('starts_at', 'asc');
    }

    /**
     * Scope for active tournaments
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'in_progress');
    }

    /**
     * Scope for completed tournaments
     */
    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed')
            ->orderBy('completed_at', 'desc');
    }

    public function address()
    {
        return $this->belongsTo(Address::class);
    }
}
