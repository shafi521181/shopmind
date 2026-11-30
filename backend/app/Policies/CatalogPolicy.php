<?php

namespace App\Policies;

use App\Models\User;

/**
 * Catalog authorization — UI hiding is not enough; middleware + this gate enforce RBAC.
 */
class CatalogPolicy
{
    public function manage(User $user): bool
    {
        return $user->hasPermission('catalog.manage');
    }

    public function viewAdmin(User $user): bool
    {
        return $user->hasPermission('catalog.manage') || $user->hasPermission('admin.access');
    }
}
