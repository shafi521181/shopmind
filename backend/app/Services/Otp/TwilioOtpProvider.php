<?php

namespace App\Services\Otp;

use App\Exceptions\OtpNotConfiguredException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Sends SMS via Twilio REST when credentials are present.
 * Phase 12 ships the adapter wiring only — no plaintext OTP storage.
 */
class TwilioOtpProvider implements OtpProvider
{
    public function isConfigured(): bool
    {
        if (! config('shopmind.otp.enabled')) {
            return false;
        }

        $cfg = config('shopmind.otp.twilio');

        return filled($cfg['sid'] ?? null)
            && filled($cfg['token'] ?? null)
            && filled($cfg['from'] ?? null);
    }

    public function name(): string
    {
        return 'twilio';
    }

    public function send(string $phoneE164, string $code): void
    {
        if (! $this->isConfigured()) {
            throw new OtpNotConfiguredException('Twilio OTP credentials are not configured.');
        }

        $cfg = config('shopmind.otp.twilio');
        $sid = $cfg['sid'];

        $response = Http::asForm()
            ->withBasicAuth($sid, $cfg['token'])
            ->post("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json", [
                'To' => $phoneE164,
                'From' => $cfg['from'],
                'Body' => "Your ShopMind AI verification code is {$code}",
            ]);

        if (! $response->successful()) {
            Log::warning('otp.twilio_failed', [
                'status' => $response->status(),
                'phone_last4' => substr($phoneE164, -4),
            ]);

            throw new OtpNotConfiguredException('Unable to deliver OTP at this time.');
        }
    }
}
