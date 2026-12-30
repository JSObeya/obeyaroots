import React from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Shield,
    LayoutDashboard,
    Users,
    Trees,
    FileEdit,
    Newspaper,
    Megaphone,
    ScrollText,
    ArrowLeft,
    LogOut,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { FlashToast } from '@/components/ui/FlashToast';
import type { SharedPageProps } from '@/types/lineage';

export type AdminTab = 'overview' | 'users' | 'trees' | 'pages' | 'blog' | 'announcements' | 'audit-logs';

interface AdminLayoutProps {
    activeTab: AdminTab;
    children: React.ReactNode;
}

const ADMIN_NAV: Array<{ key: AdminTab; label: string; href: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'overview', label: 'Overview', href: '/admin', icon: LayoutDashboard },
    { key: 'users', label: 'Users', href: '/admin/users', icon: Users },
    { key: 'trees', label: 'Family Trees', href: '/admin/trees', icon: Trees },
    { key: 'pages', label: 'Site Pages', href: '/admin/pages', icon: FileEdit },
    { key: 'blog', label: 'Blog', href: '/admin/blog', icon: Newspaper },
    { key: 'announcements', label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
    { key: 'audit-logs', label: 'Audit Log', href: '/admin/audit-logs', icon: ScrollText },
];

export function AdminLayout({ activeTab, children }: AdminLayoutProps) {
    const { auth } = usePage<SharedPageProps>().props;

    return (
        <div className="min-h-screen bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
            <header className="sticky top-0 z-30 border-b border-warm-border bg-card/95 backdrop-blur dark:border-surface-border dark:bg-surface/95">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <Link href="/admin" className="inline-flex items-center gap-2.5">
                            <img
                                src="/images/obeya-logo.png"
                                alt="Obeya Family Roots"
                                className="h-10 w-10 rounded-lg border border-gold/40 bg-white object-contain p-0.5"
                            />
                            <div>
                                <span className="block font-display text-lg font-semibold leading-none">Obeya Family Roots</span>
                                <span className="block text-[11px] text-ink-muted dark:text-stone-400">Superadmin Console</span>
                            </div>
                        </Link>
                    </div>

                    <nav aria-label="Superadmin navigation" className="hidden items-center gap-1 md:flex">
                        {ADMIN_NAV.map(({ key, label, href, icon: Icon }) => {
                            const active = activeTab === key;
                            return (
                                <Link
                                    key={key}
                                    href={href}
                                    aria-current={active ? 'page' : undefined}
                                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition ${
                                        active
                                            ? 'bg-forest/12 text-forest dark:bg-gold/15 dark:text-gold'
                                            : 'text-ink-muted hover:bg-parchment hover:text-ink dark:text-stone-400 dark:hover:bg-charcoal dark:hover:text-stone-100'
                                    }`}
                                >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                    {label}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-2">
                        <Link
                            href="/dashboard"
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-warm-border bg-card px-3 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface dark:hover:bg-charcoal"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">My Trees</span>
                        </Link>
                        <ThemeToggle />
                        <button
                            type="button"
                            onClick={() => router.post('/logout')}
                            aria-label="Sign out"
                            title={`Sign out (${auth.user?.email})`}
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-parchment hover:text-ink dark:text-stone-400 dark:hover:bg-charcoal"
                        >
                            <LogOut className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Mobile Admin Sub-nav */}
                <nav aria-label="Mobile admin navigation" className="flex overflow-x-auto border-t border-warm-border px-2 py-1 md:hidden dark:border-surface-border">
                    {ADMIN_NAV.map(({ key, label, href, icon: Icon }) => {
                        const active = activeTab === key;
                        return (
                            <Link
                                key={key}
                                href={href}
                                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium ${
                                    active
                                        ? 'bg-forest/12 text-forest dark:bg-gold/15 dark:text-gold'
                                        : 'text-ink-muted dark:text-stone-400'
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                {label}
                            </Link>
                        );
                    })}
                </nav>
            </header>

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
            <FlashToast />
        </div>
    );
}
