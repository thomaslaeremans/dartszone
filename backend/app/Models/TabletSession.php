<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class TabletSession extends Model
{
    protected $fillable = [
        'block_id',
        'token',
        'device_name',
        'ip_address',
        'last_seen_at',
        'expires_at',
    ];

    protected $casts = [
        'last_seen_at' => 'datetime',
        'expires_at'   => 'datetime',
    ];

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (TabletSession $session) {
            if (empty($session->token)) {
                $session->token = Str::random(64);
            }
        });
    }

    public function block(): BelongsTo
    {
        return $this->belongsTo(Block::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at->isPast();
    }
}
