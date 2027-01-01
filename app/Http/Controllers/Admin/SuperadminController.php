<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\FamilyTree;
use App\Models\LifeEvent;
use App\Models\MediaItem;
use App\Models\Person;
use App\Models\SitePage;
use App\Models\Story;
use App\Models\User;
use App\Services\AdminApprovalNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SuperadminController extends Controller
{
    public function overview(): Response
    {
        $totalStorageBytes = (int) MediaItem::sum('file_size');

        $metrics = [
            'total_users' => User::count(),
            'superadmin_users' => User::where('is_superadmin', true)->count(),
            'suspended_users' => User::whereNotNull('suspended_at')->count(),
            'total_trees' => FamilyTree::count(),
            'link_enabled_trees' => FamilyTree::where('visibility', FamilyTree::VISIBILITY_LINK_ONLY)->count(),
            'total_people' => Person::count(),
            'total_events' => LifeEvent::count(),
            'total_stories' => Story::count(),
            'total_media' => MediaItem::count(),
            'storage_bytes' => $totalStorageBytes,
        ];

        $recentUsers = User::query()
            ->withCount('ownedTrees')
            ->latest()
            ->limit(6)
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'is_superadmin' => $u->isSuperadmin(),
                'suspended_at' => $u->suspended_at?->toIso8601String(),
                'owned_trees_count' => $u->owned_trees_count,
                'created_at' => $u->created_at?->toIso8601String(),
            ]);

        $recentTrees = FamilyTree::query()
            ->with('owner:id,name,email')
            ->withCount(['people', 'mediaItems'])
            ->latest('updated_at')
            ->limit(6)
            ->get()
            ->map(fn (FamilyTree $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'owner_name' => $t->owner?->name,
                'owner_email' => $t->owner?->email,
                'visibility' => $t->visibility,
                'people_count' => $t->people_count,
                'media_count' => $t->media_items_count,
                'updated_at' => $t->updated_at?->toIso8601String(),
            ]);

        $recentLogs = AdminAuditLog::query()
            ->with('admin:id,name,email')
            ->latest('created_at')
            ->limit(8)
            ->get()
            ->map(fn (AdminAuditLog $log) => [
                'id' => $log->id,
                'admin_name' => $log->admin?->name ?? 'System',
                'action' => $log->action,
                'summary' => $log->summary,
                'ip_address' => $log->ip_address,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Admin/Overview', [
            'metrics' => $metrics,
            'recentUsers' => $recentUsers,
            'recentTrees' => $recentTrees,
            'recentLogs' => $recentLogs,
        ]);
    }

    public function users(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $filter = (string) $request->query('filter', 'all');

        $query = ($filter === 'deleted' ? User::onlyTrashed() : User::query())
            ->withCount(['ownedTrees', 'trees'])
            ->when($search !== '', function ($q) use ($search) {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like);
                });
            })
            ->when($filter === 'superadmins', fn ($q) => $q->where('is_superadmin', true))
            ->when($filter === 'suspended', fn ($q) => $q->whereNotNull('suspended_at'))
            ->when($filter === 'pending', fn ($q) => $q->whereNull('approved_at')->where('is_superadmin', false))
            ->latest($filter === 'deleted' ? 'deleted_at' : 'created_at');

        $users = $query->paginate(20)->withQueryString()->through(fn (User $u) => [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'phone' => $u->phone,
            'is_superadmin' => $u->isSuperadmin(),
            'is_approved' => $u->isApproved(),
            'approved_at' => $u->approved_at?->toIso8601String(),
            'suspended_at' => $u->suspended_at?->toIso8601String(),
            'deleted_at' => $u->deleted_at?->toIso8601String(),
            'owned_trees_count' => $u->owned_trees_count,
            'trees_count' => $u->trees_count,
            'created_at' => $u->created_at?->toIso8601String(),
        ]);

        return Inertia::render('Admin/Users', [
            'users' => $users,
            'pendingCount' => User::query()->whereNull('approved_at')->where('is_superadmin', false)->count(),
            'deletedCount' => User::onlyTrashed()->count(),
            'filters' => [
                'q' => $search,
                'filter' => $filter,
            ],
        ]);
    }

    public function storeUser(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
            'is_superadmin' => ['nullable', 'boolean'],
        ]);

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => trim($validated['email']),
            'phone' => ! empty($validated['phone']) ? trim($validated['phone']) : null,
            'password' => Hash::make($validated['password']),
            'is_superadmin' => (bool) ($validated['is_superadmin'] ?? false),
            'approved_at' => now(),
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        AdminAuditLog::record(
            $request->user(),
            'user.created',
            "Created user {$user->name} ({$user->email})".($user->isSuperadmin() ? ' [Superadmin]' : ''),
            'user',
            $user->id,
            $request->ip()
        );

        return back()->with('success', "Created user account for {$user->name}.");
    }

    public function updateUser(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:32'],
        ]);

        $oldEmail = $user->email;
        $user->update([
            'name' => trim($validated['name']),
            'email' => trim($validated['email']),
            'phone' => ! empty($validated['phone']) ? trim($validated['phone']) : null,
        ]);

        AdminAuditLog::record(
            $request->user(),
            'user.updated',
            "Updated user #{$user->id} ({$user->name} / {$oldEmail} → {$user->email})",
            'user',
            $user->id,
            $request->ip()
        );

        return back()->with('success', "Updated user details for {$user->name}.");
    }

    public function resetUserPassword(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        $user->forceFill([
            'password' => Hash::make($validated['password']),
            'remember_token' => Str::random(60),
        ])->save();

        // Terminate active sessions for the target user (unless resetting self)
        if ((int) $request->user()->id !== (int) $user->id) {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        AdminAuditLog::record(
            $request->user(),
            'user.password_reset',
            "Reset password for {$user->name} ({$user->email})",
            'user',
            $user->id,
            $request->ip()
        );

        return back()->with('success', "Password reset for {$user->name}. Active sessions have been cleared.");
    }

    public function toggleSuperadmin(Request $request, User $user): RedirectResponse
    {
        $admin = $request->user();

        if ((int) $admin->id === (int) $user->id) {
            return back()->withErrors(['user' => 'You cannot change your own superadmin status.']);
        }

        $nextState = ! $user->isSuperadmin();
        $user->update(['is_superadmin' => $nextState]);

        AdminAuditLog::record(
            $admin,
            $nextState ? 'user.promoted_superadmin' : 'user.revoked_superadmin',
            ($nextState ? 'Promoted' : 'Revoked superadmin from')." {$user->name} ({$user->email})",
            'user',
            $user->id,
            $request->ip()
        );

        return back()->with('success', $nextState
            ? "{$user->name} is now a Superadmin."
            : "Removed Superadmin privileges from {$user->name}.");
    }

    public function toggleSuspend(Request $request, User $user): RedirectResponse
    {
        $admin = $request->user();

        if ((int) $admin->id === (int) $user->id) {
            return back()->withErrors(['user' => 'You cannot suspend your own account.']);
        }

        $suspending = ! $user->isSuspended();
        $user->update(['suspended_at' => $suspending ? now() : null]);

        if ($suspending) {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        AdminAuditLog::record(
            $admin,
            $suspending ? 'user.suspended' : 'user.unsuspended',
            ($suspending ? 'Suspended' : 'Restored')." account {$user->name} ({$user->email})",
            'user',
            $user->id,
            $request->ip()
        );

        return back()->with('success', $suspending
            ? "Suspended {$user->name} and terminated active sessions."
            : "Restored {$user->name}'s account.");
    }

    public function approveUser(Request $request, User $user, AdminApprovalNotifier $notifier): RedirectResponse
    {
        if ($user->isApproved()) {
            return back()->with('success', "{$user->name} is already approved.");
        }

        $user->forceFill([
            'approved_at' => now(),
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();

        AdminAuditLog::record(
            $request->user(),
            'user.approved',
            "Approved new member {$user->name} ({$user->email})",
            'user',
            $user->id,
            $request->ip()
        );

        $notifier->notifyMemberApproved($user);

        return back()->with('success', "Approved {$user->name}'s account and sent approval notification.");
    }

    public function destroyUser(Request $request, User $user): RedirectResponse
    {
        $admin = $request->user();

        if ((int) $admin->id === (int) $user->id) {
            return back()->withErrors(['user' => 'You cannot delete your own account from the admin panel.']);
        }

        // Terminate active sessions and rotate remember token before soft-deleting
        DB::table('sessions')->where('user_id', $user->id)->delete();
        $user->forceFill(['remember_token' => Str::random(60)])->save();

        $summary = "Soft-deleted user {$user->name} ({$user->email})";
        $targetId = $user->id;
        $user->delete();

        AdminAuditLog::record($admin, 'user.soft_deleted', $summary, 'user', $targetId, $request->ip());

        return back()->with('success', "{$summary}. You can restore this account from the Deleted filter.");
    }

    public function restoreUser(Request $request, User $user): RedirectResponse
    {
        $admin = $request->user();

        if (! $user->trashed()) {
            return back()->with('success', "{$user->name} is already active.");
        }

        $user->restore();

        AdminAuditLog::record(
            $admin,
            'user.restored',
            "Restored soft-deleted user {$user->name} ({$user->email})",
            'user',
            $user->id,
            $request->ip()
        );

        return back()->with('success', "Restored {$user->name}'s account.");
    }

    public function forceDestroyUser(Request $request, User $user): RedirectResponse
    {
        $admin = $request->user();

        if ((int) $admin->id === (int) $user->id) {
            return back()->withErrors(['user' => 'You cannot permanently delete your own account.']);
        }

        $ownedCount = $user->ownedTrees()->count();
        if ($ownedCount > 0) {
            return back()->withErrors([
                'user' => "{$user->name} still owns {$ownedCount} family ".($ownedCount === 1 ? 'tree' : 'trees').'. Transfer ownership or delete those trees first before permanent deletion.',
            ]);
        }

        $summary = "Permanently deleted user {$user->name} ({$user->email})";
        $targetId = $user->id;
        DB::table('sessions')->where('user_id', $user->id)->delete();
        $user->forceDelete();

        AdminAuditLog::record($admin, 'user.force_deleted', $summary, 'user', $targetId, $request->ip());

        return back()->with('success', $summary.'.');
    }

    public function trees(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $visibility = (string) $request->query('visibility', 'all');

        $trees = FamilyTree::query()
            ->with('owner:id,name,email')
            ->withCount(['people', 'mediaItems', 'members'])
            ->when($search !== '', function ($q) use ($search) {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('name', 'like', $like)
                        ->orWhere('slug', 'like', $like)
                        ->orWhereHas('owner', fn ($oq) => $oq->where('email', 'like', $like)->orWhere('name', 'like', $like));
                });
            })
            ->when(in_array($visibility, [FamilyTree::VISIBILITY_PRIVATE, FamilyTree::VISIBILITY_LINK_ONLY], true), fn ($q) => $q->where('visibility', $visibility))
            ->latest('updated_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (FamilyTree $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'slug' => $t->slug,
                'owner_id' => $t->owner_id,
                'owner_name' => $t->owner?->name,
                'owner_email' => $t->owner?->email,
                'visibility' => $t->visibility,
                'has_share_link' => $t->visibility === FamilyTree::VISIBILITY_LINK_ONLY && $t->share_token_hash !== null,
                'people_count' => $t->people_count,
                'media_count' => $t->media_items_count,
                'members_count' => $t->members_count,
                'updated_at' => $t->updated_at?->toIso8601String(),
            ]);

        return Inertia::render('Admin/Trees', [
            'trees' => $trees,
            'filters' => [
                'q' => $search,
                'visibility' => $visibility,
            ],
        ]);
    }

    public function transferTreeOwnership(Request $request, FamilyTree $tree): RedirectResponse
    {
        $validated = $request->validate([
            'new_owner_email' => ['required', 'string', 'lowercase', 'email'],
        ]);

        $newOwner = User::where('email', $validated['new_owner_email'])->first();
        if (! $newOwner) {
            return back()->withErrors(['new_owner_email' => 'No registered user found with that email address.']);
        }

        if ((int) $newOwner->id === (int) $tree->owner_id) {
            return back()->withErrors(['new_owner_email' => 'This user is already the owner of this tree.']);
        }

        $previousOwnerId = $tree->owner_id;

        DB::transaction(function () use ($tree, $newOwner, $previousOwnerId, $request) {
            $tree->update(['owner_id' => $newOwner->id]);

            // Demote previous owner to editor so they retain access unless removed
            $tree->members()->syncWithoutDetaching([
                $previousOwnerId => ['role' => FamilyTree::ROLE_EDITOR, 'invited_by' => $request->user()->id],
            ]);
            $tree->members()->updateExistingPivot($previousOwnerId, ['role' => FamilyTree::ROLE_EDITOR]);

            // Promote new owner on pivot
            $tree->members()->syncWithoutDetaching([
                $newOwner->id => ['role' => FamilyTree::ROLE_OWNER, 'invited_by' => $request->user()->id],
            ]);
            $tree->members()->updateExistingPivot($newOwner->id, ['role' => FamilyTree::ROLE_OWNER]);
        });

        AdminAuditLog::record(
            $request->user(),
            'tree.transferred_ownership',
            "Transferred ownership of \"{$tree->name}\" (#{$tree->id}) to {$newOwner->email}",
            'family_tree',
            $tree->id,
            $request->ip()
        );

        return back()->with('success', "Transferred \"{$tree->name}\" to {$newOwner->name}.");
    }

    public function revokeTreeShareLink(Request $request, FamilyTree $tree): RedirectResponse
    {
        $tree->update([
            'visibility' => FamilyTree::VISIBILITY_PRIVATE,
            'share_token_hash' => null,
        ]);

        AdminAuditLog::record(
            $request->user(),
            'tree.revoked_share_link',
            "Revoked guest share link for \"{$tree->name}\" (#{$tree->id})",
            'family_tree',
            $tree->id,
            $request->ip()
        );

        return back()->with('success', "Revoked guest share link for \"{$tree->name}\".");
    }

    public function destroyTree(Request $request, FamilyTree $tree): RedirectResponse
    {
        $validated = $request->validate([
            'confirm_name' => ['required', 'string'],
        ]);

        if (trim($validated['confirm_name']) !== $tree->name) {
            return back()->withErrors(['confirm_name' => 'Tree name confirmation did not match.']);
        }

        $treeId = $tree->id;
        $treeName = $tree->name;

        DB::transaction(function () use ($tree) {
            $tree->update(['root_person_id' => null]);
            $tree->delete();
        });

        Storage::disk('local')->deleteDirectory("lineage/trees/{$treeId}");

        AdminAuditLog::record(
            $request->user(),
            'tree.deleted',
            "Force-deleted family tree \"{$treeName}\" (#{$treeId})",
            'family_tree',
            $treeId,
            $request->ip()
        );

        return back()->with('success', "Deleted family tree \"{$treeName}\".");
    }

    public function pages(): Response
    {
        $homeRecord = SitePage::where('slug', SitePage::SLUG_HOME)->with('editor:id,name')->first();
        $aboutRecord = SitePage::where('slug', SitePage::SLUG_ABOUT)->with('editor:id,name')->first();

        return Inertia::render('Admin/Pages', [
            'homeContent' => SitePage::getContentForSlug(SitePage::SLUG_HOME),
            'aboutContent' => SitePage::getContentForSlug(SitePage::SLUG_ABOUT),
            'homeMeta' => [
                'updated_at' => $homeRecord?->updated_at?->toIso8601String(),
                'updated_by' => $homeRecord?->editor?->name,
            ],
            'aboutMeta' => [
                'updated_at' => $aboutRecord?->updated_at?->toIso8601String(),
                'updated_by' => $aboutRecord?->editor?->name,
            ],
        ]);
    }

    public function updatePage(Request $request, string $slug): RedirectResponse
    {
        abort_unless(in_array($slug, [SitePage::SLUG_HOME, SitePage::SLUG_ABOUT], true), 404);

        if ($slug === SitePage::SLUG_HOME) {
            $validated = $request->validate([
                'hero_badge' => ['required', 'string', 'max:160'],
                'hero_title' => ['required', 'string', 'max:240'],
                'hero_subheading' => ['required', 'string', 'max:240'],
                'hero_subtitle' => ['required', 'string', 'max:2000'],
                'location_subtitle' => ['required', 'string', 'max:200'],
                'pill_1' => ['required', 'string', 'max:100'],
                'pill_2' => ['required', 'string', 'max:100'],
                'pill_3' => ['required', 'string', 'max:100'],
                'primary_cta' => ['required', 'string', 'max:80'],
                'secondary_cta' => ['required', 'string', 'max:80'],
                'feature_1_title' => ['required', 'string', 'max:120'],
                'feature_1_body' => ['required', 'string', 'max:600'],
                'feature_2_title' => ['required', 'string', 'max:120'],
                'feature_2_body' => ['required', 'string', 'max:600'],
                'feature_3_title' => ['required', 'string', 'max:120'],
                'feature_3_body' => ['required', 'string', 'max:600'],
                'footer_text' => ['required', 'string', 'max:400'],
            ]);
            $title = 'Homepage';
        } else {
            $validated = $request->validate([
                'badge' => ['required', 'string', 'max:120'],
                'headline' => ['required', 'string', 'max:200'],
                'intro' => ['required', 'string', 'max:1500'],
                'section_1_title' => ['required', 'string', 'max:160'],
                'section_1_body' => ['required', 'string', 'max:4000'],
                'section_2_title' => ['required', 'string', 'max:160'],
                'section_2_body' => ['required', 'string', 'max:4000'],
                'section_3_title' => ['required', 'string', 'max:160'],
                'section_3_body' => ['required', 'string', 'max:4000'],
                'contact_note' => ['required', 'string', 'max:1000'],
            ]);
            $title = 'About Page';
        }

        $page = SitePage::updateOrCreate(
            ['slug' => $slug],
            [
                'title' => $title,
                'content' => $validated,
                'updated_by' => $request->user()->id,
            ]
        );

        AdminAuditLog::record(
            $request->user(),
            'page.updated',
            "Updated {$title} content",
            'site_page',
            $page->id,
            $request->ip()
        );

        return back()->with('success', "{$title} content saved and published.");
    }

    public function auditLogs(Request $request): Response
    {
        $query = $this->buildAuditLogQuery($request);

        $logs = $query
            ->paginate(30)
            ->withQueryString()
            ->through(fn (AdminAuditLog $log) => [
                'id' => $log->id,
                'category' => $log->category ?: AdminAuditLog::inferCategory($log->action),
                'admin_name' => $log->admin?->name ?? ($log->actor_email ? 'Guest / Unauthenticated' : 'System'),
                'admin_email' => $log->admin?->email ?? $log->actor_email,
                'action' => $log->action,
                'target_type' => $log->target_type,
                'target_id' => $log->target_id,
                'summary' => $log->summary,
                'ip_address' => $log->ip_address,
                'user_agent' => $log->user_agent,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        $categoryCounts = AdminAuditLog::query()
            ->selectRaw('category, COUNT(*) as total')
            ->groupBy('category')
            ->pluck('total', 'category')
            ->toArray();

        return Inertia::render('Admin/AuditLogs', [
            'logs' => $logs,
            'categoryCounts' => $categoryCounts,
            'totalAllCount' => AdminAuditLog::count(),
            'filters' => [
                'q' => trim((string) $request->query('q', '')),
                'category' => (string) $request->query('category', 'all'),
                'date_from' => (string) $request->query('date_from', ''),
                'date_to' => (string) $request->query('date_to', ''),
            ],
        ]);
    }

    public function exportAuditLogs(Request $request): StreamedResponse
    {
        $query = $this->buildAuditLogQuery($request);
        $filename = 'obeyaroots-audit-trail-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }

            fputcsv($out, [
                'Timestamp',
                'Category',
                'Actor Name',
                'Actor Email',
                'Action',
                'Target Type',
                'Target ID',
                'Summary',
                'IP Address',
                'User Agent',
            ]);

            $query->chunk(500, function ($rows) use ($out) {
                foreach ($rows as $log) {
                    fputcsv($out, [
                        $log->created_at?->toIso8601String() ?? '',
                        $log->category ?: AdminAuditLog::inferCategory($log->action),
                        $log->admin?->name ?? ($log->actor_email ? 'Guest / Unauthenticated' : 'System'),
                        $log->admin?->email ?? $log->actor_email ?? '',
                        $log->action,
                        $log->target_type ?? '',
                        $log->target_id ?? '',
                        $log->summary,
                        $log->ip_address ?? '',
                        $log->user_agent ?? '',
                    ]);
                }
            });

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function buildAuditLogQuery(Request $request)
    {
        $search = trim((string) $request->query('q', ''));
        $category = (string) $request->query('category', 'all');
        $dateFrom = trim((string) $request->query('date_from', ''));
        $dateTo = trim((string) $request->query('date_to', ''));

        $allowedCategories = [
            AdminAuditLog::CATEGORY_ADMIN,
            AdminAuditLog::CATEGORY_AUTH,
            AdminAuditLog::CATEGORY_ACCOUNT,
            AdminAuditLog::CATEGORY_TREE,
            AdminAuditLog::CATEGORY_GENEALOGY,
            AdminAuditLog::CATEGORY_CONTENT,
        ];

        return AdminAuditLog::query()
            ->with('admin:id,name,email')
            ->when($search !== '', function ($q) use ($search) {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('summary', 'like', $like)
                        ->orWhere('action', 'like', $like)
                        ->orWhere('actor_email', 'like', $like)
                        ->orWhere('ip_address', 'like', $like)
                        ->orWhereHas('admin', fn ($aq) => $aq->where('name', 'like', $like)->orWhere('email', 'like', $like));
                });
            })
            ->when(in_array($category, $allowedCategories, true), fn ($q) => $q->where('category', $category))
            ->when($dateFrom !== '', fn ($q) => $q->where('created_at', '>=', $dateFrom.' 00:00:00'))
            ->when($dateTo !== '', fn ($q) => $q->where('created_at', '<=', $dateTo.' 23:59:59'))
            ->latest('created_at')
            ->latest('id');
    }
}
