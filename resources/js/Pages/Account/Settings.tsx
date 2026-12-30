import React from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Trees, ShieldAlert } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { FlashToast } from '@/components/ui/FlashToast';
import type { SharedPageProps } from '@/types/lineage';

interface AccountSettingsProps extends SharedPageProps {
    ownedTreesCount: number;
}

export default function AccountSettings({ ownedTreesCount }: AccountSettingsProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const user = auth.user!;

    const profileForm = useForm({
        name: user.name,
        email: user.email,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const deleteForm = useForm({
        password: '',
    });

    const saveProfile = (e: React.FormEvent) => {
        e.preventDefault();
        profileForm.patch('/account');
    };

    const savePassword = (e: React.FormEvent) => {
        e.preventDefault();
        passwordForm.put('/account/password', {
            onSuccess: () => passwordForm.reset(),
        });
    };

    const deleteAccount = (e: React.FormEvent) => {
        e.preventDefault();
        deleteForm.delete('/account');
    };

    return (
        <>
            <Head title="Account settings" />
            <div className="min-h-screen bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
                <header className="border-b border-warm-border bg-card dark:border-surface-border dark:bg-surface">
                    <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
                        <div className="flex items-center gap-4">
                            <Link
                                href="/dashboard"
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-ink-muted hover:bg-parchment hover:text-ink dark:text-stone-300 dark:hover:bg-charcoal dark:hover:text-stone-100"
                            >
                                <ArrowLeft className="h-4 w-4" />
                                Dashboard
                            </Link>
                            <span className="inline-flex items-center gap-2 font-display text-lg font-semibold">
                                <Trees className="h-5 w-5 text-forest dark:text-gold" />
                                Account Settings
                            </span>
                        </div>
                        <ThemeToggle />
                    </div>
                </header>

                <main className="mx-auto max-w-2xl space-y-8 px-4 py-8 sm:px-6">
                    <section className="rounded-2xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                        <h1 className="font-display text-xl font-semibold">Profile information</h1>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Your login account is separate from people recorded inside family trees.
                        </p>
                        <form onSubmit={saveProfile} className="mt-5 space-y-4">
                            <div>
                                <label htmlFor="acc-name" className="block text-sm font-medium">Full name</label>
                                <input
                                    id="acc-name"
                                    type="text"
                                    required
                                    value={profileForm.data.name}
                                    onChange={(e) => profileForm.setData('name', e.target.value)}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                                />
                                {profileForm.errors.name && <p className="mt-1 text-sm text-red-600">{profileForm.errors.name}</p>}
                            </div>
                            <div>
                                <label htmlFor="acc-email" className="block text-sm font-medium">Email address</label>
                                <input
                                    id="acc-email"
                                    type="email"
                                    required
                                    value={profileForm.data.email}
                                    onChange={(e) => profileForm.setData('email', e.target.value)}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                                />
                                {profileForm.errors.email && <p className="mt-1 text-sm text-red-600">{profileForm.errors.email}</p>}
                            </div>
                            <button
                                type="submit"
                                disabled={profileForm.processing}
                                className="inline-flex min-h-[44px] items-center rounded-lg bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal"
                            >
                                {profileForm.processing ? 'Saving…' : 'Save profile'}
                            </button>
                        </form>
                    </section>

                    <section className="rounded-2xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                        <h2 className="font-display text-xl font-semibold">Change password</h2>
                        <form onSubmit={savePassword} className="mt-5 space-y-4">
                            <div>
                                <label htmlFor="cur-pw" className="block text-sm font-medium">Current password</label>
                                <input
                                    id="cur-pw"
                                    type="password"
                                    required
                                    value={passwordForm.data.current_password}
                                    onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                                />
                                {passwordForm.errors.current_password && <p className="mt-1 text-sm text-red-600">{passwordForm.errors.current_password}</p>}
                            </div>
                            <div>
                                <label htmlFor="new-pw" className="block text-sm font-medium">New password</label>
                                <input
                                    id="new-pw"
                                    type="password"
                                    required
                                    value={passwordForm.data.password}
                                    onChange={(e) => passwordForm.setData('password', e.target.value)}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                                />
                                {passwordForm.errors.password && <p className="mt-1 text-sm text-red-600">{passwordForm.errors.password}</p>}
                            </div>
                            <div>
                                <label htmlFor="conf-pw" className="block text-sm font-medium">Confirm new password</label>
                                <input
                                    id="conf-pw"
                                    type="password"
                                    required
                                    value={passwordForm.data.password_confirmation}
                                    onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={passwordForm.processing}
                                className="inline-flex min-h-[44px] items-center rounded-lg bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal"
                            >
                                {passwordForm.processing ? 'Updating…' : 'Update password'}
                            </button>
                        </form>
                    </section>

                    <section className="rounded-2xl border border-red-200 bg-card p-6 dark:border-red-900/60 dark:bg-surface">
                        <div className="flex items-start gap-3">
                            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                            <div>
                                <h2 className="font-display text-xl font-semibold text-red-700 dark:text-red-400">Delete account</h2>
                                <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                                    To protect your family’s archive from accidental loss, you must export and delete any owned family trees before deleting your account.
                                </p>
                            </div>
                        </div>

                        {ownedTreesCount > 0 ? (
                            <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                                You currently own <strong>{ownedTreesCount}</strong> family {ownedTreesCount === 1 ? 'tree' : 'trees'}. Export backups and remove owned trees from their settings first.
                            </p>
                        ) : (
                            <form onSubmit={deleteAccount} className="mt-4 space-y-4">
                                <div>
                                    <label htmlFor="del-pw" className="block text-sm font-medium">Confirm password to delete account</label>
                                    <input
                                        id="del-pw"
                                        type="password"
                                        required
                                        value={deleteForm.data.password}
                                        onChange={(e) => deleteForm.setData('password', e.target.value)}
                                        className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal"
                                    />
                                    {deleteForm.errors.password && <p className="mt-1 text-sm text-red-600">{deleteForm.errors.password}</p>}
                                    {(deleteForm.errors as Record<string, string>).delete_account && (
                                        <p className="mt-1 text-sm text-red-600">{(deleteForm.errors as Record<string, string>).delete_account}</p>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    disabled={deleteForm.processing}
                                    className="inline-flex min-h-[44px] items-center rounded-lg bg-red-600 px-5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                                >
                                    {deleteForm.processing ? 'Deleting…' : 'Permanently delete account'}
                                </button>
                            </form>
                        )}
                    </section>
                </main>
                <FlashToast />
            </div>
        </>
    );
}
