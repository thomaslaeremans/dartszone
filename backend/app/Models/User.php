<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'avatar',
        'last_seen_at',
        'discriminator',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $appends = ['is_online'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'last_seen_at' => 'datetime',
        ];
    }

    public function isOnline(): bool
    {
        return $this->last_seen_at && $this->last_seen_at->gt(now()->subMinutes(5));
    }

    public function getIsOnlineAttribute(): bool
    {
        return $this->isOnline();
    }

    public function stats()
    {
        return $this->hasOne(UserStats::class);
    }

    public function profile()
    {
        return $this->hasOne(UserProfile::class);
    }

    public static function generateDiscriminator()
    {
        do {
            $code = str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT);
        } while (self::where('discriminator', $code)->exists());

        return $code;
    }
}
