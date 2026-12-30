<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function show(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Account/Settings', [
            'ownedTreesCount' => $user->ownedTrees()->count(),
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
        ]);

        $user->update($validated);

        AdminAuditLog::recordSystem(
            action: 'account.profile_updated',
            summary: "{$user->name} updated their account profile ({$user->email})",
            actor: $user,
            targetType: 'user',
            targetId: $user->id,
        );

        return back()->with('success', 'Account details updated.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        AdminAuditLog::recordSystem(
            action: 'account.password_changed',
            summary: "{$request->user()->name} changed their account password",
            actor: $request->user(),
            targetType: 'user',
            targetId: $request->user()->id,
        );

        return back()->with('success', 'Password updated.');
    }

    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        // Prevent accidental loss of family trees owned by this user
        $ownedCount = $user->ownedTrees()->count();
        if ($ownedCount > 0) {
            return back()->withErrors([
                'delete_account' => "You still own {$ownedCount} family ".($ownedCount === 1 ? 'tree' : 'trees').'. Please export and delete your owned trees first before deleting your account so no family records are lost accidentally.',
            ]);
        }

        AdminAuditLog::recordSystem(
            action: 'account.deleted',
            summary: "{$user->name} ({$user->email}) deleted their own account",
            actor: $user,
            targetType: 'user',
            targetId: $user->id,
        );

        Auth::logout();
        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('welcome')->with('status', 'Your account has been removed.');
    }
}
