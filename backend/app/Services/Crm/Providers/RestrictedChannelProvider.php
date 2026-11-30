<?php

namespace App\Services\Crm\Providers;

use App\Exceptions\DomainException;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use App\Services\Crm\Contracts\ChannelProvider;

/**
 * Explicit unavailable channel (LinkedIn / TikTok messaging restrictions).
 */
class RestrictedChannelProvider implements ChannelProvider
{
    public function __construct(
        private readonly string $channelCode,
        private readonly string $restriction,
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
            "Channel {$this->channelCode} is unavailable: {$this->restriction}",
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
            "Channel {$this->channelCode} webhooks unavailable: {$this->restriction}",
            503,
            'channel_unavailable',
        );
    }
}
