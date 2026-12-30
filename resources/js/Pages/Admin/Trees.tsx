import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Search, Lock, Link2, ShieldOff, ArrowRightLeft, Trash2, ExternalLink } from 'lucide-react';
import { AdminLayout } from '@/layouts/AdminLayout';
import { Modal } from '@/components/ui/Modal';
import type { SharedPageProps } from '@/types/lineage';

interface AdminTreeRow {
    id: number;
    name: string;
    slug: string;
    owner_id: number;
    owner_name: string | null;
    owner_email: string | null;
    visibility: 'private' | 'link_only';
    has_share_link: boolean;
    people_count: number;
    media_count: number;
    members_count: number;
    updated_at: string | null;
}

interface Paginated<T> {
    data: T[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    total: number;
}

interface TreesProps extends SharedPageProps {
    trees: Paginated<AdminTreeRow>;
    filters: { q: string; visibility: string };
}

export default function Trees({ trees, filters }: TreesProps) {
    const { errors } = usePage<SharedPageProps>().props;
    const [search, setSearch] = useState(filters.q);
    const [visibility, setVisibility] = useState(filters.visibility);
    const [transferTree, setTransferTree] = useState<AdminTreeRow | null>(null);
    const [deleteTree, setDeleteTree] = useState<AdminTreeRow | null>(null);

    const transferForm = useForm({ new_owner_email: '' });
    const deleteForm = useForm({ confirm_name: '' });

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/trees', { q: search, visibility }, { preserveState: true, replace: true });
    };

    const submitTransfer = (e: React.FormEvent) => {
        e.preventDefault();
        if (!transferTree) return;
        transferForm.patch(`/admin/trees/${transferTree.id}/transfer`, {
            preserveScroll: true,
            onSuccess: () => {
                setTransferTree(null);
                transferForm.reset();
            },
        });
    };

