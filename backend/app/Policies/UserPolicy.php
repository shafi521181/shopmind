<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function view(User $actor, User $subject): bool
    {
        if ($actor->id === $subject->id) {
            return true;
        }

        return $actor->hasPermission('users.view');
    }

    public function update(User $actor, User $subject): bool
    {
        return $actor->id === $subject->id;
    }

    public function suspend(User $actor, User $subject): bool
    {
        if ($actor->id === $subject->id) {
            return false;
        }

        return $actor->hasPermission('users.suspend');
    }

    public function accessAdmin(User $actor): bool
    {
        return $actor->hasPermission('admin.access');
    }
}
