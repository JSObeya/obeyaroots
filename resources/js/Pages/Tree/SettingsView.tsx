import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Users,
    Link2,
    Copy,
    Check,
    RotateCw,
    ShieldOff,
    Download,
    FileArchive,
    FileJson,
    Trash2,
    AlertTriangle,
    Eye,
    GitCompareArrows,
} from 'lucide-react';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import type { CollaboratorRecord, SharedPageProps, WorkspacePageProps } from '@/types/lineage';

interface SettingsViewProps extends WorkspacePageProps {
    collaborators: CollaboratorRecord[];
    peopleOptions: Array<{ id: number; full_name: string }>;
    guestPreviewStats: {
        total_people: number;
        masked_people: number;
        excluded_stories: number;
        excluded_media: number;
    };
}

export default function SettingsView({
    tree,
    accessibleTrees,
    guestMode,
    shareToken,
    collaborators,
    peopleOptions,
    guestPreviewStats,
}: SettingsViewProps) {
    const { flash } = usePage<SharedPageProps>().props;
    const [copied, setCopied] = useState(false);

    const settingsForm = useForm({
        name: tree.name,
        description: tree.description || '',
        root_person_id: tree.root_person_id ? String(tree.root_person_id) : '',
        allow_registered_view: Boolean(tree.allow_registered_view),
    });

    const inviteForm = useForm({
        email: '',
        role: 'editor' as 'editor' | 'viewer',
    });

    const deleteForm = useForm({
        confirm_name: '',
    });

    const saveSettings = (e: React.FormEvent) => {
        e.preventDefault();
        settingsForm.transform((d) => ({
            ...d,
            root_person_id: d.root_person_id ? Number(d.root_person_id) : null,
        }));
        settingsForm.patch(`/trees/${tree.id}/settings`, { preserveScroll: true });
    };

    const submitInvite = (e: React.FormEvent) => {
        e.preventDefault();
        inviteForm.post(`/trees/${tree.id}/collaborators`, {
            preserveScroll: true,
            onSuccess: () => inviteForm.reset('email'),
        });
    };

    const changeRole = (userId: number, role: 'editor' | 'viewer') => {
        router.patch(`/trees/${tree.id}/collaborators/${userId}`, { role }, { preserveScroll: true });
    };

    const removeMember = (userId: number, name: string) => {
        if (!window.confirm(`Remove ${name}'s access to this family tree?`)) return;
        router.delete(`/trees/${tree.id}/collaborators/${userId}`, { preserveScroll: true });
    };

    const copyShareUrl = async (url: string) => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            // ignore clipboard failure
        }
    };

    const submitDeleteTree = (e: React.FormEvent) => {
        e.preventDefault();
        deleteForm.delete(`/trees/${tree.id}`);
    };

    return (
        <>
            <Head title={`${tree.name} — Settings & Sharing`} />
            <WorkspaceLayout
                tree={tree}
                accessibleTrees={accessibleTrees}
                activeTab="settings"
                guestMode={guestMode}
                shareToken={shareToken}
                allPeople={peopleOptions}
            >
                <div className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-6">
                    <div>
                        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Tree Settings, Sharing & Backups</h1>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Manage family collaborators, optional guest links, portable backups, and archive settings.
                        </p>
                    </div>

                    {/* General Settings */}
                    <section className="rounded-2xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                        <h2 className="font-display text-xl font-semibold">General details</h2>
                        <p className="mt-1 text-xs text-ink-muted dark:text-stone-400">
                            Renaming your tree keeps all existing links working.
                        </p>
                        <form onSubmit={saveSettings} className="mt-5 space-y-4">
                            <div>
                                <label htmlFor="st-name" className="block text-sm font-medium">Tree name</label>
                                <input
                                    id="st-name"
                                    type="text"
                                    required
                                    value={settingsForm.data.name}
                                    onChange={(e) => settingsForm.setData('name', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                                />
                                {settingsForm.errors.name && <p className="mt-1 text-xs text-red-600">{settingsForm.errors.name}</p>}
                            </div>
                            <div>
                                <label htmlFor="st-desc" className="block text-sm font-medium">Description</label>
                                <textarea
                                    id="st-desc"
                                    rows={2}
                                    value={settingsForm.data.description}
                                    onChange={(e) => settingsForm.setData('description', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-warm-border bg-parchment px-3.5 py-2 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div>
                                <label htmlFor="st-root" className="block text-sm font-medium">Root person</label>
                                <select
                                    id="st-root"
                                    value={settingsForm.data.root_person_id}
                                    onChange={(e) => settingsForm.setData('root_person_id', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                                >
                                    <option value="">None selected</option>
                                    {peopleOptions.map((p) => (
                                        <option key={p.id} value={p.id}>{p.full_name}</option>
                                    ))}
                                </select>
                            </div>
                            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-warm-border bg-parchment/70 p-4 dark:border-surface-border dark:bg-charcoal/70">
                                <input
                                    type="checkbox"
                                    checked={settingsForm.data.allow_registered_view}
                                    onChange={(e) => settingsForm.setData('allow_registered_view', e.target.checked)}
                                    className="mt-1 h-4 w-4 rounded border-warm-border text-forest"
                                />
                                <div>
                                    <span className="block text-sm font-medium">
                                        Allow all registered users to view this tree (Can view)
                                    </span>
                                    <span className="block text-xs text-ink-muted dark:text-stone-400">
                                        Every signed-in member automatically gets read-only access to explore the tree, gallery, map, timeline, and directory. Editing remains restricted to the Owner and invited Editors.
                                    </span>
                                </div>
                            </label>
                            <button
                                type="submit"
                                disabled={settingsForm.processing}
                                className="inline-flex min-h-[44px] items-center rounded-lg bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal"
                            >
                                {settingsForm.processing ? 'Saving…' : 'Save settings'}
                            </button>
                        </form>
                    </section>

                    {/* Share & Collaborators */}
                    <section id="share" className="scroll-mt-20 rounded-2xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                        <div className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-forest dark:text-gold" />
                            <h2 className="font-display text-xl font-semibold">Family Collaborators</h2>
                        </div>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Invite registered relatives by email. <strong>Can edit</strong> lets them add and update people, events, stories, and media.{' '}
                            <strong>Can view</strong> lets them browse and search without making changes.
                        </p>

                        <form onSubmit={submitInvite} className="mt-5 flex flex-col gap-3 sm:flex-row">
                            <input
                                type="email"
                                required
                                placeholder="relative@example.com"
                                aria-label="Relative email address"
                                value={inviteForm.data.email}
                                onChange={(e) => inviteForm.setData('email', e.target.value)}
                                className="min-h-[44px] flex-1 rounded-lg border border-warm-border bg-parchment px-3.5 text-sm dark:border-surface-border dark:bg-charcoal"
                            />
                            <select
                                aria-label="Collaborator role"
                                value={inviteForm.data.role}
                                onChange={(e) => inviteForm.setData('role', e.target.value as 'editor' | 'viewer')}
                                className="min-h-[44px] rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                            >
                                <option value="editor">Can edit</option>
                                <option value="viewer">Can view</option>
                            </select>
                            <button
                                type="submit"
                                disabled={inviteForm.processing}
                                className="min-h-[44px] rounded-lg bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal"
                            >
                                {inviteForm.processing ? 'Inviting…' : 'Add relative'}
                            </button>
                        </form>
                        {inviteForm.errors.email && (
                            <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                                {inviteForm.errors.email}
                            </p>
                        )}

                        <ul className="mt-5 divide-y divide-warm-border rounded-xl border border-warm-border dark:divide-surface-border dark:border-surface-border">
                            {collaborators.map((c) => (
                                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                                    <div>
                                        <p className="font-medium">{c.name}</p>
                                        <p className="text-xs text-ink-muted dark:text-stone-400">{c.email}</p>
                                    </div>
                                    {c.is_owner ? (
                                        <span className="rounded-full bg-forest/10 px-3 py-1 text-xs font-medium text-forest dark:bg-gold/15 dark:text-gold">
                                            Owner
                                        </span>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <select
                                                aria-label={`Role for ${c.name}`}
                                                value={c.role}
                                                onChange={(e) => changeRole(c.id, e.target.value as 'editor' | 'viewer')}
                                                className="min-h-[38px] rounded-lg border border-warm-border bg-parchment px-2.5 text-xs dark:border-surface-border dark:bg-charcoal"
                                            >
                                                <option value="editor">Can edit</option>
                                                <option value="viewer">Can view</option>
                                            </select>
                                            <button
                                                type="button"
                                                onClick={() => removeMember(c.id, c.name)}
                                                className="min-h-[38px] rounded-lg border border-red-300 px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>

                    {/* Optional Guest Share Link */}
                    <section className="rounded-2xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                        <div className="flex items-center gap-2">
                            <Link2 className="h-5 w-5 text-forest dark:text-gold" />
                            <h2 className="font-display text-xl font-semibold">Optional Guest Share Link</h2>
                        </div>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Disabled by default. Guest links provide a restricted, read-only view that is kept out of search engines.
                        </p>

                        {/* Guest Visibility Preview */}
                        <div className="mt-4 rounded-xl border border-warm-border bg-parchment/70 p-4 text-xs dark:border-surface-border dark:bg-charcoal/70">
                            <p className="inline-flex items-center gap-1.5 font-semibold text-ink dark:text-stone-100">
                                <Eye className="h-4 w-4 text-forest dark:text-gold" />
                                Guest visibility preview
                            </p>
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-muted dark:text-stone-300">
                                <li>
                                    <strong>{guestPreviewStats.masked_people}</strong> of {guestPreviewStats.total_people} people are living (or status unknown) and will be masked as “Living Relative”.
                                </li>
                                <li>
                                    <strong>{guestPreviewStats.excluded_stories}</strong> family stories and <strong>{guestPreviewStats.excluded_media}</strong> private media items will be excluded.
                                </li>
                                <li>Precise map coordinates, birthplaces, and sensitive metadata are omitted.</li>
                            </ul>
                        </div>

                        {flash?.generated_share_url && (
                            <div className="mt-4 rounded-xl border border-gold bg-gold/10 p-4">
                                <p className="text-xs font-semibold text-ink dark:text-gold">
                                    Copy your new guest link now (stored hashed; cannot be viewed again):
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <input
                                        type="text"
                                        readOnly
                                        value={flash.generated_share_url}
                                        className="min-h-[40px] flex-1 rounded-lg border border-warm-border bg-card px-3 font-mono text-xs dark:border-surface-border dark:bg-surface"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => copyShareUrl(flash.generated_share_url!)}
                                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-forest px-3.5 text-xs font-medium text-white dark:bg-gold dark:text-charcoal"
                                    >
                                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                        {copied ? 'Copied' : 'Copy link'}
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="mt-5 flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={() => router.post(`/trees/${tree.id}/share-link`, {}, { preserveScroll: true })}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-forest px-4 text-sm font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                            >
                                <RotateCw className="h-4 w-4" />
                                {tree.has_share_link ? 'Rotate guest link (invalidates old link)' : 'Enable guest link'}
                            </button>
                            {tree.has_share_link && (
                                <button
                                    type="button"
                                    onClick={() => router.delete(`/trees/${tree.id}/share-link`, { preserveScroll: true })}
                                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-red-300 px-4 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                                >
                                    <ShieldOff className="h-4 w-4" />
                                    Revoke guest link
                                </button>
                            )}
                        </div>
                    </section>

                    {/* Opt-in Ancestor Discovery */}
                    <section className="rounded-2xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <GitCompareArrows className="h-5 w-5 text-forest dark:text-gold" />
                                <h2 className="font-display text-xl font-semibold">Opt-in Ancestor Discovery</h2>
                            </div>
                            <span className={`rounded-full px-3 py-0.5 text-xs font-medium ${
                                tree.allow_ancestor_matching
                                    ? 'bg-forest/15 text-forest dark:bg-gold/20 dark:text-gold'
                                    : 'bg-parchment text-ink-muted dark:bg-charcoal'
                            }`}>
                                {tree.allow_ancestor_matching ? 'Enabled' : 'Disabled (Private)'}
                            </span>
                        </div>
                        <p className="mt-1.5 text-sm text-ink-muted dark:text-stone-400">
                            Off by default. When enabled, Lineage compares only <strong>explicitly deceased</strong> ancestors against other opted-in trees. Living relatives are never matched, and no contact details are shared until both tree owners approve a match.
                        </p>
                        <div className="mt-4 flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={() =>
                                    router.patch(
                                        `/trees/${tree.id}/settings/matching`,
                                        { allow_ancestor_matching: !tree.allow_ancestor_matching },
                                        { preserveScroll: true }
                                    )
                                }
                                className={`inline-flex min-h-[44px] items-center rounded-lg px-4 text-sm font-medium transition ${
                                    tree.allow_ancestor_matching
                                        ? 'border border-warm-border bg-parchment text-ink hover:bg-warm-border/40 dark:border-surface-border dark:bg-charcoal dark:text-stone-100'
                                        : 'bg-forest text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal'
                                }`}
                            >
                                {tree.allow_ancestor_matching ? 'Disable ancestor discovery' : 'Enable opt-in ancestor discovery'}
                            </button>
                            <Link
                                href={`/trees/${tree.id}/matches`}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-warm-border bg-card px-4 text-sm font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface dark:hover:bg-charcoal"
                            >
                                <GitCompareArrows className="h-4 w-4" />
                                View ancestor matches
                            </Link>
                        </div>
                    </section>

                    {/* Backups & Export */}
                    <section className="rounded-2xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                        <div className="flex items-center gap-2">
                            <Download className="h-5 w-5 text-forest dark:text-gold" />
                            <h2 className="font-display text-xl font-semibold">Backups & Portable Export</h2>
                        </div>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Backups never include passwords, share tokens, or collaborator permissions. You can restore either format into a new private tree from your Dashboard.
                        </p>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <div className="flex flex-col justify-between rounded-xl border border-warm-border bg-parchment/50 p-4 dark:border-surface-border dark:bg-charcoal/50">
                                <div>
                                    <h3 className="inline-flex items-center gap-2 font-display text-base font-semibold">
                                        <FileJson className="h-4 w-4 text-forest dark:text-gold" />
                                        JSON Records Backup
                                    </h3>
                                    <p className="mt-1.5 text-xs text-ink-muted dark:text-stone-400">
                                        Lightweight versioned JSON containing all people, relationships, life events, stories, and media metadata (without binary files).
                                    </p>
                                </div>
                                <a
                                    href={`/trees/${tree.id}/export/json`}
                                    className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-warm-border bg-card px-4 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface"
                                >
                                    <Download className="h-4 w-4" /> Download JSON
                                </a>
                            </div>

                            <div className="flex flex-col justify-between rounded-xl border border-warm-border bg-parchment/50 p-4 dark:border-surface-border dark:bg-charcoal/50">
                                <div>
                                    <h3 className="inline-flex items-center gap-2 font-display text-base font-semibold">
                                        <FileArchive className="h-4 w-4 text-forest dark:text-gold" />
                                        Full Archive (.zip)
                                    </h3>
                                    <p className="mt-1.5 text-xs text-ink-muted dark:text-stone-400">
                                        Complete archive containing <code>manifest.json</code>, <code>lineage.json</code>, and all uploaded portraits, photographs, and PDFs.
                                    </p>
                                </div>
                                <a
                                    href={`/trees/${tree.id}/export/archive`}
                                    className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-forest px-4 text-xs font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                                >
                                    <Download className="h-4 w-4" /> Download Full Archive
                                </a>
                            </div>
                        </div>
                    </section>

                    {/* Delete Tree */}
                    <section className="rounded-2xl border border-red-200 bg-card p-6 dark:border-red-900/60 dark:bg-surface">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                            <div>
                                <h2 className="font-display text-xl font-semibold text-red-700 dark:text-red-400">Delete this family tree</h2>
                                <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                                    This permanently deletes <strong>{tree.name}</strong> and all its people, relationships, stories, events, and uploaded media. Type the exact tree name below to confirm.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={submitDeleteTree} className="mt-4 flex flex-col gap-3 sm:flex-row">
                            <input
                                type="text"
                                required
                                placeholder={tree.name}
                                aria-label="Type tree name to confirm deletion"
                                value={deleteForm.data.confirm_name}
                                onChange={(e) => deleteForm.setData('confirm_name', e.target.value)}
                                className="min-h-[44px] flex-1 rounded-lg border border-red-300 bg-parchment px-3.5 text-sm dark:border-red-900 dark:bg-charcoal"
                            />
                            <button
                                type="submit"
                                disabled={deleteForm.processing || deleteForm.data.confirm_name.trim() !== tree.name}
                                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-red-600 px-5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete tree
                            </button>
                        </form>
                        {deleteForm.errors.confirm_name && (
                            <p className="mt-2 text-xs text-red-600">{deleteForm.errors.confirm_name}</p>
                        )}
                    </section>
                </div>
            </WorkspaceLayout>
        </>
    );
}
