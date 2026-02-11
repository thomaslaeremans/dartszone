<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
        'allow_online_registration',
        'registration_deadline_date',
        'registration_deadline_time',
        'registration_fee',
        'tablet_scoring',
        'money_in_out',
        'address_id',
        'user_id',
        'status',
    ];

    protected $casts = [
        'start_date' => 'date',
        'start_time' => 'datetime',
        'registration_deadline_date' => 'date',
        'registration_deadline_time' => 'datetime',
        'has_group_stage' => 'boolean',
        'has_consolation_knockout' => 'boolean',
        'allow_online_registration' => 'boolean',
        'tablet_scoring' => 'boolean',
        'money_in_out' => 'boolean',
        'registration_fee' => 'decimal:2',
    ];

    public function address(): BelongsTo
    {
        return $this->belongsTo(Address::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
