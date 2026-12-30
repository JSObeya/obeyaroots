import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <>
            <Head title="Create account" />
            <AuthLayout title="Join Obeya Family Roots" subtitle="Create your account to view and contribute to the Obeya Royal Family archive.">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-ink dark:text-stone-200">
                            Full name
                        </label>
                        <input
                            id="name"
                            type="text"
                            required
                            autoComplete="name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 text-base text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-100"
                        />
                        {errors.name && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name}</p>}
                    </div>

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
                        <label htmlFor="password" className="block text-sm font-medium text-ink dark:text-stone-200">
                            Password
                        </label>
                        <div className="relative mt-1.5">
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                autoComplete="new-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment py-2 pr-12 pl-3.5 text-base text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-100"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-ink-muted hover:text-ink dark:text-stone-400 dark:hover:text-stone-100"
                            >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                        {errors.password && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.password}</p>}
                    </div>

                    <div>
                        <label htmlFor="password_confirmation" className="block text-sm font-medium text-ink dark:text-stone-200">
                            Confirm password
                        </label>
                        <div className="relative mt-1.5">
                            <input
                                id="password_confirmation"
                                type={showConfirm ? 'text' : 'password'}
                                required
                                autoComplete="new-password"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                className="block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment py-2 pr-12 pl-3.5 text-base text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-100"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirm((v) => !v)}
                                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-ink-muted hover:text-ink dark:text-stone-400 dark:hover:text-stone-100"
                            >
                                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-gradient-to-r from-[#4A1D7A] to-forest px-4 text-base font-medium text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 dark:from-gold dark:to-[#C9A255] dark:text-charcoal"
                    >
                        {processing ? 'Creating account…' : 'Create account'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-ink-muted dark:text-stone-400">
                    Already have an account?{' '}
                    <Link href="/login" className="font-medium text-forest hover:underline dark:text-gold">
                        Sign in
                    </Link>
                </p>
            </AuthLayout>
        </>
    );
}
