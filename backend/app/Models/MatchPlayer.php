<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MatchPlayer extends Model
{
    protected $fillable = [
        'match_id',
        'user_id',
        'player_index',
        'legs_won',
        'darts_thrown',
        'score_180s',
        'score_140s',
        'average',
        'first9',
    ];

    public function match()
    {
        return $this->belongsTo(DartsMatch::class, 'match_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
