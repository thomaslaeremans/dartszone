<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GamePlayer extends Model
{
    protected $fillable = [
        'game_id',
        'user_id',
        'position',
        'current_score',
        'legs_won',
        'darts_thrown',
        'total_score',
        'average',
        'checkout_attempts',
        'successful_checkouts',
        'highest_checkout',
        'ton_80s',
        'ton_40_plus',
        'ton_plus',
        'is_winner',
    ];

    protected $casts = [
        'is_winner' => 'boolean',
        'average' => 'decimal:2',
    ];

    public function game()
    {
        return $this->belongsTo(Game::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function throws()
    {
        return $this->hasMany(DartThrow::class, 'user_id', 'user_id')
            ->where('game_id', $this->game_id);
    }
}
