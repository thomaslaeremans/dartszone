<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class GamePlayer extends Model
{
    use HasFactory;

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
        'average' => 'decimal:2',
        'is_winner' => 'boolean',
    ];

    // Relationships
    public function game()
    {
        return $this->belongsTo(Game::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
