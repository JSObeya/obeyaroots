import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Search, Shield, ShieldOff, Ban, CheckCircle2, Trash2 } from 'lucide-react';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types/lineage';

interface AdminUserRow {
    id: number;
    name: string;
    email: string;
    is_superadmin: boolean;
    suspended_at: string | null;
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
    filters: { q: string; filter: string };
}

export default function Users({ users, filters }: UsersProps) {
    const { auth, errors } = usePage<SharedPageProps>().props;
    const currentAdminId = auth.user?.id;
    const [search, setSearch] = useState(filters.q);
    const [filter, setFilter] = useState(filters.filter);

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/users', { q: search, filter }, { preserveState: true, replace: true });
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
        if (!window.confirm(`Permanently delete user ${u.name} (${u.email})?`)) return;
        router.delete(`/admin/users/${u.id}`, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Superadmin — Users" />
            <AdminLayout activeTab="users">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-semibold">User Accounts ({users.total})</h1>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Manage user status, superadmin privileges, and account governance.
                        </p>
                    </div>
                </div>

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
                        onChange={(e) => setFilter(e.target.value)}
                        className="min-h-[42px] rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                    >
                        <option value="all">All accounts</option>
                        <option value="superadmins">Superadmins only</option>
                        <option value="suspended">Suspended only</option>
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
                            {users.data.map((u) => {
                                const isSelf = u.id === currentAdminId;
                                return (
                                    <tr key={u.id}>
                                        <td className="px-4 py-3">
                                            <p className="font-medium">{u.name} {isSelf && <span className="text-xs text-ink-muted">(You)</span>}</p>
                                            <p className="text-xs text-ink-muted dark:text-stone-400">{u.email}</p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1.5 text-xs">
                                                {u.is_superadmin ? (
                                                    <span className="rounded-full bg-gold/20 px-2.5 py-0.5 font-medium text-gold">Superadmin</span>
                                                ) : (
                                                    <span className="rounded-full bg-parchment px-2.5 py-0.5 text-ink-muted dark:bg-charcoal">Member</span>
                                                )}
                                                {u.suspended_at ? (
                                                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-medium text-red-700 dark:bg-red-950 dark:text-red-300">Suspended</span>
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
                                            {!isSelf && (
                                                <div className="inline-flex flex-wrap justify-end gap-1.5">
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
                                                        {u.suspended_at ? 'Restore' : 'Suspend'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(u)}
                                                        aria-label={`Delete ${u.name}`}
                                                        className="inline-flex min-h-[34px] items-center rounded-lg border border-red-300 px-2.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            )}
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
            </AdminLayout>
        </>
    );
}
