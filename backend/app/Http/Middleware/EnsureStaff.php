<?php

namespace App\Http\Middleware;

use App\Exceptions\DomainException;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureStaff
{
    public function handle(Request $request, Closure $next, ?string $permission = null): Response
    {
        $user = $request->user();

        if ($user === null || ! $user->isStaff() || ! $user->isActive()) {
            throw new DomainException('Staff access required.', 403, 'staff_required');
        }

        if ($permission !== null) {
            $options = preg_split('/[|,]/', $permission) ?: [$permission];
            $allowed = false;
            foreach ($options as $perm) {
                $trimmed = trim($perm);
                if ($trimmed !== '' && $user->hasPermission($trimmed)) {
                    $allowed = true;
                    break;
                }
            }
            if (! $allowed) {
                throw new DomainException('You are not authorized to perform this action.', 403, 'forbidden');
            }
        }

        return $next($request);
    }
}
