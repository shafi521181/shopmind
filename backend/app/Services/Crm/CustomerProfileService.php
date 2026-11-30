<?php

namespace App\Services\Crm;

use App\Exceptions\DomainException;
use App\Models\CustomerProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CustomerProfileService
{
    public function ensure(User $user): CustomerProfile
    {
        return CustomerProfile::query()->firstOrCreate(
            ['user_id' => $user->id],
            [
                'display_name' => $user->name,
                'lifecycle_stage' => 'lead',
                'lifecycle_changed_at' => now(),
            ],
        );
    }

    /**
     * @param  array{display_name?: string, locale?: string, preferred_currency?: string, preferences?: array, tags?: array}  $data
     */
    public function update(User $user, array $data): CustomerProfile
    {
        $profile = $this->ensure($user);
        $profile->fill(collect($data)->only([
            'display_name', 'locale', 'preferred_currency', 'preferences', 'tags', 'date_of_birth', 'gender',
        ])->all());
        $profile->save();

        return $profile->fresh();
    }

    public function setLifecycle(User $user, string $stage, ?User $actor = null): CustomerProfile
    {
        $allowed = config('shopmind.crm.lifecycle_stages', []);
        if (! in_array($stage, $allowed, true)) {
            throw new DomainException('Invalid lifecycle stage.', 422, 'invalid_lifecycle');
        }

        return DB::transaction(function () use ($user, $stage) {
            $profile = $this->ensure($user);
            $from = $profile->lifecycle_stage;
            $profile->lifecycle_stage = $stage;
            $profile->lifecycle_changed_at = now();
            $profile->save();

            unset($from);

            return $profile->fresh();
        });
    }

    public function touchContacted(User $user): void
    {
        $profile = $this->ensure($user);
        $profile->last_contacted_at = now();
        $profile->save();
    }
}
