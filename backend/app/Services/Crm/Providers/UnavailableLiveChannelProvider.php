<?php

namespace App\Services\Crm\Providers;

use App\Exceptions\DomainException;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use App\Services\Crm\Contracts\ChannelProvider;

/**
 * Live channel stub when credentials / official API adapter are not wired.
 * Refuses to send or fake delivery confirmations.
 */
class UnavailableLiveChannelProvider implements ChannelProvider
{
    public function __construct(
        private readonly string $channelCode,
    ) {}

    public function code(): string
    {
        return $this->channelCode;
    }

    public function isSandbox(): bool
    {
        return true;
    }

    public function isAvailable(): bool
    {
        return false;
    }

    public function capabilities(): array
    {
        return [];
    }

    public function supportsDeliveryReceipts(): bool
    {
        return false;
    }

    public function send(CrmConversation $conversation, CrmMessage $message, array $options = []): array
    {
        throw new DomainException(
            "Channel {$this->channelCode} is unavailable until official credentials and API adapter are configured.",
            503,
            'channel_unavailable',
        );
    }

    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool
    {
        return false;
    }

    public function parseWebhook(array $payload): array
    {
        throw new DomainException(
            "Channel {$this->channelCode} webhook parsing unavailable.",
            503,
            'channel_unavailable',
        );
    }
}
