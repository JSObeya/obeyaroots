<?php

namespace App\Http\Controllers;

use App\Models\FamilyTree;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CollaborationController extends Controller
{
    public function invite(Request $request, FamilyTree $tree): RedirectResponse
    {
        $this->authorize('manageCollaborators', $tree);

        $validated = $request->validate([
            'email' => ['required', 'string', 'lowercase', 'email'],
            'role' => ['required', Rule::in([FamilyTree::ROLE_EDITOR, FamilyTree::ROLE_VIEWER])],
        ]);

        $targetUser = User::where('email', $validated['email'])->first();

        if (! $targetUser) {
            return back()->withErrors([
                'email' => "No Lineage account exists for {$validated['email']} yet. Ask your relative to register first, then invite them with this email.",
            ]);
        }

        if ((int) $targetUser->id === (int) $tree->owner_id) {
            return back()->withErrors([
                'email' => 'This user is already the owner of this family tree.',
            ]);
        }

        $tree->members()->syncWithoutDetaching([
            $targetUser->id => [
                'role' => $validated['role'],
                'invited_by' => $request->user()->id,
            ],
        ]);

        // If already a member, ensure role is updated
        $tree->members()->updateExistingPivot($targetUser->id, [
            'role' => $validated['role'],
            'invited_by' => $request->user()->id,
        ]);

        $roleLabel = $validated['role'] === FamilyTree::ROLE_EDITOR ? 'Can edit' : 'Can view';

        return back()->with('success', "Added {$targetUser->name} ({$roleLabel}).");
    }

    public function updateRole(Request $request, FamilyTree $tree, User $user): RedirectResponse
    {
        $this->authorize('manageCollaborators', $tree);

        if ((int) $user->id === (int) $tree->owner_id) {
            return back()->withErrors(['role' => 'The tree owner role cannot be changed.']);
        }

        $validated = $request->validate([
            'role' => ['required', Rule::in([FamilyTree::ROLE_EDITOR, FamilyTree::ROLE_VIEWER])],
        ]);

        $attached = $tree->members()->where('users.id', $user->id)->exists();
        abort_unless($attached, 404);

        $tree->members()->updateExistingPivot($user->id, [
            'role' => $validated['role'],
        ]);

        return back()->with('success', "Updated {$user->name}'s permissions.");
    }

    public function removeMember(Request $request, FamilyTree $tree, User $user): RedirectResponse
    {
        $this->authorize('manageCollaborators', $tree);

        if ((int) $user->id === (int) $tree->owner_id) {
            return back()->withErrors(['member' => 'The tree owner cannot be removed.']);
        }

        $tree->members()->detach($user->id);

        return back()->with('success', "Removed {$user->name}'s access to this tree.");
    }

    public function enableOrRotateShareLink(Request $request, FamilyTree $tree): RedirectResponse
    {
        $this->authorize('manageShareLinks', $tree);

        $plainToken = Str::random(48);
        $tree->update([
            'visibility' => FamilyTree::VISIBILITY_LINK_ONLY,
            'share_token_hash' => FamilyTree::hashShareToken($plainToken),
        ]);

        $shareUrl = route('shared.tree', ['token' => $plainToken]);

        return back()
            ->with('success', 'Guest share link generated. Copy it now — for security, the full link is only shown once.')
            ->with('generated_share_url', $shareUrl);
    }

    public function revokeShareLink(Request $request, FamilyTree $tree): RedirectResponse
    {
        $this->authorize('manageShareLinks', $tree);

        $tree->update([
            'visibility' => FamilyTree::VISIBILITY_PRIVATE,
            'share_token_hash' => null,
        ]);

        return back()->with('success', 'Guest share link revoked. The tree is now completely private.');
    }
}
