<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\FamilyTree;
use App\Models\SitePage;
use App\Models\User;
use App\Services\AdminApprovalNotifier;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function welcome(Request $request): Response|RedirectResponse
    {
        if ($request->user()) {
            return redirect()->route('dashboard');
        }

        $obeyaTree = FamilyTree::query()
            ->where('name', 'Obeya Royal Family Tree')
            ->first();

        $generationLinks = [
            [
                'gen' => 'Generation 0 · Root',
                'name' => 'Ugada',
                'note' => 'Founding Patriarch · Oklenyi, Okpoga District',
                'href' => '/login',
            ],
            [
                'gen' => 'Generation 1',
                'name' => 'Abah Ugada',
                'note' => 'Abah Ugada & Siblings',
                'href' => '/login',
            ],
            [
                'gen' => 'Generation 2',
                'name' => 'Obeya Abah',
                'note' => 'Obeya Abah & Siblings',
                'href' => '/login',
            ],
        ];

        if ($obeyaTree) {
            $ugadaId = $obeyaTree->people()->where('first_name', 'Ugada')->value('id');
            $abahId = $obeyaTree->people()->where('first_name', 'Abah')->where('last_name', 'Ugada')->value('id');
            $obeyaId = $obeyaTree->people()->where('first_name', 'Obeya')->where('last_name', 'Abah')->value('id');

            $generationLinks[0]['href'] = "/trees/{$obeyaTree->id}/tree?generation=0".($ugadaId ? "&person={$ugadaId}" : '');
            $generationLinks[1]['href'] = "/trees/{$obeyaTree->id}/tree?generation=1".($abahId ? "&person={$abahId}" : '');
            $generationLinks[2]['href'] = "/trees/{$obeyaTree->id}/tree?generation=2".($obeyaId ? "&person={$obeyaId}" : '');
        }

        return Inertia::render('Welcome', [
            'pageContent' => SitePage::getContentForSlug(SitePage::SLUG_HOME),
            'generationLinks' => $generationLinks,
        ]);
    }

    public function about(): Response
    {
        return Inertia::render('About', [
            'pageContent' => SitePage::getContentForSlug(SitePage::SLUG_ABOUT),
        ]);
    }

    public function showLogin(): Response
    {
        return Inertia::render('Auth/Login');
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            AdminAuditLog::recordSystem(
                action: 'auth.login_failed',
                summary: "Failed login attempt for {$credentials['email']}",
                actorEmail: $credentials['email'],
            );

            return back()
                ->withErrors(['email' => 'These credentials do not match our records.'])
                ->onlyInput('email');
        }

        if ($request->user()?->isSuspended()) {
            $suspendedUser = $request->user();
            AdminAuditLog::recordSystem(
                action: 'auth.login_blocked',
                summary: "Blocked login for suspended account {$suspendedUser->name} ({$suspendedUser->email})",
                actor: $suspendedUser,
                targetType: 'user',
                targetId: $suspendedUser->id,
            );

            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return back()
                ->withErrors(['email' => 'This account has been suspended. Please contact an administrator.'])
                ->onlyInput('email');
        }

        if (! $request->user()?->isApproved()) {
            $pendingUser = $request->user();
            AdminAuditLog::recordSystem(
                action: 'auth.login_pending_approval',
                summary: "Blocked login for pending-approval account {$pendingUser->name} ({$pendingUser->email})",
                actor: $pendingUser,
                targetType: 'user',
                targetId: $pendingUser->id,
            );

            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return back()
                ->withErrors(['email' => 'Your account is pending administrator approval. You will be notified once approved.'])
                ->onlyInput('email');
        }

        $request->session()->regenerate();

        AdminAuditLog::recordSystem(
            action: 'auth.login',
            summary: "{$request->user()->name} signed in",
            actor: $request->user(),
            targetType: 'user',
            targetId: $request->user()->id,
        );

        return redirect()->intended(route('dashboard'));
    }

    public function showRegister(): Response
    {
        return Inertia::render('Auth/Register');
    }

    public function register(Request $request, AdminApprovalNotifier $notifier): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        $normalizedPhone = ! empty($validated['phone'])
            ? $notifier->normalizePhone($validated['phone']) ?? trim($validated['phone'])
            : null;

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => trim($validated['email']),
            'phone' => $normalizedPhone,
            'password' => $validated['password'],
            'approved_at' => null,
        ]);

        AdminAuditLog::recordSystem(
            action: 'auth.registered',
            summary: "New account registered (pending admin approval): {$user->name} ({$user->email})",
            actor: $user,
            targetType: 'user',
            targetId: $user->id,
        );

        $notifier->notifyNewRegistration($user);

        return redirect()
            ->route('pending-approval')
            ->with('pending_name', $user->name)
            ->with('pending_email', $user->email);
    }

    public function showPendingApproval(Request $request): Response
    {
        $waRaw = preg_replace('/\D/', '', (string) config('services.admin_alerts.whatsapp', ''));

        return Inertia::render('Auth/PendingApproval', [
            'pendingName' => $request->session()->get('pending_name'),
            'pendingEmail' => $request->session()->get('pending_email'),
            'adminWhatsappNumber' => strlen($waRaw) >= 7 ? $waRaw : null,
        ]);
    }

    public function logout(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user) {
            AdminAuditLog::recordSystem(
                action: 'auth.logout',
                summary: "{$user->name} signed out",
                actor: $user,
                targetType: 'user',
                targetId: $user->id,
            );
        }

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('welcome');
    }

    public function showForgotPassword(): Response
    {
        return Inertia::render('Auth/ForgotPassword');
    }

    public function sendResetLink(Request $request): RedirectResponse
    {
        $request->validate(['email' => ['required', 'email']]);

        $status = Password::sendResetLink($request->only('email'));

        if ($status === Password::RESET_LINK_SENT) {
            return back()->with('status', __($status));
        }

        return back()->withErrors(['email' => __($status)]);
    }

    public function showResetPassword(Request $request, string $token): Response
    {
        return Inertia::render('Auth/ResetPassword', [
            'token' => $token,
            'email' => (string) $request->query('email', ''),
        ]);
    }

    public function resetPassword(Request $request): RedirectResponse
    {
        $request->validate([
            'token' => ['required'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                ])->setRememberToken(Str::random(60));
                $user->save();
                event(new PasswordReset($user));
                AdminAuditLog::recordSystem(
                    action: 'auth.password_reset',
                    summary: "{$user->name} reset their password via email link",
                    actor: $user,
                    targetType: 'user',
                    targetId: $user->id,
                );
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return redirect()->route('login')->with('status', __($status));
        }

        return back()->withErrors(['email' => [__($status)]]);
    }
}
