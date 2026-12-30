import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { AuthLayout } from '@/layouts/AuthLayout';

export default function ForgotPassword() {
    const { data, setData, post, processing, errors } = useForm({ email: '' });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/forgot-password');
    };

    return (
        <>
            <Head title="Reset password" />
            <AuthLayout
                title="Reset your password"
                subtitle="Enter the email address on your account and we will send a reset link."
            >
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

                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-forest px-4 text-base font-medium text-white transition hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover"
                    >
                        {processing ? 'Sending link…' : 'Send password reset link'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-ink-muted dark:text-stone-400">
                    <Link href="/login" className="font-medium text-forest hover:underline dark:text-gold">
                        Back to sign in
                    </Link>
                </p>
            </AuthLayout>
        </>
    );
}
