<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\URL;

class VerifyEmail extends Mailable
{
    use Queueable, SerializesModels;

    public User $user;
    public string $verificationUrl;

    public function __construct(User $user)
    {
        $this->user = $user;
        $this->verificationUrl = $this->buildVerificationUrl($user);
    }

    protected function buildVerificationUrl(User $user): string
    {
        $expires = Carbon::now()->addHours(24)->timestamp;
        $hash = sha1($user->email);

        $baseUrl = env('APP_URL', 'http://localhost:8000');
        $url = "{$baseUrl}/api/email/verify/{$user->id}/{$hash}?expires={$expires}";

        $signature = hash_hmac('sha256', $url, config('app.key'));

        $verificationUrl = $url . '&signature=' . $signature;

        return $verificationUrl;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Verifieer je e-mailadres - DartsZone',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.verify-email',
        );
    }
}
