<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TournamentGroup extends Model
{
    protected $fillable = [
        'tournament_id',
        'name',
        'legs',
        'start_score',
        'block_id',
        'qualifiers_per_group',
        'knockout_legs',
        'knockout_final_legs',
        'consolation_legs',
        'consolation_final_legs',
    ];

    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    public function groupParticipants(): HasMany
    {
        return $this->hasMany(TournamentGroupParticipant::class, 'group_id');
    }

    public function matches(): HasMany
    {
        return $this->hasMany(GroupMatch::class, 'group_id');
    }

    public function block(): BelongsTo
    {
        return $this->belongsTo(Block::class);
    }
}
