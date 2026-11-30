<?php

namespace App\Services\Ai;

use App\Exceptions\DomainException;
use App\Models\Setting;

/**
 * Database feature flags. Missing rows stay enabled so classic installs keep working.
 * These flags do not grant live model calls.
 */
class AiFeatureGate
{
    public function enabled(string $key): bool
    {
        $value = Setting::query()->where('group', 'ai')->where('key', $key)->value('value');
        if ($value === null) {
            return true;
        }
        if (is_array($value)) {
            $value = $value['enabled'] ?? $value[0] ?? true;
        }

        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }

    public function assert(string $key): void
    {
        if ($this->enabled($key)) {
            return;
        }

        throw new DomainException('This AI feature is turned off.', 403, 'ai_feature_disabled');
    }
}
