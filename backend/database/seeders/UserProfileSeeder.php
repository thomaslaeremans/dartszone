<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\UserProfile;

class UserProfileSeeder extends Seeder
{
    public function run()
    {
        User::all()->each(function ($user) {
            UserProfile::firstOrCreate(
                ['user_id' => $user->id],
                [
                    'country' => 'België',
                    'dart_type' => 'Steel tip',
                    'team' => 'Geen team',
                    'dartbond' => 'Vlaamse Darts Bond',
                    'division' => 'Recreatief',
                ]
            );
        });
    }
}
