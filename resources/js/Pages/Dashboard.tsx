import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Trees,
    Plus,
    Users,
    Clock,
    Lock,
    Link2,
    LogOut,
    User as UserIcon,
    Upload,
    ArrowRight,
    AlertCircle,
    CheckCircle2,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { AnnouncementBanner, AnnouncementBell } from '@/components/ui/AnnouncementBanner';
import { Modal } from '@/components/ui/Modal';
import { FlashToast } from '@/components/ui/FlashToast';
import type { DashboardTreeSummary, SharedPageProps } from '@/types/lineage';

interface DashboardProps extends SharedPageProps {
    ownedTrees: DashboardTreeSummary[];
    sharedTrees: DashboardTreeSummary[];
}

function splitName(fullName: string): { first: string; last: string } {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length <= 1) return { first: parts[0] || '', last: '' };
    return { first: parts[0], last: parts.slice(1).join(' ') };
}

function formatRelativeDate(iso: string | null): string {
    if (!iso) return 'Just now';
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function roleLabel(role: string): string {
    if (role === 'owner') return 'Owner';
    if (role === 'editor') return 'Can edit';
    return 'Can view';
}

export default function Dashboard({ ownedTrees, sharedTrees }: DashboardProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const user = auth.user!;
    const nameParts = splitName(user.name);

    const [createOpen, setCreateOpen] = useState(false);
    const [restoreOpen, setRestoreOpen] = useState(false);

    const createForm = useForm({
        name: '',
        description: '',
        start_with_me: true,
        root_first_name: nameParts.first,
        root_last_name: nameParts.last,
        link_obeya_lineage: true,
        obeya_connection: 'sibling_of_sunday_obeya' as 'sibling_of_sunday_obeya' | 'sibling_of_obeya_abah' | 'child_of_sunday_obeya',
    });

    // Restore backup state
    const [backupFile, setBackupFile] = useState<File | null>(null);
    const [restoreName, setRestoreName] = useState('');
    const [previewing, setPreviewing] = useState(false);
    const [previewResult, setPreviewResult] = useState<{
        valid: boolean;
        format: string;
        tree_name: string | null;
        counts: Record<string, number>;
        missing_files: string[];
        errors: string[];
    } | null>(null);
    const [restoring, setRestoring] = useState(false);

    const submitCreate = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/trees', {
            onSuccess: () => {
                setCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const handleBackupFileChange = async (file: File | null) => {
        setBackupFile(file);
        setPreviewResult(null);
        if (!file) return;

        setPreviewing(true);
        try {
            const fd = new FormData();
            fd.append('backup_file', file);
            const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content || '';
            const res = await fetch('/trees/import/preview', {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
                body: fd,
            });
            const data = await res.json();
            setPreviewResult(data);
            if (data.tree_name && !restoreName) {
                setRestoreName(`${data.tree_name} (Restored)`);
            }
        } catch {
            setPreviewResult({
                valid: false,
                format: 'unknown',
                tree_name: null,
                counts: {},
                missing_files: [],
                errors: ['Could not read backup file. Please try again.'],
            });
        } finally {
            setPreviewing(false);
        }
    };

    const submitRestore = (e: React.FormEvent) => {
        e.preventDefault();
        if (!backupFile || !previewResult?.valid) return;
        setRestoring(true);
        const fd = new FormData();
        fd.append('backup_file', backupFile);
        if (restoreName.trim()) {
            fd.append('tree_name', restoreName.trim());
        }
        router.post('/trees/import/restore', fd, {
            forceFormData: true,
            onFinish: () => setRestoring(false),
            onSuccess: () => {
                setRestoreOpen(false);
                setBackupFile(null);
                setPreviewResult(null);
                setRestoreName('');
            },
        });
    };

    return (
        <>
            <Head title="My Family Trees" />
            <div className="min-h-screen bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
                <AnnouncementBanner />
                <header className="border-b border-warm-border bg-card dark:border-surface-border dark:bg-surface">
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                        <Link href="/dashboard" className="inline-flex items-center gap-2.5">
                            <img
                                src="/images/obeya-logo.png"
                                alt="Obeya Family Roots"
                                className="h-10 w-10 rounded-lg border border-gold/40 bg-white object-contain p-0.5"
                            />
                            <span className="font-display text-xl font-semibold">Obeya Family Roots</span>
                        </Link>
                        <div className="flex items-center gap-2">
                            <Link
                                href="/blog"
                                className="hidden min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-ink-muted hover:bg-parchment hover:text-ink sm:inline-flex dark:text-stone-300 dark:hover:bg-charcoal"
                            >
                                Blog
                            </Link>
                            {user.is_superadmin && (
                                <Link
                                    href="/admin"
                                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-gold/60 bg-gold/10 px-3 text-sm font-medium text-ink transition hover:bg-gold/20 dark:text-gold"
                                >
                                    Superadmin
                                </Link>
                            )}
                            <AnnouncementBell />
                            <ThemeToggle />
                            <Link
                                href="/account"
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-warm-border bg-card px-3 text-sm font-medium text-ink transition hover:bg-parchment dark:border-surface-border dark:bg-surface dark:text-stone-100 dark:hover:bg-charcoal"
                            >
                                <UserIcon className="h-4 w-4 text-ink-muted dark:text-stone-400" aria-hidden="true" />
                                <span className="hidden sm:inline">{user.name}</span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => router.post('/logout')}
                                aria-label="Sign out"
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink-muted transition hover:bg-parchment hover:text-ink dark:text-stone-400 dark:hover:bg-charcoal dark:hover:text-stone-100"
                            >
                                <LogOut className="h-4 w-4" aria-hidden="true" />
                                <span className="hidden sm:inline">Sign out</span>
                            </button>
                        </div>
                    </div>
                </header>

                <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h1 className="font-display text-3xl font-semibold tracking-tight">My Family Trees</h1>
                            <p className="mt-1 text-base text-ink-muted dark:text-stone-400">
                                Choose a family archive to open, or start a new private tree.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setRestoreOpen(true)}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-warm-border bg-card px-4 text-sm font-medium text-ink transition hover:bg-parchment dark:border-surface-border dark:bg-surface dark:text-stone-100 dark:hover:bg-charcoal"
                            >
                                <Upload className="h-4 w-4" aria-hidden="true" />
                                Restore backup
                            </button>
                            <button
                                type="button"
                                onClick={() => setCreateOpen(true)}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-forest px-5 text-sm font-medium text-white transition hover:bg-forest-hover dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Create tree
                            </button>
                        </div>
                    </div>

                    {/* Owned by me */}
                    <section aria-labelledby="owned-heading" className="mt-10">
                        <h2 id="owned-heading" className="font-display text-xl font-semibold text-ink dark:text-stone-100">
                            Owned by me
                        </h2>
                        {ownedTrees.length === 0 ? (
                            <div className="mt-4 rounded-2xl border border-dashed border-warm-border bg-card/70 p-10 text-center dark:border-surface-border dark:bg-surface/60">
                                <Trees className="mx-auto h-10 w-10 text-forest/60 dark:text-gold/60" aria-hidden="true" />
                                <h3 className="mt-3 font-display text-lg font-semibold">No family trees yet</h3>
                                <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted dark:text-stone-400">
                                    Start with yourself, add parents and relatives, and invite family members when you are ready.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setCreateOpen(true)}
                                    className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-forest px-5 text-sm font-medium text-white transition hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                                >
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                    Create your first tree
                                </button>
                            </div>
                        ) : (
                            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {ownedTrees.map((tree) => (
                                    <TreeCard key={tree.id} tree={tree} />
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Shared with me */}
                    <section aria-labelledby="shared-heading" className="mt-12">
                        <h2 id="shared-heading" className="font-display text-xl font-semibold text-ink dark:text-stone-100">
                            Shared with me
                        </h2>
                        {sharedTrees.length === 0 ? (
                            <p className="mt-3 rounded-xl border border-warm-border bg-card/60 px-5 py-6 text-sm text-ink-muted dark:border-surface-border dark:bg-surface/50 dark:text-stone-400">
                                Family trees that relatives share with your email ({user.email}) will appear here.
                            </p>
                        ) : (
                            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {sharedTrees.map((tree) => (
                                    <TreeCard key={tree.id} tree={tree} />
                                ))}
                            </div>
                        )}
                    </section>
                </main>

                {/* Create Tree Modal */}
                <Modal
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    title="Create a family tree"
                    description="New trees are private by default. You can invite relatives or change settings at any time."
                >
                    <form onSubmit={submitCreate} className="space-y-4">
                        <div>
                            <label htmlFor="tree-name" className="block text-sm font-medium">
                                Tree name <span className="text-red-600">*</span>
                            </label>
                            <input
                                id="tree-name"
                                type="text"
                                required
                                placeholder="e.g., The Okafor–Benson Family"
                                value={createForm.data.name}
                                onChange={(e) => createForm.setData('name', e.target.value)}
                                className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                            />
                            {createForm.errors.name && <p className="mt-1 text-sm text-red-600">{createForm.errors.name}</p>}
                        </div>

                        <div>
                            <label htmlFor="tree-desc" className="block text-sm font-medium">
                                Description <span className="text-xs text-ink-muted">(optional)</span>
                            </label>
                            <textarea
                                id="tree-desc"
                                rows={2}
                                placeholder="A short note about the branches or heritage recorded here"
                                value={createForm.data.description}
                                onChange={(e) => createForm.setData('description', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-warm-border bg-parchment px-3.5 py-2.5 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>

                        <div className="rounded-xl border border-warm-border bg-parchment/70 p-4 dark:border-surface-border dark:bg-charcoal/70">
                            <label className="flex cursor-pointer items-start gap-3">
                                <input
                                    type="checkbox"
                                    checked={createForm.data.start_with_me}
                                    onChange={(e) => createForm.setData('start_with_me', e.target.checked)}
                                    className="mt-1 h-4 w-4 rounded border-warm-border text-forest"
                                />
                                <div>
                                    <span className="block text-sm font-medium">Start with me</span>
                                    <span className="block text-xs text-ink-muted dark:text-stone-400">
                                        Create yourself as the starting root person so you can immediately add parents or siblings.
                                    </span>
                                </div>
                            </label>

                            {createForm.data.start_with_me && (
                                <div className="mt-4 grid gap-3 border-t border-warm-border pt-4 sm:grid-cols-2 dark:border-surface-border">
                                    <div>
                                        <label htmlFor="root-first" className="block text-xs font-medium uppercase tracking-wide text-ink-muted dark:text-stone-400">
                                            Confirm your first name *
                                        </label>
                                        <input
                                            id="root-first"
                                            type="text"
                                            required={createForm.data.start_with_me}
                                            value={createForm.data.root_first_name}
                                            onChange={(e) => createForm.setData('root_first_name', e.target.value)}
                                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                        />
                                        {createForm.errors.root_first_name && (
                                            <p className="mt-1 text-xs text-red-600">{createForm.errors.root_first_name}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label htmlFor="root-last" className="block text-xs font-medium uppercase tracking-wide text-ink-muted dark:text-stone-400">
                                            Confirm your surname
                                        </label>
                                        <input
                                            id="root-last"
                                            type="text"
                                            value={createForm.data.root_last_name}
                                            onChange={(e) => createForm.setData('root_last_name', e.target.value)}
                                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Link to Obeya Royal Lineage (Ugada -> Abah Ugada -> Obeya Abah) */}
                        <div className="rounded-xl border border-gold/40 bg-gold/5 p-4">
                            <label className="flex cursor-pointer items-start gap-3">
                                <input
                                    type="checkbox"
                                    checked={createForm.data.link_obeya_lineage}
                                    onChange={(e) => createForm.setData('link_obeya_lineage', e.target.checked)}
                                    className="mt-1 h-4 w-4 rounded border-gold text-forest"
                                />
                                <div>
                                    <span className="block text-sm font-medium text-ink dark:text-stone-100">
                                        Include Obeya Royal Roots (Ugada → Abah Ugada → Obeya Abah)
                                    </span>
                                    <span className="block text-xs text-ink-muted dark:text-stone-400">
                                        Automatically includes and links patriarch <strong>Ugada</strong> and <strong>Abah Ugada</strong> at the root of your new family tree.
                                    </span>
                                </div>
                            </label>

                            {createForm.data.link_obeya_lineage && (
                                <div className="mt-3 border-t border-gold/30 pt-3">
                                    <label htmlFor="obeya-conn" className="block text-xs font-medium uppercase tracking-wide text-ink-muted dark:text-stone-400">
                                        How does this branch connect?
                                    </label>
                                    <select
                                        id="obeya-conn"
                                        value={createForm.data.obeya_connection}
                                        onChange={(e) =>
                                            createForm.setData(
                                                'obeya_connection',
                                                e.target.value as 'sibling_of_sunday_obeya' | 'sibling_of_obeya_abah' | 'child_of_sunday_obeya'
                                            )
                                        }
                                        className="mt-1 min-h-[42px] w-full rounded-lg border border-warm-border bg-card px-3 text-sm dark:border-surface-border dark:bg-surface"
                                    >
                                        <option value="sibling_of_sunday_obeya">Sibling of Sunday Obeya (Child of Obeya Abah)</option>
                                        <option value="sibling_of_obeya_abah">Sibling of Obeya Abah (Child of Abah Ugada)</option>
                                        <option value="child_of_sunday_obeya">Child of Sunday Obeya</option>
                                    </select>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => setCreateOpen(false)}
                                className="inline-flex min-h-[44px] items-center rounded-lg border border-warm-border px-4 text-sm font-medium dark:border-surface-border"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={createForm.processing}
                                className="inline-flex min-h-[44px] items-center rounded-lg bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal"
                            >
                                {createForm.processing ? 'Creating…' : 'Create tree'}
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Restore Backup Modal */}
                <Modal
                    open={restoreOpen}
                    onClose={() => setRestoreOpen(false)}
                    title="Restore from a Lineage backup"
                    description="Upload a versioned JSON backup or full ZIP archive to restore into a new private tree."
                >
                    <form onSubmit={submitRestore} className="space-y-4">
                        <div>
                            <label htmlFor="backup-upload" className="block text-sm font-medium">
                                Backup file (.json or .zip)
                            </label>
                            <input
                                id="backup-upload"
                                type="file"
                                accept=".json,.zip,application/json,application/zip"
                                onChange={(e) => handleBackupFileChange(e.target.files?.[0] || null)}
                                className="mt-1.5 block w-full rounded-lg border border-warm-border bg-parchment p-2.5 text-sm dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>

                        {previewing && <p className="text-sm text-ink-muted">Validating backup file…</p>}

                        {previewResult && (
                            <div
                                className={`rounded-xl border p-4 text-sm ${
                                    previewResult.valid
                                        ? 'border-forest/30 bg-forest/5 dark:border-gold/40 dark:bg-gold/10'
                                        : 'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200'
                                }`}
                            >
                                <div className="flex items-center gap-2 font-medium">
                                    {previewResult.valid ? (
                                        <>
                                            <CheckCircle2 className="h-4 w-4 text-forest dark:text-gold" />
                                            Valid {previewResult.format.toUpperCase()} backup ready to restore
                                        </>
                                    ) : (
                                        <>
                                            <AlertCircle className="h-4 w-4 text-red-600" />
                                            Validation failed
                                        </>
                                    )}
                                </div>

                                {previewResult.valid && (
                                    <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                                        <div><dt className="text-ink-muted">People</dt><dd className="font-semibold">{previewResult.counts.people ?? 0}</dd></div>
                                        <div><dt className="text-ink-muted">Relationships</dt><dd className="font-semibold">{previewResult.counts.relationships ?? 0}</dd></div>
                                        <div><dt className="text-ink-muted">Life events</dt><dd className="font-semibold">{previewResult.counts.life_events ?? 0}</dd></div>
                                        <div><dt className="text-ink-muted">Stories</dt><dd className="font-semibold">{previewResult.counts.stories ?? 0}</dd></div>
                                        <div><dt className="text-ink-muted">Media items</dt><dd className="font-semibold">{previewResult.counts.media_items ?? 0}</dd></div>
                                    </dl>
                                )}

                                {previewResult.missing_files.length > 0 && (
                                    <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                                        Note: {previewResult.missing_files.length} referenced media files were not found in the archive. Metadata will still be preserved.
                                    </p>
                                )}

                                {previewResult.errors.length > 0 && (
                                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                                        {previewResult.errors.map((err, i) => (
                                            <li key={i}>{err}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        {previewResult?.valid && (
                            <div>
                                <label htmlFor="restore-tree-name" className="block text-sm font-medium">
                                    New tree name
                                </label>
                                <input
                                    id="restore-tree-name"
                                    type="text"
                                    required
                                    value={restoreName}
                                    onChange={(e) => setRestoreName(e.target.value)}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => setRestoreOpen(false)}
                                className="inline-flex min-h-[44px] items-center rounded-lg border border-warm-border px-4 text-sm font-medium dark:border-surface-border"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={!previewResult?.valid || restoring}
                                className="inline-flex min-h-[44px] items-center rounded-lg bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-50 dark:bg-gold dark:text-charcoal"
                            >
                                {restoring ? 'Restoring…' : 'Restore into new private tree'}
                            </button>
                        </div>
                    </form>
                </Modal>

                <FlashToast />
            </div>
        </>
    );
}

function TreeCard({ tree }: { tree: DashboardTreeSummary }) {
    return (
        <Link
            href={`/trees/${tree.id}/tree`}
            className="group flex flex-col justify-between rounded-2xl border border-warm-border bg-card p-5 transition hover:border-forest/50 hover:shadow-sm dark:border-surface-border dark:bg-surface dark:hover:border-gold/50"
        >
            <div>
                <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-ink group-hover:text-forest dark:text-stone-100 dark:group-hover:text-gold">
                        {tree.name}
                    </h3>
                    <span className="shrink-0 rounded-full border border-warm-border bg-parchment px-2.5 py-0.5 text-xs font-medium text-ink-muted dark:border-surface-border dark:bg-charcoal dark:text-stone-300">
                        {roleLabel(tree.role)}
                    </span>
                </div>
                {tree.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-ink-muted dark:text-stone-400">
                        {tree.description}
                    </p>
                )}
                {tree.owner_name && (
                    <p className="mt-2 text-xs text-ink-muted dark:text-stone-400">
                        Owned by {tree.owner_name}
                    </p>
                )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-warm-border/70 pt-3.5 text-xs text-ink-muted dark:border-surface-border dark:text-stone-400">
                <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {tree.people_count} {tree.people_count === 1 ? 'person' : 'people'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                        {tree.visibility === 'link_only' ? (
                            <Link2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                        ) : (
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {tree.visibility === 'link_only' ? 'Link enabled' : 'Private'}
                    </span>
                </div>
                <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatRelativeDate(tree.updated_at)}
                    <ArrowRight className="ml-1 h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
            </div>
        </Link>
    );
}
