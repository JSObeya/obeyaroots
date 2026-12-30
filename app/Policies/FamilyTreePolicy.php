<?php

namespace App\Policies;

use App\Models\FamilyTree;
use App\Models\User;

class FamilyTreePolicy
{
    public function view(User $user, FamilyTree $tree): bool
    {
        return $tree->roleForUser($user) !== null;
    }

    public function edit(User $user, FamilyTree $tree): bool
    {
        return in_array($tree->roleForUser($user), [
            FamilyTree::ROLE_OWNER,
            FamilyTree::ROLE_EDITOR,
        ], true);
    }

    public function manageCollaborators(User $user, FamilyTree $tree): bool
    {
        return $tree->roleForUser($user) === FamilyTree::ROLE_OWNER;
    }

    public function manageShareLinks(User $user, FamilyTree $tree): bool
    {
        return $tree->roleForUser($user) === FamilyTree::ROLE_OWNER;
    }

    public function manageSettings(User $user, FamilyTree $tree): bool
    {
        return $tree->roleForUser($user) === FamilyTree::ROLE_OWNER;
    }

    public function export(User $user, FamilyTree $tree): bool
    {
        return $tree->roleForUser($user) === FamilyTree::ROLE_OWNER;
    }

    public function delete(User $user, FamilyTree $tree): bool
    {
        return $tree->roleForUser($user) === FamilyTree::ROLE_OWNER;
    }
}