    const submitDelete = (e: React.FormEvent) => {
        e.preventDefault();
        if (!deleteTree) return;
        deleteForm.delete(`/admin/trees/${deleteTree.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteTree(null);
                deleteForm.reset();
            },
        });
    };

    const revokeLink = (t: AdminTreeRow) => {
        if (!window.confirm(`Immediately revoke the public guest link for "${t.name}"?`)) return;
        router.delete(`/admin/trees/${t.id}/revoke-link`, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Superadmin — Family Trees" />
            <AdminLayout activeTab="trees">
                <div>
                    <h1 className="font-display text-3xl font-semibold">Family Trees ({trees.total})</h1>
                    <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                        Governance view of tree metadata. Transfer ownership, revoke compromised guest links, or remove trees.
                    </p>
                </div>

                {errors.new_owner_email && (
                    <p className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{errors.new_owner_email}</p>
                )}

                <form onSubmit={applyFilter} className="mt-5 flex flex-wrap gap-3 rounded-xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface">
                    <div className="relative flex-1 min-w-[220px]">
                        <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-ink-muted" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by tree name, slug, or owner email…"
                            className="min-h-[42px] w-full rounded-lg border border-warm-border bg-parchment pr-3 pl-9 text-sm dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                    <select
                        value={visibility}
                        onChange={(e) => setVisibility(e.target.value)}
                        className="min-h-[42px] rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                    >
                        <option value="all">All visibilities</option>
                        <option value="private">Private</option>
                        <option value="link_only">Guest link enabled</option>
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
                                <th className="px-4 py-3">Tree</th>
                                <th className="px-4 py-3">Owner</th>
                                <th className="px-4 py-3">Visibility</th>
                                <th className="px-4 py-3">Size</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-warm-border/70 dark:divide-surface-border">
                            {trees.data.map((t) => (
                                <tr key={t.id}>
                                    <td className="px-4 py-3">
                                        <p className="font-medium">{t.name}</p>
                                        <p className="font-mono text-xs text-ink-muted">#{t.id} · {t.slug}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="text-sm">{t.owner_name}</p>
                                        <p className="text-xs text-ink-muted">{t.owner_email}</p>
                                    </td>
                                    <td className="px-4 py-3 text-xs">
                                        {t.has_share_link ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-gold/20 px-2.5 py-0.5 font-medium text-gold">
                                                <Link2 className="h-3 w-3" /> Guest link active
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-parchment px-2.5 py-0.5 text-ink-muted dark:bg-charcoal">
                                                <Lock className="h-3 w-3" /> Private
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-ink-muted">
                                        {t.people_count} people · {t.media_count} media · {t.members_count} members
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                                            <Link
                                                href={`/trees/${t.id}/tree`}
                                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-forest px-2.5 text-xs font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5" /> Open & Edit
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setTransferTree(t);
                                                    transferForm.reset();
                                                }}
                                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-warm-border px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                            >
                                                <ArrowRightLeft className="h-3.5 w-3.5" /> Transfer
                                            </button>
                                            {t.has_share_link && (
                                                <button
                                                    type="button"
                                                    onClick={() => revokeLink(t)}
                                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-300 px-2.5 text-xs font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                                                >
                                                    <ShieldOff className="h-3.5 w-3.5" /> Revoke link
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setDeleteTree(t);
                                                    deleteForm.reset();
                                                }}
                                                aria-label={`Delete ${t.name}`}
                                                className="inline-flex min-h-[34px] items-center rounded-lg border border-red-300 px-2.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {trees.links.length > 3 && (
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                        {trees.links.map((link, i) => (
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

                {/* Transfer Ownership Modal */}
                <Modal
                    open={Boolean(transferTree)}
                    onClose={() => setTransferTree(null)}
                    title={`Transfer ownership of "${transferTree?.name}"`}
                    description="The previous owner will be downgraded to Editor so they retain access unless removed."
                >
                    <form onSubmit={submitTransfer} className="space-y-4">
                        <div>
                            <label htmlFor="new-owner" className="block text-sm font-medium">New owner email</label>
                            <input
                                id="new-owner"
                                type="email"
                                required
                                placeholder="newowner@example.com"
                                value={transferForm.data.new_owner_email}
                                onChange={(e) => transferForm.setData('new_owner_email', e.target.value)}
                                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                            {transferForm.errors.new_owner_email && (
                                <p className="mt-1 text-xs text-red-600">{transferForm.errors.new_owner_email}</p>
                            )}
                        </div>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setTransferTree(null)} className="min-h-[42px] rounded-lg border border-warm-border px-4 text-sm">Cancel</button>
                            <button type="submit" disabled={transferForm.processing} className="min-h-[42px] rounded-lg bg-forest px-5 text-sm font-medium text-white dark:bg-gold dark:text-charcoal">
                                Transfer ownership
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Force Delete Tree Modal */}
                <Modal
                    open={Boolean(deleteTree)}
                    onClose={() => setDeleteTree(null)}
                    title={`Delete "${deleteTree?.name}"`}
                    description="This permanently removes the tree and all private media files. Type the exact tree name to confirm."
                >
                    <form onSubmit={submitDelete} className="space-y-4">
                        <input
                            type="text"
                            required
                            placeholder={deleteTree?.name}
                            value={deleteForm.data.confirm_name}
                            onChange={(e) => deleteForm.setData('confirm_name', e.target.value)}
                            className="min-h-[44px] w-full rounded-lg border border-red-300 bg-parchment px-3.5 dark:border-red-900 dark:bg-charcoal"
                        />
                        {deleteForm.errors.confirm_name && (
                            <p className="text-xs text-red-600">{deleteForm.errors.confirm_name}</p>
                        )}
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setDeleteTree(null)} className="min-h-[42px] rounded-lg border border-warm-border px-4 text-sm">Cancel</button>
                            <button
                                type="submit"
                                disabled={deleteForm.processing || deleteForm.data.confirm_name.trim() !== deleteTree?.name}
                                className="min-h-[42px] rounded-lg bg-red-600 px-5 text-sm font-medium text-white disabled:opacity-50"
                            >
                                Permanently delete
                            </button>
                        </div>
                    </form>
                </Modal>
            </AdminLayout>
        </>
    );
}
