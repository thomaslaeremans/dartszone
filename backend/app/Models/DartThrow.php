<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DartThrow extends Model
{
    protected $table = 'throws';

    protected $fillable = [
        'game_id',
        'user_id',
        'round_number',
        'dart_1',
        'dart_2',
        'dart_3',
        'total_score',
        'remaining_score',
        'is_bust',
        'is_checkout',
    ];

    protected $casts = [
        'is_bust' => 'boolean',
        'is_checkout' => 'boolean',
    ];

    public function game()
    {
        return $this->belongsTo(Game::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
