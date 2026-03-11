<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Block extends Model
{
    protected $fillable = [
        'tournament_id',
        'name',
        'qr_code',
        'type',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($block) {
            if (empty($block->qr_code)) {
                $block->qr_code = Str::random(16);
            }
        });
    }

    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    public function groups(): HasMany
    {
        return $this->hasMany(TournamentGroup::class, 'block_id');
    }

    public function knockoutMatches(): HasMany
    {
        return $this->hasMany(KnockoutMatch::class, 'block_id');
    }

    public function tabletSessions(): HasMany
    {
        return $this->hasMany(TabletSession::class, 'block_id');
    }

    public function activeSession(): ?TabletSession
    {
        return $this->tabletSessions()
            ->where('expires_at', '>', now())
            ->latest()
            ->first();
    }

    public function regenerateQrCode(): void
    {
        $this->update(['qr_code' => Str::random(16)]);
    }
}
