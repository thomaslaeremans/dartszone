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
        'address_id',
        'created_by',
        'max_participants',
        'has_group_stage',
        'status',
        'registration_opens_at',
        'registration_closes_at',
        'starts_at',
    ];

    protected $casts = [
        'has_group_stage' => 'boolean',
        'registration_opens_at' => 'datetime',
        'registration_closes_at' => 'datetime',
        'starts_at' => 'datetime',
    ];

    public function address(): BelongsTo
    {
        return $this->belongsTo(Address::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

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

    public function participantRecords(): HasMany
    {
        return $this->hasMany(TournamentParticipant::class);
    }

    public function matches(): HasMany
    {
        return $this->hasMany(TournamentMatch::class);
    }

    public function isRegistrationOpen(): bool
    {
        $now = now();

        return $this->status === 'upcoming' &&
            ($this->registration_opens_at === null || $this->registration_opens_at <= $now) &&
            ($this->registration_closes_at === null || $this->registration_closes_at > $now);
    }

    public function isFull(): bool
    {
        return $this->participants()->count() >= $this->max_participants;
    }

    public function getParticipantCountAttribute(): int
    {
        return $this->participants()->count();
    }

    public function hasParticipant(int $userId): bool
    {
        return $this->participants()->where('user_id', $userId)->exists();
    }

    public function scopeUpcoming($query)
    {
        return $query->where('status', 'upcoming')
            ->orderBy('starts_at', 'asc');
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'in_progress');
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed')
            ->orderBy('starts_at', 'desc');
    }
}
