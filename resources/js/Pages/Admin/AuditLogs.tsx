import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Download, Search, ScrollText, X } from 'lucide-react';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types/lineage';

interface AuditRow {
    id: number;
    category: string;
    admin_name: string;
    admin_email: string | null;
    action: string;
    target_type: string | null;
    target_id: number | null;
    summary: string;
    ip_address: string | null;
    user_agent: string | null;
    created_at: string | null;
}

interface Paginated<T> {
    data: T[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    total: number;
}

interface AuditLogsProps extends SharedPageProps {
    logs: Paginated<AuditRow>;
    categoryCounts: Record<string, number>;
    totalAllCount: number;
    filters: {
        q: string;
        category: string;
        date_from: string;
        date_to: string;
    };
}

const CATEGORIES: Array<{ key: string; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'auth', label: 'Auth' },
    { key: 'genealogy', label: 'Genealogy' },
    { key: 'tree', label: 'Trees' },
    { key: 'admin', label: 'Admin' },
    { key: 'content', label: 'Content' },
    { key: 'account', label: 'Account' },
];

function categoryBadgeClass(category: string): string {
    switch (category) {
        case 'auth':
            return 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300';
        case 'genealogy':
            return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
        case 'tree':
            return 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300';
        case 'content':
            return 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300';
        case 'account':
            return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300';
        default:
            return 'bg-gold/20 text-amber-900 dark:text-gold';
    }
}

