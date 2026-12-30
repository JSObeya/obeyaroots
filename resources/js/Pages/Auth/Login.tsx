import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { AuthLayout } from '@/layouts/AuthLayout';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <>
            <Head title="Sign in" />
            <AuthLayout title="Sign in to Obeya Family Roots" subtitle="Open the Obeya Royal Family tree and heritage archive.">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-ink dark:text-stone-200">
                            Email address
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            autoComplete="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 text-base text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-100"
                        />
                        {errors.email && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email}</p>}
                    </div>

                    <div>
                        <div className="flex items-center justify-between">
                            <label htmlFor="password" className="block text-sm font-medium text-ink dark:text-stone-200">
                                Password
                            </label>
                            <Link
                                href="/forgot-password"
                                className="text-sm font-medium text-forest hover:underline dark:text-gold"
                            >
                                Forgot password?
                            </Link>
                        </div>
                        <input
                            id="password"
                            type="password"
                            required
                            autoComplete="current-password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 text-base text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-100"
                        />
                        {errors.password && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.password}</p>}
                    </div>

                    <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-ink-muted dark:text-stone-300">
                        <input
                            type="checkbox"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                            className="h-4 w-4 rounded border-warm-border text-forest focus:ring-forest dark:border-surface-border"
                        />
                        Keep me signed in on this device
                    </label>

                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-forest px-4 text-base font-medium text-white transition hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover"
                    >
                        {processing ? 'Signing in…' : 'Sign in'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-ink-muted dark:text-stone-400">
                    New to Lineage?{' '}
                    <Link href="/register" className="font-medium text-forest hover:underline dark:text-gold">
                        Create an account
                    </Link>
                </p>
            </AuthLayout>
        </>
    );
}
