<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DartsMatch extends Model
{
    protected $table = 'matches';

    protected $fillable = [
        'settings',
        'winner',
        'winner_user_id',
        'legs_won',
        'match_history',
        'legs_history',
        'stats',
    ];

    // ← GEBRUIK DEZE SYNTAX VOOR LARAVEL 11/12
    protected $casts = [
        'settings' => 'json',
        'legs_won' => 'json',
        'match_history' => 'json',
        'legs_history' => 'json',
        'stats' => 'json',
    ];

    public function players(): HasMany
    {
        return $this->hasMany(MatchPlayer::class, 'match_id');
    }
}