export default function AuditLogs({ logs, categoryCounts, totalAllCount, filters }: AuditLogsProps) {
    const [search, setSearch] = useState(filters.q);
    const [category, setCategory] = useState(filters.category);
    const [dateFrom, setDateFrom] = useState(filters.date_from);
    const [dateTo, setDateTo] = useState(filters.date_to);

    const navigateWith = (next: Partial<typeof filters>) => {
        const merged = {
            q: next.q ?? search,
            category: next.category ?? category,
            date_from: next.date_from ?? dateFrom,
            date_to: next.date_to ?? dateTo,
        };
        router.get('/admin/audit-logs', merged, { preserveState: true, replace: true });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        navigateWith({});
    };

    const handleClear = () => {
        setSearch('');
        setCategory('all');
        setDateFrom('');
        setDateTo('');
        router.get('/admin/audit-logs', {}, { preserveState: true, replace: true });
    };

    const exportParams = new URLSearchParams();
    if (search) exportParams.set('q', search);
    if (category && category !== 'all') exportParams.set('category', category);
    if (dateFrom) exportParams.set('date_from', dateFrom);
    if (dateTo) exportParams.set('date_to', dateTo);
    const exportHref = `/admin/audit-logs/export${exportParams.toString() ? `?${exportParams.toString()}` : ''}`;

    const hasActiveFilters = Boolean(search || (category && category !== 'all') || dateFrom || dateTo);

    return (
        <>
            <Head title="Superadmin — System Audit Trail" />
            <AdminLayout activeTab="audit-logs">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-semibold">System Audit Trail ({logs.total})</h1>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Immutable record of logins, family tree & genealogy edits, content updates, and superadmin governance actions.
                        </p>
                    </div>
                    <a
                        href={exportHref}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-warm-border bg-card px-4 text-sm font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface dark:hover:bg-charcoal"
                    >
                        <Download className="h-4 w-4" /> Export CSV
                    </a>
                </div>

                {/* Category filter pills */}
                <div className="mt-5 flex flex-wrap gap-2">
                    {CATEGORIES.map((cat) => {
                        const count = cat.key === 'all' ? totalAllCount : (categoryCounts[cat.key] ?? 0);
                        const active = category === cat.key;
                        return (
                            <button
                                key={cat.key}
                                type="button"
                                onClick={() => {
                                    setCategory(cat.key);
                                    navigateWith({ category: cat.key });
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                                    active
                                        ? 'border-forest bg-forest text-white dark:border-gold dark:bg-gold dark:text-charcoal'
                                        : 'border-warm-border bg-card text-ink-muted hover:text-ink dark:border-surface-border dark:bg-surface dark:text-stone-300'
                                }`}
                            >
                                <span>{cat.label}</span>
                                <span className={`rounded-full px-1.5 py-0.2 text-[11px] ${active ? 'bg-white/20' : 'bg-parchment dark:bg-charcoal'}`}>
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Search & date range filters */}
                <form
                    onSubmit={handleSubmit}
                    className="mt-4 flex flex-wrap items-end gap-3 rounded-xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface"
                >
                    <div className="relative min-w-[220px] flex-1">
                        <label htmlFor="audit-search" className="mb-1 block text-xs font-medium text-ink-muted">Search</label>
                        <Search className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-ink-muted" />
                        <input
                            id="audit-search"
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Actor, email, action, summary, or IP…"
                            className="min-h-[42px] w-full rounded-lg border border-warm-border bg-parchment pr-3 pl-9 text-sm dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                    <div>
                        <label htmlFor="audit-from" className="mb-1 block text-xs font-medium text-ink-muted">From</label>
                        <input
                            id="audit-from"
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="min-h-[42px] rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                    <div>
                        <label htmlFor="audit-to" className="mb-1 block text-xs font-medium text-ink-muted">To</label>
                        <input
                            id="audit-to"
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="min-h-[42px] rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                    <button
                        type="submit"
                        className="min-h-[42px] rounded-lg bg-forest px-4 text-sm font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                    >
                        Apply
                    </button>
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-warm-border px-3 text-sm text-ink-muted hover:text-ink dark:border-surface-border"
                        >
                            <X className="h-4 w-4" /> Clear
                        </button>
                    )}
                </form>

                {logs.data.length === 0 ? (
                    <div className="mt-6 rounded-2xl border border-dashed border-warm-border bg-card/60 p-12 text-center dark:border-surface-border dark:bg-surface/60">
                        <ScrollText className="mx-auto h-9 w-9 text-ink-muted/60" />
                        <p className="mt-3 text-sm text-ink-muted">
                            {hasActiveFilters ? 'No audit events match your current filters.' : 'No audit events have been recorded yet.'}
                        </p>
                    </div>
                ) : (
                    <div className="mt-5 overflow-x-auto rounded-2xl border border-warm-border bg-card dark:border-surface-border dark:bg-surface">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-warm-border bg-parchment/70 text-xs text-ink-muted uppercase dark:border-surface-border dark:bg-charcoal/70">
                                <tr>
                                    <th className="px-4 py-3">Timestamp</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">Actor</th>
                                    <th className="px-4 py-3">Action</th>
                                    <th className="px-4 py-3">Summary</th>
                                    <th className="px-4 py-3">IP</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-warm-border/70 dark:divide-surface-border">
                                {logs.data.map((log) => (
                                    <tr key={log.id}>
                                        <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-ink-muted">
                                            {log.created_at ? new Date(log.created_at).toLocaleString() : '—'}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${categoryBadgeClass(log.category)}`}>
                                                {log.category}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-medium">{log.admin_name}</p>
                                            {log.admin_email && <p className="text-xs text-ink-muted">{log.admin_email}</p>}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className="rounded bg-parchment px-2 py-0.5 font-mono text-xs dark:bg-charcoal">
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-ink-muted dark:text-stone-300">{log.summary}</td>
                                        <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-ink-muted">{log.ip_address || '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {logs.links.length > 3 && (
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                        {logs.links.map((link, i) => (
                            <Link
                                key={i}
                                href={link.url || '#'}
                                preserveScroll
                                className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs ${
                                    link.active
                                        ? 'border-forest bg-forest text-white dark:border-gold dark:bg-gold dark:text-charcoal'
                                        : 'border-warm-border bg-card text-ink-muted dark:border-surface-border dark:bg-surface'
                                } ${!link.url ? 'pointer-events-none opacity-40' : ''}`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </AdminLayout>
        </>
    );
}
