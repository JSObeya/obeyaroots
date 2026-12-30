import { Head, Link } from '@inertiajs/react';
import { ScrollText } from 'lucide-react';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types/lineage';

interface AuditRow {
    id: number;
    admin_name: string;
    admin_email: string | null;
    action: string;
    target_type: string | null;
    target_id: number | null;
    summary: string;
    ip_address: string | null;
    created_at: string | null;
}

interface Paginated<T> {
    data: T[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    total: number;
}

interface AuditLogsProps extends SharedPageProps {
    logs: Paginated<AuditRow>;
}

export default function AuditLogs({ logs }: AuditLogsProps) {
    return (
        <>
            <Head title="Superadmin — Audit Log" />
            <AdminLayout activeTab="audit-logs">
                <div>
                    <h1 className="font-display text-3xl font-semibold">Admin Audit Log ({logs.total})</h1>
                    <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                        Immutable record of all superadmin governance actions.
                    </p>
                </div>

                {logs.data.length === 0 ? (
                    <div className="mt-6 rounded-2xl border border-dashed border-warm-border bg-card/60 p-12 text-center dark:border-surface-border dark:bg-surface/60">
                        <ScrollText className="mx-auto h-9 w-9 text-ink-muted/60" />
                        <p className="mt-3 text-sm text-ink-muted">No administrative actions have been logged yet.</p>
                    </div>
                ) : (
                    <div className="mt-6 overflow-x-auto rounded-2xl border border-warm-border bg-card dark:border-surface-border dark:bg-surface">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-warm-border bg-parchment/70 text-xs text-ink-muted uppercase dark:border-surface-border dark:bg-charcoal/70">
                                <tr>
                                    <th className="px-4 py-3">Timestamp</th>
                                    <th className="px-4 py-3">Admin</th>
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
                                        <td className="px-4 py-3">
                                            <p className="font-medium">{log.admin_name}</p>
                                            {log.admin_email && <p className="text-xs text-ink-muted">{log.admin_email}</p>}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded bg-parchment px-2 py-0.5 font-mono text-xs dark:bg-charcoal">
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-ink-muted dark:text-stone-300">{log.summary}</td>
                                        <td className="px-4 py-3 font-mono text-xs text-ink-muted">{log.ip_address || '—'}</td>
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
