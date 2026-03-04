<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\VerifyEmail;
use App\Models\User;
use App\Models\UserStats;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Cloudinary\Cloudinary;

class AuthController extends Controller
{
    /**
     * Register a new user
     */
    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'discriminator' => User::generateDiscriminator(),
        ]);

        // Create default stats for new user
        UserStats::create([
            'user_id' => $user->id,
            'total_games' => 0,
            'win_percentage' => 0,
            'total_180s' => 0,
            'highest_checkout' => 0,
            'average_score' => 0,
            'total_darts_thrown' => 0,
        ]);

        // Create default profile for new user
        $user->profile()->create([
            'country' => null,
            'dart_type' => null,
            'team' => null,
            'dartbond' => null,
            'division' => null,
        ]);

        // Send verification email via Mailtrap API (werkt ook op Railway)
        $this->sendVerificationEmail($user);

        return response()->json([
            'message' => 'Registratie succesvol. Controleer je e-mail om je account te activeren.',
        ], 201);
    }

    private function sendVerificationEmail(User $user): void
    {
        $expires = Carbon::now()->addHours(24)->timestamp;
        $hash = sha1($user->email);
        $baseUrl = env('APP_URL', 'http://localhost:8000');
        $url = "{$baseUrl}/api/email/verify/{$user->id}/{$hash}?expires={$expires}";
        $signature = hash_hmac('sha256', $url, config('app.key'));
        $verificationUrl = $url . '&signature=' . $signature;

        $apiToken = env('MAILTRAP_API_TOKEN');

        if ($apiToken) {
            // Gebruik Mailtrap HTTP API (werkt altijd, ook als SMTP geblokkeerd is)
            $html = view('emails.verify-email', [
                'user' => $user,
                'verificationUrl' => $verificationUrl,
            ])->render();

            $payload = [
                'from' => [
                    'email' => env('MAIL_FROM_ADDRESS', 'hello@demomailtrap.co'),
                    'name' => env('MAIL_FROM_NAME', 'DartsZone'),
                ],
                'to' => [
                    ['email' => $user->email, 'name' => $user->name],
                ],
                'subject' => 'Verifieer je e-mailadres - DartsZone',
                'html' => $html,
            ];

            $ch = curl_init('https://send.api.mailtrap.io/api/send');
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Authorization: Bearer ' . $apiToken,
                'Content-Type: application/json',
            ]);
            $response = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);

            \Log::info('Mailtrap API response', ['code' => $httpCode, 'body' => $response]);
        } else {
            // Fallback naar SMTP (lokaal)
            Mail::to($user->email)->send(new VerifyEmail($user));
        }
    }

    /**
     * Login user
     */
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['De opgegeven gegevens zijn onjuist.'],
            ]);
        }

        if (!$user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Verifieer eerst je e-mailadres. Controleer je inbox.',
                'email_unverified' => true,
            ], 403);
        }

        // Load stats + profile
        $user->load('stats', 'profile');

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'user' => $user,
            'token' => $token,
            'token_type' => 'Bearer',
        ]);
    }

    /**
     * Verify email address
     */
    public function verifyEmail(Request $request, $id, $hash)
    {
        $user = User::findOrFail($id);

        if (!hash_equals($hash, sha1($user->email))) {
            $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
            return redirect($frontendUrl . '/email-verified?status=invalid');
        }

        // Validate expiry
        $expires = $request->query('expires');
        if (!$expires || Carbon::now()->timestamp > $expires) {
            $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
            return redirect($frontendUrl . '/email-verified?status=expired');
        }

        // Validate signature
        $signature = $request->query('signature');
        $urlWithoutSignature = $request->url() . '?expires=' . $expires;
        $expectedSignature = hash_hmac('sha256', $urlWithoutSignature, config('app.key'));

        if (!hash_equals($expectedSignature, (string) $signature)) {
            $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
            return redirect($frontendUrl . '/email-verified?status=invalid');
        }

        if ($user->hasVerifiedEmail()) {
            $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
            return redirect($frontendUrl . '/email-verified?status=already_verified');
        }

        $user->markEmailAsVerified();
        event(new Verified($user));

        $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
        return redirect($frontendUrl . '/email-verified?status=success');
    }

    /**
     * Resend verification email
     */
    public function resendVerification(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json(['message' => 'Geen account gevonden met dit e-mailadres.'], 404);
        }

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'E-mailadres is al geverifieerd.'], 400);
        }

        $this->sendVerificationEmail($user);

        return response()->json(['message' => 'Verificatie e-mail opnieuw verstuurd.']);
    }

    /**
     * Logout user (revoke token)
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully'
        ]);
    }

    /**
     * Get authenticated user
     */
    public function getUser(Request $request)
    {
        $user = $request->user()->load('stats', 'profile');

        return response()->json($user);
    }

    /**
     * Update user + profile info
     */
    public function updateProfile(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email,' . $request->user()->id,
            'country' => 'nullable|string|max:255',
            'dart_type' => 'nullable|string|max:255',
            'team' => 'nullable|string|max:255',
            'dartbond' => 'nullable|string|max:255',
            'division' => 'nullable|string|max:255',
        ]);

        $user = $request->user();

        $user->update([
            'name' => $request->name,
            'email' => $request->email,
        ]);

        $user->profile()->update([
            'country' => $request->country,
            'dart_type' => $request->dart_type,
            'team' => $request->team,
            'dartbond' => $request->dartbond,
            'division' => $request->division,
        ]);

        $user->load('stats', 'profile');

        return response()->json([
            'message' => 'Profiel bijgewerkt',
            'user' => $user
        ]);
    }

    /**
     * Update avatar
     */
    public function updateAvatar(Request $request)
    {
        $request->validate([
            'avatar' => 'required|image|mimes:jpeg,png,jpg,gif|max:2048',
        ]);

        $user = $request->user();

        $cloudinary = new \Cloudinary\Cloudinary(
            sprintf(
                'cloudinary://%s:%s@%s',
                env('CLOUDINARY_API_KEY'),
                env('CLOUDINARY_API_SECRET'),
                env('CLOUDINARY_CLOUD_NAME')
            )
        );

        $cloudinary->configuration->api->clientConfig = ['verify' => false];

        $result = $cloudinary->uploadApi()->upload(
            $request->file('avatar')->getRealPath(),
            ['folder' => 'avatars']
        );

        $user->avatar = $result['secure_url'];
        $user->save();

        $user->load('stats', 'profile');

        return response()->json([
            'message' => 'Avatar bijgewerkt',
            'user' => $user,
        ]);
    }
}
