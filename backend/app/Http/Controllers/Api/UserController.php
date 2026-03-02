<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class UserController extends Controller
{
    public function show($id)
    {
        $user = User::with(['profile', 'stats'])->findOrFail($id);

        return response()->json([
            'user' => $user
        ]);
    }

    public function search(Request $request)
    {
        Log::info('Search called', [
            'query' => $request->input('query'),
            'user' => $request->user() ? $request->user()->id : 'no user'
        ]);

        $query = $request->input('query');

        if (!$query) {
            return response()->json(['users' => []]);
        }

        try {
            $users = User::where('name', 'like', "%{$query}%")
                ->orWhere('email', 'like', "%{$query}%")
                ->limit(10)
                ->get(['id', 'name', 'email', 'avatar', 'discriminator']);

            Log::info('Search results', ['count' => $users->count()]);

            return response()->json([
                'users' => $users
            ]);
        } catch (\Exception $e) {
            Log::error('Search error', ['error' => $e->getMessage()]);
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}
