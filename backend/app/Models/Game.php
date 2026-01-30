<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Game extends Model
{
    use HasFactory;

    protected $fillable = [
        'game_type',
        'status',
        'winner_id',
        'starting_score',
        'checkout_type',
        'legs',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    // Relationships
    public function winner()
    {
        return $this->belongsTo(User::class, 'winner_id');
    }

    public function players()
    {
        return $this->hasMany(GamePlayer::class);
    }

    public function throws()
    {
        return $this->hasMany(DartThrow::class);
    }
}
