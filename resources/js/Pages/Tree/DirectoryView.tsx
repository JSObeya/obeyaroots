import React, { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import { Search, ArrowUpDown, Printer, Users, Layers, Heart, Calendar } from 'lucide-react';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import type { DirectoryStats, PersonNode, WorkspacePageProps } from '@/types/lineage';

interface DirectoryViewProps extends WorkspacePageProps {
    people: PersonNode[];
    stats: DirectoryStats;
}

type SortField = 'name' | 'birth_year' | 'generation' | 'branch';

export default function DirectoryView({
    tree,
    accessibleTrees,
    guestMode,
    shareToken,
    initialPersonId,
    people,
}: DirectoryViewProps) {
    const [selectedPersonId, setSelectedPersonId] = useState<number | null>(initialPersonId);
    const [query, setQuery] = useState('');
    const [branchFilter, setBranchFilter] = useState('all');
    const [livingFilter, setLivingFilter] = useState('all');
    const [sortField, setSortField] = useState<SortField>('name');
    const [sortAsc, setSortAsc] = useState(true);

    const isFiltered = query.trim() !== '' || branchFilter !== 'all' || livingFilter !== 'all';

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return people
            .filter((p) => {
                if (branchFilter !== 'all' && p.branch !== branchFilter) return false;
                if (livingFilter === 'living' && p.is_living !== true) return false;
                if (livingFilter === 'deceased' && p.is_living !== false) return false;
                if (livingFilter === 'unknown' && p.is_living !== null) return false;
                if (q) {
                    const haystack = [
                        p.full_name,
                        p.maiden_name,
                        p.preferred_name,
                        p.birth_place,
                        p.occupation,
                    ]
                        .filter(Boolean)
                        .join(' ')
                        .toLowerCase();
                    if (!haystack.includes(q)) return false;
                }
                return true;
            })
            .sort((a, b) => {
                let cmp = 0;
                if (sortField === 'name') cmp = a.full_name.localeCompare(b.full_name);
                else if (sortField === 'birth_year') cmp = (a.birth_year ?? 9999) - (b.birth_year ?? 9999);
                else if (sortField === 'generation') cmp = a.generation - b.generation;
                else if (sortField === 'branch') cmp = a.branch.localeCompare(b.branch);
                return sortAsc ? cmp : -cmp;
            });
    }, [people, query, branchFilter, livingFilter, sortField, sortAsc]);

    // Compute live statistics reflecting active filters (excluding unknown values from rankings)
    const computedStats = useMemo(() => {
        const gens = new Set(filtered.map((p) => p.generation));
        const living = filtered.filter((p) => p.is_living === true).length;
        const years = filtered.map((p) => p.birth_year).filter((y): y is number => y !== null);
        const earliest = years.length > 0 ? Math.min(...years) : null;

        const surnames = new Map<string, number>();
        const places = new Map<string, number>();
        for (const p of filtered) {
            if (p.is_masked) continue;
            [p.last_name, p.maiden_name].forEach((s) => {
                const clean = s?.trim();
                if (clean && clean.toLowerCase() !== 'unknown') {
                    surnames.set(clean, (surnames.get(clean) || 0) + 1);
                }
            });
            const place = p.birth_place?.trim();
            if (place && place.toLowerCase() !== 'unknown') {
                places.set(place, (places.get(place) || 0) + 1);
            }
        }

        const topSurnames = Array.from(surnames.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
        const topPlaces = Array.from(places.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        return {
            total: filtered.length,
            generations: gens.size,
            living,
            earliest,
            topSurnames,
            topPlaces,
        };
    }, [filtered]);

    const toggleSort = (field: SortField) => {
        if (sortField === field) setSortAsc((v) => !v);
        else {
            setSortField(field);
            setSortAsc(true);
        }
    };

    const allPeopleOptions = useMemo(() => people.map((p) => ({ id: p.id, full_name: p.full_name })), [people]);

    return (
        <>
            <Head title={`${tree.name} — Directory`} />
            <WorkspaceLayout
                tree={tree}
                accessibleTrees={accessibleTrees}
                activeTab="directory"
                guestMode={guestMode}
                shareToken={shareToken}
                initialPersonId={initialPersonId}
                allPeople={allPeopleOptions}
                selectedPersonId={selectedPersonId}
                onSelectPerson={setSelectedPersonId}
            >
                <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <h1 className="font-display text-2xl font-semibold sm:text-3xl">Directory & Heritage Statistics</h1>
                            <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                                {isFiltered
                                    ? `Showing filtered totals (${filtered.length} of ${people.length} people).`
                                    : `Showing totals for the full family tree (${people.length} people).`}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="no-print inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-warm-border bg-card px-3.5 text-sm font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface"
                        >
                            <Printer className="h-4 w-4" /> Print directory
                        </button>
                    </div>

                    {/* Heritage Stats Strip */}
                    <section aria-label="Heritage statistics" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <StatCard icon={Users} label="Members" value={String(computedStats.total)} sub={isFiltered ? 'Filtered' : 'All records'} />
                        <StatCard icon={Layers} label="Generations spanned" value={String(computedStats.generations)} sub={isFiltered ? 'Filtered' : 'Across tree'} />
                        <StatCard icon={Heart} label="Living members" value={String(computedStats.living)} sub="Explicitly recorded" />
                        <StatCard icon={Calendar} label="Earliest birth year" value={computedStats.earliest ? String(computedStats.earliest) : '—'} sub="Known dates" />
                    </section>

                    {(computedStats.topSurnames.length > 0 || computedStats.topPlaces.length > 0) && (
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                            {computedStats.topSurnames.length > 0 && (
                                <div className="rounded-xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface">
                                    <h2 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Common surnames</h2>
                                    <div className="mt-2.5 flex flex-wrap gap-2">
                                        {computedStats.topSurnames.map(([name, count]) => (
                                            <span key={name} className="rounded-full bg-parchment px-3 py-1 text-xs font-medium dark:bg-charcoal">
                                                {name} <span className="text-ink-muted">({count})</span>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {computedStats.topPlaces.length > 0 && (
                                <div className="rounded-xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface">
                                    <h2 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Common birthplaces</h2>
                                    <div className="mt-2.5 flex flex-wrap gap-2">
                                        {computedStats.topPlaces.map(([place, count]) => (
                                            <span key={place} className="rounded-full bg-parchment px-3 py-1 text-xs font-medium dark:bg-charcoal">
                                                {place} <span className="text-ink-muted">({count})</span>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Search & Filters */}
                    <div className="no-print mt-6 grid gap-3 rounded-xl border border-warm-border bg-card p-4 sm:grid-cols-3 dark:border-surface-border dark:bg-surface">
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-ink-muted" />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Filter by name, maiden name, place…"
                                aria-label="Filter directory"
                                className="min-h-[40px] w-full rounded-lg border border-warm-border bg-parchment pr-3 pl-9 text-sm dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                        <select
                            aria-label="Filter by branch"
                            value={branchFilter}
                            onChange={(e) => setBranchFilter(e.target.value)}
                            className="min-h-[40px] rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                        >
                            <option value="all">All branches</option>
                            <option value="root">Root</option>
                            <option value="paternal">Paternal</option>
                            <option value="maternal">Maternal</option>
                            <option value="other">Other</option>
                        </select>
                        <select
                            aria-label="Filter by living status"
                            value={livingFilter}
                            onChange={(e) => setLivingFilter(e.target.value)}
                            className="min-h-[40px] rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                        >
                            <option value="all">All statuses</option>
                            <option value="living">Living</option>
                            <option value="deceased">Deceased</option>
                            <option value="unknown">Status unknown</option>
                        </select>
                    </div>

                    {/* Desktop Sortable Table */}
                    <div className="mt-5 hidden overflow-hidden rounded-2xl border border-warm-border bg-card md:block dark:border-surface-border dark:bg-surface">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-warm-border bg-parchment/70 text-xs text-ink-muted uppercase dark:border-surface-border dark:bg-charcoal/70 dark:text-stone-400">
                                <tr>
                                    <th className="px-4 py-3">
                                        <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 font-semibold">
                                            Name <ArrowUpDown className="h-3.5 w-3.5" />
                                        </button>
                                    </th>
                                    <th className="px-4 py-3">
                                        <button type="button" onClick={() => toggleSort('birth_year')} className="inline-flex items-center gap-1 font-semibold">
                                            Lifespan <ArrowUpDown className="h-3.5 w-3.5" />
                                        </button>
                                    </th>
                                    <th className="px-4 py-3">Birthplace</th>
                                    <th className="px-4 py-3">
                                        <button type="button" onClick={() => toggleSort('branch')} className="inline-flex items-center gap-1 font-semibold">
                                            Branch <ArrowUpDown className="h-3.5 w-3.5" />
                                        </button>
                                    </th>
                                    <th className="px-4 py-3">
                                        <button type="button" onClick={() => toggleSort('generation')} className="inline-flex items-center gap-1 font-semibold">
                                            Gen <ArrowUpDown className="h-3.5 w-3.5" />
                                        </button>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-warm-border/70 dark:divide-surface-border">
                                {filtered.map((p) => (
                                    <tr
                                        key={p.id}
                                        onClick={() => setSelectedPersonId(p.id)}
                                        className="cursor-pointer transition hover:bg-parchment/60 dark:hover:bg-charcoal/60"
                                    >
                                        <td className="px-4 py-3">
                                            <button type="button" className="text-left font-medium text-ink hover:text-forest dark:text-stone-100 dark:hover:text-gold">
                                                {p.full_name}
                                            </button>
                                            {p.maiden_name && <span className="ml-1.5 text-xs text-ink-muted">(née {p.maiden_name})</span>}
                                        </td>
                                        <td className="px-4 py-3 text-ink-muted dark:text-stone-300">{p.lifespan}</td>
                                        <td className="px-4 py-3 text-ink-muted dark:text-stone-400">{p.birth_place || '—'}</td>
                                        <td className="px-4 py-3 capitalize text-ink-muted dark:text-stone-400">{p.branch}</td>
                                        <td className="px-4 py-3 font-mono text-xs text-ink-muted">{p.generation}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="mt-5 space-y-3 md:hidden">
                        {filtered.map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => setSelectedPersonId(p.id)}
                                className="print-break-avoid flex w-full items-center gap-3 rounded-xl border border-warm-border bg-card p-3.5 text-left dark:border-surface-border dark:bg-surface"
                            >
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-parchment font-display text-sm font-semibold text-forest dark:bg-charcoal dark:text-gold">
                                    {p.initials}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium">{p.full_name}</p>
                                    <p className="truncate text-xs text-ink-muted dark:text-stone-400">
                                        {p.lifespan}
                                        {p.birth_place ? ` · ${p.birth_place}` : ''}
                                    </p>
                                </div>
                                <span className="rounded bg-parchment px-2 py-0.5 text-[11px] capitalize text-ink-muted dark:bg-charcoal">
                                    {p.branch}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </WorkspaceLayout>
        </>
    );
}

function StatCard({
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
        <div className="rounded-xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface">
            <div className="flex items-center justify-between text-ink-muted dark:text-stone-400">
                <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
                <Icon className="h-4 w-4 text-forest dark:text-gold" aria-hidden="true" />
            </div>
            <p className="mt-2 font-display text-2xl font-semibold text-ink dark:text-stone-100">{value}</p>
            <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">{sub}</p>
        </div>
    );
}
