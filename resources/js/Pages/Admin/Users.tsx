import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Search,
    Shield,
    ShieldOff,
    Ban,
    CheckCircle2,
    Trash2,
    Pencil,
    KeyRound,
    Eye,
    EyeOff,
    Sparkles,
    UserPlus,
    RotateCcw,
    UserCheck,
    Clock,
    MessageCircle,
    Loader2,
} from 'lucide-react';
import { AdminLayout } from '@/layouts/AdminLayout';
import { Modal } from '@/components/ui/Modal';
import type { SharedPageProps } from '@/types/lineage';

interface AdminUserRow {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    is_superadmin: boolean;
    is_approved: boolean;
    approved_at: string | null;
    suspended_at: string | null;
    deleted_at: string | null;
    owned_trees_count: number;
    trees_count: number;
    created_at: string | null;
}

interface Paginated<T> {
    data: T[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    total: number;
}

interface UsersProps extends SharedPageProps {
    users: Paginated<AdminUserRow>;
    pendingCount: number;
    deletedCount: number;
    filters: { q: string; filter: string };
}

function generateTempPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    let out = '';
    for (let i = 0; i < 12; i++) {
        out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
}

export default function Users({ users, pendingCount, deletedCount, filters }: UsersProps) {
    const { auth, errors } = usePage<SharedPageProps>().props;
    const currentAdminId = auth.user?.id;
    const [search, setSearch] = useState(filters.q);
    const [filter, setFilter] = useState(filters.filter);

    const [createOpen, setCreateOpen] = useState(false);
    const [showCreatePw, setShowCreatePw] = useState(false);
    const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
    const [resettingUser, setResettingUser] = useState<AdminUserRow | null>(null);
    const [showResetPw, setShowResetPw] = useState(false);

    const createForm = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        password_confirmation: '',
        is_superadmin: false,
    });
    const editForm = useForm({ name: '', email: '', phone: '' });
    const resetForm = useForm({ password: '', password_confirmation: '' });

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/users', { q: search, filter }, { preserveState: true, replace: true });
    };

    const switchFilter = (nextFilter: string) => {
        setFilter(nextFilter);
        router.get('/admin/users', { q: search, filter: nextFilter }, { preserveState: true, replace: true });
    };

    const openCreate = () => {
        setShowCreatePw(false);
        createForm.reset();
        createForm.clearErrors();
        setCreateOpen(true);
    };

    const submitCreate = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/admin/users', {
            preserveScroll: true,
            onSuccess: () => {
                setCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const openEdit = (u: AdminUserRow) => {
        setEditingUser(u);
        editForm.setData({ name: u.name, email: u.email, phone: u.phone || '' });
        editForm.clearErrors();
    };

    const submitEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;
        editForm.patch(`/admin/users/${editingUser.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingUser(null),
        });
    };

    const openResetPassword = (u: AdminUserRow) => {
        setResettingUser(u);
        setShowResetPw(false);
        resetForm.setData({ password: '', password_confirmation: '' });
        resetForm.clearErrors();
    };

    const submitResetPassword = (e: React.FormEvent) => {
        e.preventDefault();
        if (!resettingUser) return;
        resetForm.put(`/admin/users/${resettingUser.id}/reset-password`, {
            preserveScroll: true,
            onSuccess: () => {
                setResettingUser(null);
                resetForm.reset();
            },
        });
    };

    const handleToggleSuperadmin = (u: AdminUserRow) => {
        const msg = u.is_superadmin
            ? `Revoke Superadmin privileges from ${u.name}?`
            : `Grant Superadmin privileges to ${u.name}?`;
        if (!window.confirm(msg)) return;
        router.patch(`/admin/users/${u.id}/toggle-superadmin`, {}, { preserveScroll: true });
    };

    const handleToggleSuspend = (u: AdminUserRow) => {
        const msg = u.suspended_at
            ? `Restore ${u.name}'s account?`
            : `Suspend ${u.name} and immediately terminate their sessions?`;
        if (!window.confirm(msg)) return;
        router.patch(`/admin/users/${u.id}/toggle-suspend`, {}, { preserveScroll: true });
    };

    const handleDelete = (u: AdminUserRow) => {
        if (!window.confirm(`Soft-delete ${u.name} (${u.email})? They will be signed out and moved to Deleted, where you can restore them later.`)) return;
        router.delete(`/admin/users/${u.id}`, { preserveScroll: true });
    };

    const handleRestore = (u: AdminUserRow) => {
        if (!window.confirm(`Restore soft-deleted user ${u.name} (${u.email})?`)) return;
        router.patch(`/admin/users/${u.id}/restore`, {}, { preserveScroll: true });
    };

    const handleForceDelete = (u: AdminUserRow) => {
        if (!window.confirm(`PERMANENTLY delete ${u.name} (${u.email})? This cannot be undone.`)) return;
        router.delete(`/admin/users/${u.id}/force`, { preserveScroll: true });
    };

    const handleApprove = (u: AdminUserRow) => {
        if (!window.confirm(`Approve ${u.name} (${u.email}) to access Obeya Family Roots?`)) return;
        router.patch(`/admin/users/${u.id}/approve`, {}, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Superadmin — Users" />
            <AdminLayout activeTab="users">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-semibold">User Accounts ({users.total})</h1>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Create accounts, edit member details, reset passwords, manage superadmin privileges, and soft-delete or restore accounts.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreate}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-forest px-4 text-sm font-medium text-white shadow-sm hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                    >
                        <UserPlus className="h-4 w-4" /> Create user
                    </button>
                </div>

                {pendingCount > 0 && filter !== 'pending' && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                        <span className="inline-flex items-center gap-2 font-medium">
                            <Clock className="h-4 w-4" />
                            {pendingCount} new family {pendingCount === 1 ? 'member is' : 'members are'} awaiting admin approval.
                        </span>
                        <button
                            type="button"
                            onClick={() => switchFilter('pending')}
                            className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-gold dark:text-charcoal"
                        >
                            Review pending ({pendingCount})
                        </button>
                    </div>
                )}

                {errors.user && (
                    <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                        {errors.user}
                    </div>
                )}

                <form onSubmit={applyFilter} className="mt-5 flex flex-wrap gap-3 rounded-xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface">
                    <div className="relative flex-1 min-w-[220px]">
                        <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-ink-muted" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name or email…"
                            className="min-h-[42px] w-full rounded-lg border border-warm-border bg-parchment pr-3 pl-9 text-sm dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                    <select
                        value={filter}
                        onChange={(e) => switchFilter(e.target.value)}
                        className="min-h-[42px] rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                    >
                        <option value="all">All active accounts</option>
                        <option value="pending">Pending approval ({pendingCount})</option>
                        <option value="superadmins">Superadmins only</option>
                        <option value="suspended">Suspended only</option>
                        <option value="deleted">Deleted ({deletedCount})</option>
                    </select>
                    <button
                        type="submit"
                        className="min-h-[42px] rounded-lg bg-forest px-4 text-sm font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                    >
                        Filter
                    </button>
                </form>

                <div className="mt-5 overflow-x-auto rounded-2xl border border-warm-border bg-card dark:border-surface-border dark:bg-surface">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-warm-border bg-parchment/70 text-xs text-ink-muted uppercase dark:border-surface-border dark:bg-charcoal/70">
                            <tr>
                                <th className="px-4 py-3">User</th>
                                <th className="px-4 py-3">Role & Status</th>
                                <th className="px-4 py-3">Trees</th>
                                <th className="px-4 py-3">Joined</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-warm-border/70 dark:divide-surface-border">
                            {users.data.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-muted dark:text-stone-400">
                                        {filter === 'deleted'
                                            ? 'No soft-deleted users found.'
                                            : 'No matching user accounts found.'}
                                    </td>
                                </tr>
                            )}
                            {users.data.map((u) => {
                                const isSelf = u.id === currentAdminId;
                                const isDeleted = Boolean(u.deleted_at);
                                return (
                                    <tr key={u.id} className={isDeleted ? 'opacity-80' : ''}>
                                        <td className="px-4 py-3">
                                            <p className="font-medium">
                                                {u.name} {isSelf && <span className="text-xs text-ink-muted">(You)</span>}
                                            </p>
                                            <p className="text-xs text-ink-muted dark:text-stone-400">{u.email}</p>
                                            {u.phone && (
                                                <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted">
                                                    <span>{u.phone}</span>
                                                    <a
                                                        href={`https://wa.me/${u.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                                                            `Hello ${u.name}, this is the Obeya Family Roots administrator regarding your account.`
                                                        )}`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center gap-0.5 font-medium text-[#1b8a44] hover:underline dark:text-emerald-400"
                                                    >
                                                        <MessageCircle className="h-3 w-3" /> WhatsApp
                                                    </a>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1.5 text-xs">
                                                {u.is_superadmin ? (
                                                    <span className="rounded-full bg-gold/20 px-2.5 py-0.5 font-medium text-gold">Superadmin</span>
                                                ) : (
                                                    <span className="rounded-full bg-parchment px-2.5 py-0.5 text-ink-muted dark:bg-charcoal">Member</span>
                                                )}
                                                {isDeleted ? (
                                                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-medium text-red-700 dark:bg-red-950 dark:text-red-300">
                                                        Deleted {new Date(u.deleted_at!).toLocaleDateString()}
                                                    </span>
                                                ) : !u.is_approved ? (
                                                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                                        Pending Approval
                                                    </span>
                                                ) : u.suspended_at ? (
                                                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">Suspended</span>
                                                ) : (
                                                    <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-forest dark:bg-forest/30 dark:text-emerald-300">Active</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-ink-muted">
                                            {u.owned_trees_count} owned · {u.trees_count} total
                                        </td>
                                        <td className="px-4 py-3 text-xs text-ink-muted">
                                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                                                {isDeleted ? (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRestore(u)}
                                                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-forest/40 px-2.5 text-xs font-medium text-forest hover:bg-forest/10 dark:border-gold/40 dark:text-gold dark:hover:bg-gold/10"
                                                        >
                                                            <RotateCcw className="h-3.5 w-3.5" /> Restore
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleForceDelete(u)}
                                                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-red-300 px-2.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" /> Delete permanently
                                                        </button>
                                                    </>
                                                ) : (
                                                    <>
                                                        {!u.is_approved && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleApprove(u)}
                                                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-forest px-3 text-xs font-semibold text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                                                            >
                                                                <UserCheck className="h-3.5 w-3.5" /> Approve
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(u)}
                                                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-warm-border px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" /> Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openResetPassword(u)}
                                                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-forest/40 px-2.5 text-xs font-medium text-forest hover:bg-forest/10 dark:border-gold/40 dark:text-gold dark:hover:bg-gold/10"
                                                        >
                                                            <KeyRound className="h-3.5 w-3.5" /> Reset PW
                                                        </button>
                                                        {!isSelf && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggleSuperadmin(u)}
                                                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-warm-border px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                                                >
                                                                    {u.is_superadmin ? <ShieldOff className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
                                                                    {u.is_superadmin ? 'Demote' : 'Promote'}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggleSuspend(u)}
                                                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-300 px-2.5 text-xs font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                                                                >
                                                                    {u.suspended_at ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                                                                    {u.suspended_at ? 'Unsuspend' : 'Suspend'}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDelete(u)}
                                                                    title="Soft delete user"
                                                                    aria-label={`Soft delete ${u.name}`}
                                                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-red-300 px-2.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                                                                >
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                </button>
                                                            </>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {users.links.length > 3 && (
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                        {users.links.map((link, i) => (
                            <Link
                                key={i}
                                href={link.url || '#'}
                                preserveScroll
                                className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs ${
                                    link.active
                                        ? 'border-forest bg-forest text-white dark:border-gold dark:bg-gold dark:text-charcoal'
                                        : 'border-warm-border bg-card text-ink-muted dark:border-surface-border dark:bg-surface'
                                } ${!link.url ? 'pointer-events-none opacity-40' : ''}`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}

                {/* Create User Modal */}
                <Modal
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    title="Create new user"
                    description="Create a family member or superadmin account directly."
                >
                    <form onSubmit={submitCreate} className="space-y-4">
                        <div>
                            <label htmlFor="admin-create-name" className="block text-sm font-medium">Full name</label>
                            <input
                                id="admin-create-name"
                                type="text"
                                required
                                value={createForm.data.name}
                                onChange={(e) => createForm.setData('name', e.target.value)}
                                placeholder="e.g. Ochanya Obeya"
                                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                            {createForm.errors.name && <p className="mt-1 text-xs text-red-600">{createForm.errors.name}</p>}
                        </div>
                        <div>
                            <label htmlFor="admin-create-email" className="block text-sm font-medium">Email address</label>
                            <input
                                id="admin-create-email"
                                type="email"
                                required
                                value={createForm.data.email}
                                onChange={(e) => createForm.setData('email', e.target.value)}
                                placeholder="member@example.com"
                                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                            {createForm.errors.email && <p className="mt-1 text-xs text-red-600">{createForm.errors.email}</p>}
                        </div>
                        <div>
                            <label htmlFor="admin-create-phone" className="block text-sm font-medium">Phone / WhatsApp <span className="text-xs font-normal text-ink-muted">(optional)</span></label>
                            <input
                                id="admin-create-phone"
                                type="tel"
                                value={createForm.data.phone}
                                onChange={(e) => createForm.setData('phone', e.target.value)}
                                placeholder="+234 803 000 0000"
                                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                            {createForm.errors.phone && <p className="mt-1 text-xs text-red-600">{createForm.errors.phone}</p>}
                        </div>
                        <div>
                            <div className="flex items-center justify-between">
                                <label htmlFor="admin-create-pw" className="block text-sm font-medium">Password</label>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const pw = generateTempPassword();
                                        createForm.setData((prev) => ({ ...prev, password: pw, password_confirmation: pw }));
                                        setShowCreatePw(true);
                                    }}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline dark:text-gold"
                                >
                                    <Sparkles className="h-3.5 w-3.5" /> Generate strong password
                                </button>
                            </div>
                            <div className="relative mt-1">
                                <input
                                    id="admin-create-pw"
                                    type={showCreatePw ? 'text' : 'password'}
                                    required
                                    value={createForm.data.password}
                                    onChange={(e) => createForm.setData('password', e.target.value)}
                                    className="min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment py-2 pr-12 pl-3.5 dark:border-surface-border dark:bg-charcoal"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCreatePw((v) => !v)}
                                    aria-label={showCreatePw ? 'Hide password' : 'Show password'}
                                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink dark:text-stone-400"
                                >
                                    {showCreatePw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                            {createForm.errors.password && <p className="mt-1 text-xs text-red-600">{createForm.errors.password}</p>}
                        </div>
                        <div>
                            <label htmlFor="admin-create-pw-confirm" className="block text-sm font-medium">Confirm password</label>
                            <input
                                id="admin-create-pw-confirm"
                                type={showCreatePw ? 'text' : 'password'}
                                required
                                value={createForm.data.password_confirmation}
                                onChange={(e) => createForm.setData('password_confirmation', e.target.value)}
                                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                        <label className="flex items-center gap-2.5 text-sm">
                            <input
                                type="checkbox"
                                checked={createForm.data.is_superadmin}
                                onChange={(e) => createForm.setData('is_superadmin', e.target.checked)}
                                className="h-4 w-4 rounded border-warm-border accent-forest dark:accent-gold"
                            />
                            <span>Grant Superadmin privileges</span>
                        </label>
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setCreateOpen(false)} className="min-h-[42px] rounded-lg border border-warm-border px-4 text-sm">
                                Cancel
                            </button>
                            <button type="submit" disabled={createForm.processing} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-forest px-5 text-sm font-medium text-white disabled:opacity-60 dark:bg-gold dark:text-charcoal">
                                {createForm.processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                                {createForm.processing ? 'Creating…' : 'Create user'}
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Edit User Modal */}
                <Modal
                    open={Boolean(editingUser)}
                    onClose={() => setEditingUser(null)}
                    title={`Edit user: ${editingUser?.name}`}
                    description="Update the member’s full name or login email address."
                >
                    <form onSubmit={submitEdit} className="space-y-4">
                        <div>
                            <label htmlFor="admin-edit-name" className="block text-sm font-medium">Full name</label>
                            <input
                                id="admin-edit-name"
                                type="text"
                                required
                                value={editForm.data.name}
                                onChange={(e) => editForm.setData('name', e.target.value)}
                                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                            {editForm.errors.name && <p className="mt-1 text-xs text-red-600">{editForm.errors.name}</p>}
                        </div>
                        <div>
                            <label htmlFor="admin-edit-email" className="block text-sm font-medium">Email address</label>
                            <input
                                id="admin-edit-email"
                                type="email"
                                required
                                value={editForm.data.email}
                                onChange={(e) => editForm.setData('email', e.target.value)}
                                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                            {editForm.errors.email && <p className="mt-1 text-xs text-red-600">{editForm.errors.email}</p>}
                        </div>
                        <div>
                            <label htmlFor="admin-edit-phone" className="block text-sm font-medium">Phone / WhatsApp <span className="text-xs font-normal text-ink-muted">(optional)</span></label>
                            <input
                                id="admin-edit-phone"
                                type="tel"
                                value={editForm.data.phone}
                                onChange={(e) => editForm.setData('phone', e.target.value)}
                                placeholder="+234 803 000 0000"
                                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                            {editForm.errors.phone && <p className="mt-1 text-xs text-red-600">{editForm.errors.phone}</p>}
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setEditingUser(null)} className="min-h-[42px] rounded-lg border border-warm-border px-4 text-sm">
                                Cancel
                            </button>
                            <button type="submit" disabled={editForm.processing} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-forest px-5 text-sm font-medium text-white disabled:opacity-60 dark:bg-gold dark:text-charcoal">
                                {editForm.processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                                {editForm.processing ? 'Saving…' : 'Save user'}
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Reset Password Modal */}
                <Modal
                    open={Boolean(resettingUser)}
                    onClose={() => setResettingUser(null)}
                    title={`Reset password for ${resettingUser?.name}`}
                    description="Set a new password for this account. Existing sessions for this user will be signed out."
                >
                    <form onSubmit={submitResetPassword} className="space-y-4">
                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={() => {
                                    const pw = generateTempPassword();
                                    resetForm.setData({ password: pw, password_confirmation: pw });
                                    setShowResetPw(true);
                                }}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-forest hover:underline dark:text-gold"
                            >
                                <Sparkles className="h-3.5 w-3.5" /> Generate strong password
                            </button>
                        </div>

                        <div>
                            <label htmlFor="admin-reset-pw" className="block text-sm font-medium">New password</label>
                            <div className="relative mt-1">
                                <input
                                    id="admin-reset-pw"
                                    type={showResetPw ? 'text' : 'password'}
                                    required
                                    value={resetForm.data.password}
                                    onChange={(e) => resetForm.setData('password', e.target.value)}
                                    className="min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment py-2 pr-12 pl-3.5 dark:border-surface-border dark:bg-charcoal"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowResetPw((v) => !v)}
                                    aria-label={showResetPw ? 'Hide password' : 'Show password'}
                                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink dark:text-stone-400"
                                >
                                    {showResetPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                            {resetForm.errors.password && <p className="mt-1 text-xs text-red-600">{resetForm.errors.password}</p>}
                        </div>

                        <div>
                            <label htmlFor="admin-reset-pw-confirm" className="block text-sm font-medium">Confirm new password</label>
                            <input
                                id="admin-reset-pw-confirm"
                                type={showResetPw ? 'text' : 'password'}
                                required
                                value={resetForm.data.password_confirmation}
                                onChange={(e) => resetForm.setData('password_confirmation', e.target.value)}
                                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setResettingUser(null)} className="min-h-[42px] rounded-lg border border-warm-border px-4 text-sm">
                                Cancel
                            </button>
                            <button type="submit" disabled={resetForm.processing} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-forest px-5 text-sm font-medium text-white disabled:opacity-60 dark:bg-gold dark:text-charcoal">
                                {resetForm.processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                                {resetForm.processing ? 'Resetting…' : 'Reset password'}
                            </button>
                        </div>
                    </form>
                </Modal>
            </AdminLayout>
        </>
    );
}
