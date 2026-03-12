<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DartsMatch extends Model
{
    protected $table = 'matches';

    protected $fillable = [
        'user_id',
        'settings',
        'winner',
        'winner_user_id',
        'legs_won',
        'match_history',
        'legs_history',
        'stats',
    ];

    protected $casts = [
        'settings' => 'json',
        'legs_won' => 'json',
        'match_history' => 'json',
        'legs_history' => 'json',
        'stats' => 'json',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function players(): HasMany
    {
        return $this->hasMany(MatchPlayer::class, 'match_id');
    }
}
