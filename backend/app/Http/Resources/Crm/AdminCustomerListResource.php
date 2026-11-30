<?php

namespace App\Http\Resources\Crm;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Slim staff CRM directory row — masks sensitive account fields.
 *
 * @mixin \App\Models\User
 */
class AdminCustomerListResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $status = $this->status instanceof \BackedEnum ? $this->status->value : $this->status;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'status' => $status,
            'last_login_at' => optional($this->last_login_at)?->toIso8601String(),
            'created_at' => optional($this->created_at)?->toIso8601String(),
            'updated_at' => optional($this->updated_at)?->toIso8601String(),
            'orders_count' => isset($this->orders_count) ? (int) $this->orders_count : null,
            'profile' => $this->whenLoaded('profile', fn () => $this->profile ? [
                'display_name' => $this->profile->display_name,
                'lifecycle_stage' => $this->profile->lifecycle_stage,
                'locale' => $this->profile->locale,
                'preferred_currency' => $this->profile->preferred_currency,
                'tags' => $this->profile->tags ?? [],
            ] : null),
        ];
    }
}
