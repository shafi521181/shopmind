<?php

namespace App\Services\Crm;

use App\Enums\UserType;
use App\Exceptions\DomainException;
use App\Models\CustomerProfile;
use App\Models\CustomerSegment;
use App\Models\CustomerSegmentMember;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SegmentationService
{
    /**
     * @param  array{name: string, code?: string, description?: string, rules: array, is_dynamic?: bool}  $data
     */
    public function create(array $data): CustomerSegment
    {
        return CustomerSegment::query()->create([
            'code' => $data['code'] ?? Str::slug($data['name']),
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'rules' => $data['rules'],
            'is_dynamic' => $data['is_dynamic'] ?? true,
            'is_active' => true,
        ]);
    }

    public function evaluate(CustomerSegment $segment): CustomerSegment
    {
        if (! $segment->is_dynamic) {
            throw new DomainException('Static segments are not rule-evaluated.', 422, 'static_segment');
        }

        return DB::transaction(function () use ($segment) {
            $matchedIds = $this->matchUserIds($segment->rules);
            CustomerSegmentMember::query()->where('customer_segment_id', $segment->id)->delete();

            foreach ($matchedIds as $userId) {
                CustomerSegmentMember::query()->create([
                    'customer_segment_id' => $segment->id,
                    'user_id' => $userId,
                    'added_at' => now(),
                    'source' => 'rules',
                ]);
            }

            $segment->last_evaluated_at = now();
            $segment->save();

            return $segment->fresh('members');
        });
    }

    public function addManual(CustomerSegment $segment, User $user): CustomerSegmentMember
    {
        return CustomerSegmentMember::query()->updateOrCreate(
            ['customer_segment_id' => $segment->id, 'user_id' => $user->id],
            ['added_at' => now(), 'source' => 'manual'],
        );
    }

    /**
     * @param  array<string, mixed>  $rules
     * @return list<int>
     */
    private function matchUserIds(array $rules): array
    {
        $query = User::query()->where('type', UserType::Customer);

        if (isset($rules[0]) && is_array($rules[0])) {
            foreach ($rules as $row) {
                $field = $row['field'] ?? null;
                $value = $row['value'] ?? null;
                if ($field === 'lifecycle_stage' && $value) {
                    $rules['lifecycle_stage'] = (array) $value;
                } elseif ($field === 'min_orders' && $value !== null) {
                    $rules['min_orders'] = (int) $value;
                } elseif ($field === 'tag' && $value) {
                    $rules['tag'] = (string) $value;
                }
            }
        }

        if (isset($rules['lifecycle_stage'])) {
            $stages = (array) $rules['lifecycle_stage'];
            $userIds = CustomerProfile::query()->whereIn('lifecycle_stage', $stages)->pluck('user_id');
            $query->whereIn('id', $userIds);
        }

        if (isset($rules['min_orders'])) {
            $min = (int) $rules['min_orders'];
            $userIds = Order::query()
                ->select('user_id')
                ->whereNotNull('user_id')
                ->groupBy('user_id')
                ->havingRaw('COUNT(*) >= ?', [$min])
                ->pluck('user_id');
            $query->whereIn('id', $userIds);
        }

        if (isset($rules['tag'])) {
            $tag = (string) $rules['tag'];
            $userIds = CustomerProfile::query()
                ->whereJsonContains('tags', $tag)
                ->pluck('user_id');
            $query->whereIn('id', $userIds);
        }

        return $query->pluck('id')->map(fn ($id) => (int) $id)->all();
    }
}
