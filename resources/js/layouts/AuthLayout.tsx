import React from 'react';
import { Link } from '@inertiajs/react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { FlashToast } from '@/components/ui/FlashToast';

interface AuthLayoutProps {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
    return (
        <div className="flex min-h-screen flex-col bg-gradient-to-br from-parchment via-parchment to-[#F2E9F7] text-ink dark:from-charcoal dark:via-charcoal dark:to-[#1D1526] dark:text-stone-100">
            <header className="flex items-center justify-between border-b border-warm-border/80 bg-card/80 px-6 py-3.5 backdrop-blur dark:border-surface-border dark:bg-surface/80">
                <Link href="/" className="inline-flex items-center gap-2.5">
                    <img
                        src="/images/obeya-logo.png"
                        alt="Obeya Family Roots"
                        className="h-10 w-10 rounded-lg border border-gold/40 bg-white object-contain p-0.5"
                    />
                    <span className="font-display text-xl font-semibold tracking-tight">Obeya Family Roots</span>
                </Link>
                <ThemeToggle />
            </header>

            <main className="flex flex-1 items-center justify-center px-4 py-10">
                <div className="w-full max-w-md overflow-hidden rounded-2xl border border-gold/30 bg-card shadow-lg dark:border-gold/25 dark:bg-surface">
                    {/* Top royal accent bar */}
                    <div className="h-1.5 w-full bg-gradient-to-r from-[#4A1D7A] via-gold to-forest" />

                    <div className="p-7 sm:p-8">
                        {/* Centered Logo on Login / Auth Card */}
                        <div className="mb-5 flex flex-col items-center text-center">
                            <Link
                                href="/"
                                className="inline-flex h-24 w-24 items-center justify-center rounded-2xl border border-gold/40 bg-white p-2 shadow-sm transition hover:scale-[1.02]"
                            >
                                <img
                                    src="/images/obeya-logo.png"
                                    alt="Obeya Family Roots Royal Crest"
                                    className="h-full w-full object-contain"
                                />
                            </Link>
                            <h1 className="mt-4 font-display text-2xl font-semibold text-ink dark:text-stone-100">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="mt-1.5 text-sm text-ink-muted dark:text-stone-400">{subtitle}</p>
                            )}
                        </div>

                        <div>{children}</div>
                    </div>
                </div>
            </main>
            <FlashToast />
        </div>
    );
}
