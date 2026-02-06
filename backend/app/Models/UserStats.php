<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserStats extends Model
{
    protected $fillable = [
        'user_id',
        'total_games',
        'win_percentage',
        'total_180s',
        'highest_checkout',
        'average_score',
        'total_darts_thrown',
    ];

    protected $casts = [
        'win_percentage' => 'decimal:2',
        'average_score' => 'decimal:2',
        'total_games' => 'integer',
        'total_180s' => 'integer',
        'highest_checkout' => 'integer',
        'total_darts_thrown' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
