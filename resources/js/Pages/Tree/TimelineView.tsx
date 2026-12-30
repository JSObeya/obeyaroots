import React, { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import { Clock, MapPin, Printer } from 'lucide-react';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import type { TimelineEntry, WorkspacePageProps } from '@/types/lineage';

interface TimelineViewProps extends WorkspacePageProps {
    timeline: {
        dated: TimelineEntry[];
        undated: TimelineEntry[];
    };
    generations: number[];
}

const EVENT_LABELS: Record<string, string> = {
    birth: 'Birth',
    education: 'Education',
    marriage: 'Marriage',
    migration: 'Migration',
    career: 'Career',
    military: 'Military',
    death: 'Passing',
    milestone: 'Milestone',
};

export default function TimelineView({
    tree,
    accessibleTrees,
    guestMode,
    shareToken,
    initialPersonId,
    timeline,
    generations,
}: TimelineViewProps) {
    const [selectedPersonId, setSelectedPersonId] = useState<number | null>(initialPersonId);
    const [genFilter, setGenFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');

    const filterFn = (entry: TimelineEntry) => {
        if (genFilter !== 'all' && entry.generation !== Number(genFilter)) return false;
        if (typeFilter !== 'all' && entry.event_type !== typeFilter) return false;
        return true;
    };

    const dated = useMemo(() => timeline.dated.filter(filterFn), [timeline.dated, genFilter, typeFilter]);
    const undated = useMemo(() => timeline.undated.filter(filterFn), [timeline.undated, genFilter, typeFilter]);

    return (
        <>
            <Head title={`${tree.name} — Timeline`} />
            <WorkspaceLayout
                tree={tree}
                accessibleTrees={accessibleTrees}
                activeTab="timeline"
                guestMode={guestMode}
                shareToken={shareToken}
                initialPersonId={initialPersonId}
                selectedPersonId={selectedPersonId}
                onSelectPerson={setSelectedPersonId}
            >
                <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <h1 className="font-display text-2xl font-semibold sm:text-3xl">Family Timeline</h1>
                            <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                                Births, marriages, migrations, milestones, and life events in chronological order.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="no-print inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-warm-border bg-card px-3.5 text-sm font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface"
                        >
                            <Printer className="h-4 w-4" /> Print timeline
                        </button>
                    </div>

                    {/* Filters */}
                    <div className="no-print mt-5 grid gap-3 rounded-xl border border-warm-border bg-card p-4 sm:grid-cols-2 dark:border-surface-border dark:bg-surface">
                        <div>
                            <label htmlFor="tl-gen" className="block text-xs font-medium text-ink-muted">Generation</label>
                            <select
                                id="tl-gen"
                                value={genFilter}
                                onChange={(e) => setGenFilter(e.target.value)}
                                className="mt-1 min-h-[40px] w-full rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                            >
                                <option value="all">All generations</option>
                                {generations.map((g) => (
                                    <option key={g} value={g}>Generation {g}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tl-type" className="block text-xs font-medium text-ink-muted">Event type</label>
                            <select
                                id="tl-type"
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                className="mt-1 min-h-[40px] w-full rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                            >
                                <option value="all">All event types</option>
                                {Object.entries(EVENT_LABELS).map(([k, label]) => (
                                    <option key={k} value={k}>{label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Dated Timeline */}
                    {dated.length === 0 ? (
                        <div className="mt-8 rounded-2xl border border-dashed border-warm-border bg-card/60 p-10 text-center dark:border-surface-border dark:bg-surface/60">
                            <Clock className="mx-auto h-9 w-9 text-ink-muted/60" />
                            <h2 className="mt-3 font-display text-lg font-semibold">No dated events match</h2>
                            <p className="mt-1 text-sm text-ink-muted">Add birth dates, marriages, or life events to build your family chronology.</p>
                        </div>
                    ) : (
                        <ol className="relative mt-8 space-y-5 border-l-2 border-warm-border pl-6 dark:border-surface-border">
                            {dated.map((entry) => (
                                <li key={entry.id} className="print-break-avoid relative">
                                    <span
                                        aria-hidden="true"
                                        className={`absolute -left-[31px] top-4 h-3.5 w-3.5 rounded-full border-2 border-parchment dark:border-charcoal ${
                                            entry.event_type === 'marriage' || entry.event_type === 'milestone'
                                                ? 'bg-gold'
                                                : 'bg-forest dark:bg-gold'
                                        }`}
                                    />
                                    <article className="rounded-2xl border border-warm-border bg-card p-4 sm:p-5 dark:border-surface-border dark:bg-surface">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="font-mono text-xs font-semibold text-forest dark:text-gold">
                                                {entry.display_date}
                                            </span>
                                            <span className="rounded-full bg-parchment px-2.5 py-0.5 text-xs font-medium text-ink-muted dark:bg-charcoal dark:text-stone-300">
                                                {EVENT_LABELS[entry.event_type] || entry.event_type}
                                            </span>
                                        </div>
                                        <h2 className="mt-1.5 font-display text-lg font-semibold text-ink dark:text-stone-100">
                                            {entry.title}
                                        </h2>
                                        {entry.location && (
                                            <p className="mt-1 inline-flex items-center gap-1 text-xs text-ink-muted dark:text-stone-400">
                                                <MapPin className="h-3.5 w-3.5" /> {entry.location}
                                            </p>
                                        )}
                                        {entry.description && (
                                            <p className="mt-2 text-sm text-ink-muted dark:text-stone-300">{entry.description}</p>
                                        )}
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            {entry.people.map((person) => (
                                                <button
                                                    key={person.id}
                                                    type="button"
                                                    onClick={() => setSelectedPersonId(person.id)}
                                                    className="rounded-lg border border-warm-border bg-parchment px-2.5 py-1 text-xs font-medium text-forest hover:border-forest dark:border-surface-border dark:bg-charcoal dark:text-gold"
                                                >
                                                    {person.full_name}
                                                </button>
                                            ))}
                                        </div>
                                    </article>
                                </li>
                            ))}
                        </ol>
                    )}

                    {/* Undated Events Section */}
                    {undated.length > 0 && (
                        <section className="mt-12">
                            <h2 className="font-display text-xl font-semibold">Undated Records ({undated.length})</h2>
                            <p className="mt-1 text-xs text-ink-muted dark:text-stone-400">
                                Recorded events without a known year are kept separate so no sequence is invented.
                            </p>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                {undated.map((entry) => (
                                    <article
                                        key={entry.id}
                                        className="print-break-avoid rounded-xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <h3 className="font-display text-base font-semibold">{entry.title}</h3>
                                            <span className="rounded bg-parchment px-2 py-0.5 text-[11px] capitalize text-ink-muted dark:bg-charcoal">
                                                {EVENT_LABELS[entry.event_type] || entry.event_type}
                                            </span>
                                        </div>
                                        {entry.location && (
                                            <p className="mt-1 text-xs text-ink-muted">{entry.location}</p>
                                        )}
                                        <div className="mt-2.5 flex flex-wrap gap-2">
                                            {entry.people.map((person) => (
                                                <button
                                                    key={person.id}
                                                    type="button"
                                                    onClick={() => setSelectedPersonId(person.id)}
                                                    className="text-xs font-medium text-forest underline dark:text-gold"
                                                >
                                                    {person.full_name}
                                                </button>
                                            ))}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </WorkspaceLayout>
        </>
    );
}
