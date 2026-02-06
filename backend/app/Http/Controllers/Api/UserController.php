<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function show($id)
    {
        $user = User::with(['profile', 'stats'])->findOrFail($id);

        return response()->json([
            'user' => $user
        ]);
    }
}
