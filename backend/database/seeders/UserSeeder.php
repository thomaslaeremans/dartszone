<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            ['name' => 'Thomas Laeremans', 'email' => 'thomas@example.com', 'password' => Hash::make('password')],
            ['name' => 'Lisa Smets', 'email' => 'lisa@example.com', 'password' => Hash::make('password')],
            ['name' => 'Test User', 'email' => 'test@example.com', 'password' => Hash::make('password')],
            ['name' => 'John Doe', 'email' => 'john@example.com', 'password' => Hash::make('password')],
            ['name' => 'Jane Doe', 'email' => 'jane@example.com', 'password' => Hash::make('password')],

            ['name' => 'Player 6', 'email' => 'player6@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 7', 'email' => 'player7@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 8', 'email' => 'player8@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 9', 'email' => 'player9@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 10', 'email' => 'player10@example.com', 'password' => Hash::make('password')],

            ['name' => 'Player 11', 'email' => 'player11@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 12', 'email' => 'player12@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 13', 'email' => 'player13@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 14', 'email' => 'player14@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 15', 'email' => 'player15@example.com', 'password' => Hash::make('password')],

            ['name' => 'Player 16', 'email' => 'player16@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 17', 'email' => 'player17@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 18', 'email' => 'player18@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 19', 'email' => 'player19@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 20', 'email' => 'player20@example.com', 'password' => Hash::make('password')],

            ['name' => 'Player 21', 'email' => 'player21@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 22', 'email' => 'player22@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 23', 'email' => 'player23@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 24', 'email' => 'player24@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 25', 'email' => 'player25@example.com', 'password' => Hash::make('password')],

            ['name' => 'Player 26', 'email' => 'player26@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 27', 'email' => 'player27@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 28', 'email' => 'player28@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 29', 'email' => 'player29@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 30', 'email' => 'player30@example.com', 'password' => Hash::make('password')],

            ['name' => 'Player 31', 'email' => 'player31@example.com', 'password' => Hash::make('password')],
            ['name' => 'Player 32', 'email' => 'player32@example.com', 'password' => Hash::make('password')],
        ];

        foreach ($users as $user) {
            User::create($user);
        }
    }
}
