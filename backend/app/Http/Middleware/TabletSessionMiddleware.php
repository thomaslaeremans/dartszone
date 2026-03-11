<?php

namespace App\Http\Middleware;

use App\Models\TabletSession;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class TabletSessionMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();

        if (!$token) {
            return response()->json(['message' => 'Tablet token ontbreekt.'], 401);
        }

        $session = TabletSession::where('token', $token)
            ->with('block.tournament')
            ->first();

        if (!$session) {
            return response()->json(['message' => 'Ongeldige tablet sessie.'], 401);
        }

        if ($session->isExpired()) {
            $session->delete();
            return response()->json(['message' => 'Tablet sessie verlopen. Scan opnieuw de QR-code.'], 401);
        }

        // Update heartbeat
        $session->update(['last_seen_at' => now()]);

        $request->merge(['tabletSession' => $session]);
        $request->attributes->set('tabletSession', $session);

        return $next($request);
    }
}
