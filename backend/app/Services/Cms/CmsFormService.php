<?php

namespace App\Services\Cms;

use App\Exceptions\DomainException;
use App\Models\CmsFormDefinition;
use App\Models\CmsFormSubmission;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class CmsFormService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @return list<CmsFormDefinition>
     */
    public function listDefinitions(): array
    {
        return CmsFormDefinition::query()->orderBy('key')->get()->all();
    }

    public function getByKey(string $key): CmsFormDefinition
    {
        $form = CmsFormDefinition::query()->where('key', $key)->first();
        if (! $form) {
            throw new DomainException('Form not found.', 404, 'cms_form_not_found');
        }

        return $form;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function upsertDefinition(array $data, User $actor): CmsFormDefinition
    {
        $fields = $data['fields'] ?? [];
        if (! is_array($fields) || $fields === []) {
            throw new DomainException('Form fields are required.', 422, 'cms_form_fields');
        }

        $form = CmsFormDefinition::query()->updateOrCreate(
            ['key' => $data['key']],
            [
                'name' => $data['name'],
                'locale' => $data['locale'] ?? config('shopmind.cms.default_locale', 'en'),
                'fields' => $fields,
                'settings' => $data['settings'] ?? null,
                'is_enabled' => (bool) ($data['is_enabled'] ?? true),
                'updated_by' => $actor->id,
            ]
        );

        $this->audit->record('cms.form.upserted', $form, null, ['key' => $form->key], $actor);

        return $form;
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function publicSubmit(string $key, array $payload, ?string $ip = null, ?string $sourcePage = null): CmsFormSubmission
    {
        $form = $this->getByKey($key);
        if (! $form->is_enabled) {
            throw new DomainException('Form is disabled.', 422, 'cms_form_disabled');
        }

        $settings = $form->settings ?? [];
        $honeypot = $settings['honeypot_field'] ?? 'website';
        if (! empty($payload[$honeypot])) {
            throw new DomainException('Submission rejected.', 422, 'cms_form_spam');
        }

        $limit = (int) config('shopmind.cms.form_rate_limit_per_minute', 10);
        $rateKey = 'cms_form_rate:'.$key.':'.hash('sha256', (string) $ip);
        $hits = (int) Cache::get($rateKey, 0);
        if ($hits >= $limit) {
            throw new DomainException('Too many submissions. Try again later.', 429, 'cms_form_rate_limited');
        }
        Cache::put($rateKey, $hits + 1, now()->addMinute());

        $this->validatePayload($form, $payload);

        $clean = [];
        foreach ($form->fields as $field) {
            $name = $field['name'] ?? null;
            if (! $name) {
                continue;
            }
            $clean[$name] = $payload[$name] ?? null;
        }

        return CmsFormSubmission::query()->create([
            'cms_form_definition_id' => $form->id,
            'payload' => $clean,
            'status' => 'new',
            'source_page' => $sourcePage,
            'ip_hash' => $ip ? hash('sha256', $ip) : null,
        ]);
    }

    public function listSubmissions(CmsFormDefinition $form, int $perPage = 25): LengthAwarePaginator
    {
        return $form->submissions()->latest('id')->paginate($perPage);
    }

    public function markHandled(CmsFormSubmission $submission, User $actor, string $status = 'handled'): CmsFormSubmission
    {
        $submission->status = $status;
        $submission->handled_by = $actor->id;
        $submission->handled_at = now();
        $submission->save();
        $this->audit->record('cms.form.submission_handled', $submission, null, ['status' => $status], $actor);

        return $submission;
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function validatePayload(CmsFormDefinition $form, array $payload): void
    {
        $errors = [];
        foreach ($form->fields as $field) {
            $name = $field['name'] ?? null;
            if (! $name) {
                continue;
            }
            $required = (bool) ($field['required'] ?? false);
            $value = $payload[$name] ?? null;
            if ($required && ($value === null || $value === '')) {
                $errors[$name] = ['This field is required.'];
            }
            $type = $field['type'] ?? 'text';
            if ($type === 'email' && $value && ! filter_var($value, FILTER_VALIDATE_EMAIL)) {
                $errors[$name] = ['Must be a valid email.'];
            }
            if ($type === 'url' && $value && ! filter_var($value, FILTER_VALIDATE_URL)) {
                $errors[$name] = ['Must be a valid URL.'];
            }
            $max = $field['max'] ?? null;
            if ($max && is_string($value) && Str::length($value) > (int) $max) {
                $errors[$name] = ["Must be at most {$max} characters."];
            }
        }

        if ($errors !== []) {
            throw new DomainException('Form validation failed.', 422, 'cms_form_invalid', $errors);
        }
    }
}
