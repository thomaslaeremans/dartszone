<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tournament extends Model
{
    protected $fillable = [
        'name',
        'description',
        'tournament_type',
        'gender',
        'start_date',
        'start_time',
        'max_players',
        'has_group_stage',
        'has_consolation_knockout',
        'knockout_legs',
        'knockout_final_legs',
        'consolation_legs',
        'consolation_final_legs',
        'knockout_start_score',
        'allow_online_registration',
        'registration_deadline_date',
        'registration_deadline_time',
        'registration_fee',
        'tablet_scoring',
        'money_in_out',
        'address_id',
        'user_id',
        'status',
        'group_stage_ended',
    ];

    protected $casts = [
        'start_date'                => 'date:Y-m-d',
        'registration_deadline_date' => 'date:Y-m-d',
        'has_group_stage'           => 'boolean',
        'has_consolation_knockout'  => 'boolean',
        'allow_online_registration' => 'boolean',
        'tablet_scoring'            => 'boolean',
        'money_in_out'              => 'boolean',
        'registration_fee'          => 'decimal:2',
        'group_stage_ended'         => 'boolean',
    ];

    protected function startTime(): Attribute
    {
        return Attribute::make(
            get: fn($value) => $value ? substr($value, 0, 5) : null,
            set: fn($value) => $value,
        );
    }

    protected function registrationDeadlineTime(): Attribute
    {
        return Attribute::make(
            get: fn($value) => $value ? substr($value, 0, 5) : null,
            set: fn($value) => $value,
        );
    }

    public function address(): BelongsTo
    {
        return $this->belongsTo(Address::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function participants(): HasMany
    {
        return $this->hasMany(TournamentParticipant::class);
    }

    public function groups(): HasMany
    {
        return $this->hasMany(TournamentGroup::class);
    }

    public function blocks(): HasMany
    {
        return $this->hasMany(Block::class);
    }

    public function knockoutMatches(): HasMany
    {
        return $this->hasMany(KnockoutMatch::class);
    }
}
