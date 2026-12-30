import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import { AuthLayout } from '@/layouts/AuthLayout';

interface ResetPasswordProps {
    token: string;
    email: string;
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const { data, setData, post, processing, errors } = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/reset-password');
    };

    return (
        <>
            <Head title="Choose a new password" />
            <AuthLayout title="Choose a new password" subtitle="Set a fresh password for your Lineage account.">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-ink dark:text-stone-200">
                            Email address
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 text-base text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-100"
                        />
                        {errors.email && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email}</p>}
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-sm font-medium text-ink dark:text-stone-200">
                            New password
                        </label>
                        <input
                            id="password"
                            type="password"
                            required
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 text-base text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-100"
                        />
                        {errors.password && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.password}</p>}
                    </div>

                    <div>
                        <label htmlFor="password_confirmation" className="block text-sm font-medium text-ink dark:text-stone-200">
                            Confirm new password
                        </label>
                        <input
                            id="password_confirmation"
                            type="password"
                            required
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 text-base text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-100"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-forest px-4 text-base font-medium text-white transition hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover"
                    >
                        {processing ? 'Updating password…' : 'Update password'}
                    </button>
                </form>
            </AuthLayout>
        </>
    );
}
