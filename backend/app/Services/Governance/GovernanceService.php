<?php

namespace App\Services\Governance;

use App\Models\ConfigRevision;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;

class GovernanceService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    public function revise(
        string $scope,
        ?string $subjectKey,
        ?array $before,
        ?array $after,
        ?User $actor,
        ?string $note = null,
    ): ConfigRevision {
        return ConfigRevision::query()->create([
            'scope' => $scope,
            'subject_key' => $subjectKey,
            'before' => $before,
            'after' => $after,
            'actor_user_id' => $actor?->id,
            'note' => $note,
        ]);
    }

    public function audit(string $action, Model $subject, ?array $before, ?array $after, ?User $actor): void
    {
        $this->audit->record(
            $action,
            $subject,
            $before,
            $after,
            $actor,
            'user',
            request()->ip(),
        );
    }

    public function hashSecret(string $plaintext): string
    {
        return hash('sha256', $plaintext);
    }

    public function encryptSecret(string $plaintext): string
    {
        return Crypt::encryptString($plaintext);
    }

    public function maskEmail(?string $email): ?string
    {
        if ($email === null || $email === '') {
            return $email;
        }
        [$local, $domain] = array_pad(explode('@', $email, 2), 2, '');
        if ($domain === '') {
            return Str::mask($email, '*', 2);
        }
        $keep = min(2, strlen($local));

        return Str::mask($local, '*', $keep).'@'.$domain;
    }

    /** @return array{plaintext: string, prefix: string, hash: string} */
    public function mintApiSecret(): array
    {
        $plaintext = 'sm_'.Str::random(40);
        $prefix = substr($plaintext, 0, 10);

        return [
            'plaintext' => $plaintext,
            'prefix' => $prefix,
            'hash' => $this->hashSecret($plaintext),
        ];
    }
}
