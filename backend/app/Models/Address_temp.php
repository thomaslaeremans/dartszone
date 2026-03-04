<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Address extends Model
{
    protected $fillable = [
        'street',
        'house_number',
        'bus_number',
        'postal_code',
        'city',
        'country',
    ];

    public function tournaments()
    {
        return $this->hasMany(Tournament::class);
    }
}
