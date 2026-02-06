<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserProfile extends Model
{
    protected $fillable = [
        'user_id',
        'country',
        'dart_type',
        'team',
        'dartbond',
        'division',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
