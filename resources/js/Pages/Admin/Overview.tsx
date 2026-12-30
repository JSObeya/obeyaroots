import { Head, Link } from '@inertiajs/react';
import { Users, Trees, UserCheck, HardDrive, Link2, ShieldAlert, ArrowRight } from 'lucide-react';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types/lineage';

interface OverviewProps extends SharedPageProps {
    metrics: {
        total_users: number;
        superadmin_users: number;
        suspended_users: number;
        total_trees: number;
        link_enabled_trees: number;
        total_people: number;
        total_events: number;
        total_stories: number;
        total_media: number;
        storage_bytes: number;
    };
    recentUsers: Array<{
        id: number;
        name: string;
        email: string;
        is_superadmin: boolean;
        suspended_at: string | null;
        owned_trees_count: number;
        created_at: string | null;
    }>;
    recentTrees: Array<{
        id: number;
        name: string;
        owner_name: string | null;
        owner_email: string | null;
        visibility: string;
        people_count: number;
        media_count: number;
        updated_at: string | null;
    }>;
    recentLogs: Array<{
        id: number;
        admin_name: string;
        action: string;
        summary: string;
        ip_address: string | null;
        created_at: string | null;
    }>;
}

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function Overview({ metrics, recentUsers, recentTrees, recentLogs }: OverviewProps) {
    return (
        <>
            <Head title="Superadmin Overview" />
            <AdminLayout activeTab="overview">
                <div>
                    <h1 className="font-display text-3xl font-semibold">Platform Overview</h1>
                    <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                        System-wide health, account governance, and family tree metadata. Private stories and media stay protected.
                    </p>
                </div>

                {/* Metrics Grid */}
                <section aria-label="Platform metrics" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <MetricCard
                        icon={Users}
                        label="Registered Users"
                        value={String(metrics.total_users)}
                        sub={`${metrics.superadmin_users} superadmin · ${metrics.suspended_users} suspended`}
                    />
                    <MetricCard
                        icon={Trees}
                        label="Family Trees"
                        value={String(metrics.total_trees)}
                        sub={`${metrics.link_enabled_trees} with guest link enabled`}
                    />
                    <MetricCard
                        icon={UserCheck}
                        label="Archive Records"
                        value={String(metrics.total_people)}
                        sub={`${metrics.total_events} events · ${metrics.total_stories} stories`}
                    />
                    <MetricCard
                        icon={HardDrive}
                        label="Private Media Storage"
                        value={formatBytes(metrics.storage_bytes)}
                        sub={`${metrics.total_media} uploaded items`}
                    />
                </section>

                <div className="mt-8 grid gap-6 lg:grid-cols-2">
                    {/* Recent Users */}
                    <section className="rounded-2xl border border-warm-border bg-card p-5 dark:border-surface-border dark:bg-surface">
                        <div className="flex items-center justify-between">
                            <h2 className="font-display text-lg font-semibold">Recent Accounts</h2>
                            <Link href="/admin/users" className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline dark:text-gold">
                                Manage users <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                        <ul className="mt-4 divide-y divide-warm-border/70 dark:divide-surface-border">
                            {recentUsers.map((u) => (
                                <li key={u.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                                    <div className="min-w-0">
                                        <p className="truncate font-medium">{u.name}</p>
                                        <p className="truncate text-xs text-ink-muted dark:text-stone-400">{u.email}</p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5 text-xs">
                                        {u.is_superadmin && (
                                            <span className="rounded-full bg-gold/20 px-2 py-0.5 font-medium text-gold">Superadmin</span>
                                        )}
                                        {u.suspended_at && (
                                            <span className="rounded-full bg-red-100 px-2 py-0.5 font-medium text-red-700 dark:bg-red-950 dark:text-red-300">Suspended</span>
                                        )}
                                        <span className="text-ink-muted">{u.owned_trees_count} trees</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>

                    {/* Recent Trees */}
                    <section className="rounded-2xl border border-warm-border bg-card p-5 dark:border-surface-border dark:bg-surface">
                        <div className="flex items-center justify-between">
                            <h2 className="font-display text-lg font-semibold">Recently Updated Trees</h2>
                            <Link href="/admin/trees" className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline dark:text-gold">
                                Manage trees <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                        <ul className="mt-4 divide-y divide-warm-border/70 dark:divide-surface-border">
                            {recentTrees.map((t) => (
                                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                                    <div className="min-w-0">
                                        <p className="truncate font-medium">{t.name}</p>
                                        <p className="truncate text-xs text-ink-muted dark:text-stone-400">
                                            Owner: {t.owner_name} ({t.owner_email})
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2 text-xs text-ink-muted">
                                        {t.visibility === 'link_only' && <Link2 className="h-3.5 w-3.5 text-gold" />}
                                        <span>{t.people_count} people</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>

                {/* Recent Audit Logs */}
                <section className="mt-6 rounded-2xl border border-warm-border bg-card p-5 dark:border-surface-border dark:bg-surface">
                    <div className="flex items-center justify-between">
                        <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold">
                            <ShieldAlert className="h-4 w-4 text-forest dark:text-gold" />
                            Recent Superadmin Activity
                        </h2>
                        <Link href="/admin/audit-logs" className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline dark:text-gold">
                            Full audit log <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    {recentLogs.length === 0 ? (
                        <p className="mt-4 text-sm text-ink-muted">No administrative actions recorded yet.</p>
                    ) : (
                        <ul className="mt-4 divide-y divide-warm-border/70 text-sm dark:divide-surface-border">
                            {recentLogs.map((log) => (
                                <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                                    <div>
                                        <span className="font-medium">{log.admin_name}</span>{' '}
                                        <span className="text-ink-muted dark:text-stone-300">— {log.summary}</span>
                                    </div>
                                    <span className="font-mono text-xs text-ink-muted">
                                        {log.created_at ? new Date(log.created_at).toLocaleString() : ''}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </AdminLayout>
        </>
    );
}

function MetricCard({
    icon: Icon,
    label,
    value,
    sub,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
    sub: string;
}) {
    return (
        <div className="rounded-xl border border-warm-border bg-card p-5 dark:border-surface-border dark:bg-surface">
            <div className="flex items-center justify-between text-ink-muted dark:text-stone-400">
                <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
                <Icon className="h-4 w-4 text-forest dark:text-gold" aria-hidden="true" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
            <p className="mt-1 text-xs text-ink-muted dark:text-stone-400">{sub}</p>
        </div>
    );
}
