import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);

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
                        <div className="relative mt-1.5">
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                autoComplete="current-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment py-2 pr-12 pl-3.5 text-base text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-100"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                title={showPassword ? 'Hide password' : 'Show password'}
                                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-ink-muted transition hover:text-ink dark:text-stone-400 dark:hover:text-stone-100"
                            >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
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
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#4A1D7A] to-forest px-4 text-base font-medium text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 dark:from-gold dark:to-[#C9A255] dark:text-charcoal"
                    >
                        {processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                        {processing ? 'Signing in…' : 'Sign in'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-ink-muted dark:text-stone-400">
                    New to Obeya Family Roots?{' '}
                    <Link href="/register" className="font-medium text-forest hover:underline dark:text-gold">
                        Create an account
                    </Link>
                </p>
            </AuthLayout>
        </>
    );
}
