<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Friend;
use Illuminate\Http\Request;

class FriendController extends Controller
{
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        // Vrienden waar JIJ de aanvrager bent
        $sentRequests = Friend::where('user_id', $userId)
            ->with(['friend', 'friend.stats'])
            ->get()
            ->map(function ($friend) {
                return [
                    'id' => $friend->id,
                    'friend' => $friend->friend,
                    'status' => $friend->status,
                ];
            });

        // Vrienden waar JIJ bent uitgenodigd
        $receivedRequests = Friend::where('friend_id', $userId)
            ->with(['user', 'user.stats'])
            ->get()
            ->map(function ($friend) {
                return [
                    'id' => $friend->id,
                    'friend' => $friend->user,
                    'status' => $friend->status,
                    'received' => true,
                ];
            });

        // ← GEBRUIK concat() in plaats van merge()
        $allFriends = $sentRequests->concat($receivedRequests);

        return response()->json([
            'friends' => $allFriends
        ]);
    }

    public function add(Request $request)
    {
        $validated = $request->validate([
            'friend_id' => 'required|exists:users,id',
        ]);

        // Check if niet jezelf toevoegt
        if ($validated['friend_id'] == $request->user()->id) {
            return response()->json([
                'message' => 'Je kunt jezelf niet toevoegen als vriend'
            ], 400);
        }

        // Check if al vrienden zijn
        $existing = Friend::where(function ($query) use ($request, $validated) {
            $query->where('user_id', $request->user()->id)
                ->where('friend_id', $validated['friend_id']);
        })->orWhere(function ($query) use ($request, $validated) {
            $query->where('user_id', $validated['friend_id'])
                ->where('friend_id', $request->user()->id);
        })->first();

        if ($existing) {
            return response()->json([
                'message' => 'Vriendschapsverzoek bestaat al'
            ], 400);
        }

        $friend = Friend::create([
            'user_id' => $request->user()->id,
            'friend_id' => $validated['friend_id'],
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Vriendschapsverzoek verstuurd',
            'friend' => $friend->load('friend'),
        ]);
    }

    public function remove(Request $request, $id)
    {
        $friend = Friend::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $friend->delete();

        return response()->json([
            'message' => 'Vriend verwijderd'
        ]);
    }

    public function accept(Request $request, $id)
    {
        $friend = Friend::where('id', $id)
            ->where('friend_id', $request->user()->id)
            ->where('status', 'pending')
            ->firstOrFail();

        $friend->update(['status' => 'accepted']);

        return response()->json([
            'message' => 'Vriendschapsverzoek geaccepteerd',
            'friend' => $friend->load('user'),
        ]);
    }
}
