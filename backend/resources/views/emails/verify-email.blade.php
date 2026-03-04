<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verifieer je e-mailadres</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background-color: #0f0f0f;
            color: #ffffff;
            margin: 0;
            padding: 0;
        }
        .container {
            max-width: 520px;
            margin: 40px auto;
            background-color: #1a1a1a;
            border-radius: 12px;
            padding: 40px;
            border: 1px solid #2a2a2a;
        }
        .logo {
            font-size: 28px;
            font-weight: bold;
            color: #ffffff;
            margin-bottom: 8px;
        }
        .logo span {
            color: #e53e3e;
        }
        .tagline {
            color: #888;
            font-size: 14px;
            margin-bottom: 32px;
        }
        h1 {
            font-size: 22px;
            margin-bottom: 12px;
        }
        p {
            color: #aaaaaa;
            line-height: 1.6;
            margin-bottom: 16px;
        }
        .button {
            display: inline-block;
            background-color: #e53e3e;
            color: #ffffff !important;
            text-decoration: none;
            padding: 14px 32px;
            border-radius: 8px;
            font-weight: bold;
            font-size: 16px;
            margin: 24px 0;
        }
        .note {
            font-size: 12px;
            color: #666;
            margin-top: 24px;
            border-top: 1px solid #2a2a2a;
            padding-top: 16px;
        }
        .url {
            word-break: break-all;
            color: #666;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="logo">Darts<span>Zone</span></div>
        <div class="tagline">Jouw darts community</div>

        <h1>Welkom, {{ $user->name }}! 🎯</h1>

        <p>Bedankt voor je registratie op DartsZone. Klik op de knop hieronder om je e-mailadres te bevestigen en je account te activeren.</p>

        <a href="{{ $verificationUrl }}" class="button">E-mailadres verifiëren</a>

        <p>Deze link is <strong>24 uur geldig</strong>.</p>

        <div class="note">
            <p>Als je geen account hebt aangemaakt op DartsZone, kun je deze e-mail negeren.</p>
            <p class="url">Of kopieer deze URL: {{ $verificationUrl }}</p>
        </div>
    </div>
</body>
</html>