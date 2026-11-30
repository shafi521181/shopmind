<?php

namespace App\Services\Crm;

use App\Services\Crm\Contracts\ChannelProvider;
use App\Services\Crm\Providers\InstagramMessagingProvider;
use App\Services\Crm\Providers\MessengerProvider;
use App\Services\Crm\Providers\RestrictedChannelProvider;
use App\Services\Crm\Providers\UnavailableLiveChannelProvider;
use App\Services\Crm\Providers\WebsiteChannelProvider;
use App\Services\Crm\Providers\WhatsAppCloudProvider;

class ChannelProviderManager
{
    public function driver(?string $code = null): ChannelProvider
    {
        $code = $code ?? 'website';

        return match ($code) {
            'website' => app(WebsiteChannelProvider::class),
            'whatsapp' => $this->socialOrUnavailable('whatsapp', $this->whatsappReady(), WhatsAppCloudProvider::class),
            'messenger' => $this->socialOrUnavailable('messenger', $this->messengerReady(), MessengerProvider::class),
            'instagram' => $this->socialOrUnavailable('instagram', $this->instagramReady(), InstagramMessagingProvider::class),
            'linkedin' => new RestrictedChannelProvider(
                'linkedin',
                (string) config(
                    'shopmind.crm.channels.linkedin.restriction',
                    'LinkedIn does not expose a general-purpose consumer messaging API for this product.',
                ),
            ),
            'tiktok' => new RestrictedChannelProvider(
                'tiktok',
                (string) config(
                    'shopmind.crm.channels.tiktok.restriction',
                    'TikTok Business messaging is not integrated; no official ShopMind adapter.',
                ),
            ),
            default => new UnavailableLiveChannelProvider($code),
        };
    }

    /**
     * Legacy matrix (OMNI-1). Prefer CrmChannelReadinessService::report() for MOCKED/CONFIGURED/AUTHORIZED.
     *
     * @return list<array<string, mixed>>
     */
    public function readinessMatrix(): array
    {
        $report = app(CrmChannelReadinessService::class)->report();
        $byCode = collect($report['channels'])->keyBy('code');
        $rows = [];
        foreach (['website', 'whatsapp', 'messenger', 'instagram', 'linkedin', 'tiktok'] as $code) {
            $provider = $this->driver($code);
            $cfg = config("shopmind.crm.channels.{$code}", []);
            $row = $byCode->get($code, []);
            $rows[] = [
                'code' => $code,
                'available' => $provider->isAvailable(),
                'sandbox' => $provider->isSandbox(),
                'capabilities' => $provider->capabilities(),
                'unsupported' => $cfg['unsupported'] ?? [],
                'restriction' => $cfg['restriction'] ?? null,
                'supports_delivery_receipts' => $provider->supportsDeliveryReceipts(),
                'mock_transport' => (bool) config('shopmind.crm.mock_transport', true),
                'live_sends_authorized' => (bool) config('shopmind.crm.live_sends_authorized', false),
                'live_auto_replies_authorized' => (bool) config('shopmind.crm.live_auto_replies_authorized', false),
                'accuracy_status' => (string) ($report['accuracy_status'] ?? 'UNVERIFIED'),
                'readiness' => (string) ($row['readiness'] ?? CrmChannelReadinessService::STATE_MOCKED),
                'live_verified' => false,
            ];
        }

        return $rows;
    }

    private function whatsappReady(): bool
    {
        return (bool) config('shopmind.crm.channels.whatsapp.enabled')
            && filled(config('shopmind.crm.channels.whatsapp.access_token'))
            && filled(config('shopmind.crm.channels.whatsapp.phone_number_id'));
    }

    private function messengerReady(): bool
    {
        return (bool) config('shopmind.crm.channels.messenger.enabled')
            && filled(config('shopmind.crm.channels.messenger.page_access_token'))
            && filled(config('shopmind.crm.channels.messenger.app_secret'));
    }

    private function instagramReady(): bool
    {
        return (bool) config('shopmind.crm.channels.instagram.enabled')
            && filled(config('shopmind.crm.channels.instagram.access_token'));
    }

    /**
     * @param  class-string<ChannelProvider>  $class
     */
    private function socialOrUnavailable(string $code, bool $ready, string $class): ChannelProvider
    {
        if (! $ready) {
            return new UnavailableLiveChannelProvider($code);
        }

        return app($class);
    }
}
