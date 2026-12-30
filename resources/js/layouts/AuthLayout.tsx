import React from 'react';
import { Link } from '@inertiajs/react';
import { Trees } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { FlashToast } from '@/components/ui/FlashToast';

interface AuthLayoutProps {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
    return (
        <div className="flex min-h-screen flex-col bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
            <header className="flex items-center justify-between border-b border-warm-border/80 px-6 py-4 dark:border-surface-border">
                <Link href="/" className="inline-flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest text-white dark:bg-gold dark:text-charcoal">
                        <Trees className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-xl font-semibold tracking-tight">Lineage</span>
                </Link>
                <ThemeToggle />
            </header>

            <main className="flex flex-1 items-center justify-center px-4 py-12">
                <div className="w-full max-w-md rounded-2xl border border-warm-border bg-card p-8 shadow-sm dark:border-surface-border dark:bg-surface">
                    <h1 className="font-display text-2xl font-semibold text-ink dark:text-stone-100">{title}</h1>
                    {subtitle && (
                        <p className="mt-1.5 text-sm text-ink-muted dark:text-stone-400">{subtitle}</p>
                    )}
                    <div className="mt-6">{children}</div>
                </div>
            </main>
            <FlashToast />
        </div>
    );
}
