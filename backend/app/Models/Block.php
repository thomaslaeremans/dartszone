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
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($block) {
            if (empty($block->qr_code)) {
                // Genereer unieke QR code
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
}
