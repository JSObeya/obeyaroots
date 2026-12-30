import React, { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { Megaphone, Sparkles, AlertTriangle, X, Bell, CheckCheck } from 'lucide-react';
import type { ActiveAnnouncement, SharedPageProps } from '@/types/lineage';

export function AnnouncementBanner() {
    const { announcements, auth } = usePage<SharedPageProps>().props;
    const [dismissedIds, setDismissedIds] = useState<number[]>([]);

    const items = (announcements?.active || []).filter((a) => !dismissedIds.includes(a.id) && !a.is_read);
    const top = items[0];

    if (!top) return null;

    const styles =
        top.priority === 'urgent'
            ? 'bg-red-700 text-white border-red-800'
            : top.priority === 'celebration'
              ? 'bg-gradient-to-r from-[#4A1D7A] via-[#6B2D9E] to-[#9A742B] text-white border-gold/40'
              : 'bg-forest text-white border-forest-hover';

    const Icon = top.priority === 'urgent' ? AlertTriangle : top.priority === 'celebration' ? Sparkles : Megaphone;

    const dismiss = () => {
        setDismissedIds((prev) => [...prev, top.id]);
        if (auth.user) {
            router.post(`/announcements/${top.id}/read`, {}, { preserveScroll: true, preserveState: true });
        }
    };

    return (
        <div role="region" aria-label="Family announcement" className={`no-print border-b px-4 py-2.5 text-sm ${styles}`}>
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                    <p className="truncate sm:whitespace-normal">
                        <strong className="font-semibold">{top.title}:</strong>{' '}
                        <span className="opacity-95">{top.message}</span>
                    </p>
                </div>
                <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Dismiss announcement"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/10 hover:bg-white/20"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}

export function AnnouncementBell() {
    const { announcements } = usePage<SharedPageProps>().props;
    const [open, setOpen] = useState(false);

    const active: ActiveAnnouncement[] = announcements?.active || [];
    const unread = announcements?.unread_count || 0;

    const markRead = (id: number) => {
        router.post(`/announcements/${id}/read`, {}, { preserveScroll: true, preserveState: true });
    };

    const markAll = () => {
        router.post('/announcements/read-all', {}, { preserveScroll: true, preserveState: true });
    };

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-label={`Announcements (${unread} unread)`}
                aria-expanded={open}
                className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-warm-border bg-card text-ink transition hover:bg-parchment dark:border-surface-border dark:bg-surface dark:text-stone-100 dark:hover:bg-charcoal"
            >
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow">
                        {unread}
                    </span>
                )}
            </button>

            {open && (
                <>
                    <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
                    <div className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-warm-border bg-card shadow-2xl dark:border-surface-border dark:bg-surface">
                        <div className="flex items-center justify-between border-b border-warm-border px-4 py-3 dark:border-surface-border">
                            <span className="font-display text-sm font-semibold">Family Announcements</span>
                            {unread > 0 && (
                                <button
                                    type="button"
                                    onClick={markAll}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline dark:text-gold"
                                >
                                    <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                                </button>
                            )}
                        </div>
                        <div className="max-h-80 overflow-y-auto divide-y divide-warm-border/70 dark:divide-surface-border">
                            {active.length === 0 ? (
                                <p className="px-4 py-6 text-center text-xs text-ink-muted">
                                    No active family announcements right now.
                                </p>
                            ) : (
                                active.map((a) => (
                                    <div
                                        key={a.id}
                                        className={`p-3.5 text-xs ${
                                            !a.is_read ? 'bg-gold/10 dark:bg-gold/10' : ''
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="font-semibold text-ink dark:text-stone-100">{a.title}</p>
                                            <span className="shrink-0 rounded-full bg-parchment px-2 py-0.5 text-[10px] capitalize text-ink-muted dark:bg-charcoal">
                                                {a.priority}
                                            </span>
                                        </div>
                                        <p className="mt-1 whitespace-pre-line text-ink-muted dark:text-stone-300">
                                            {a.message}
                                        </p>
                                        {!a.is_read && (
                                            <button
                                                type="button"
                                                onClick={() => markRead(a.id)}
                                                className="mt-2 font-medium text-forest hover:underline dark:text-gold"
                                            >
                                                Mark as read
                                            </button>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
