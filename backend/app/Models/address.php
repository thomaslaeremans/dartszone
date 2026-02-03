<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class address extends Model
{
    public function tournaments()
    {
        return $this->hasMany(Tournament::class);
    }
}
