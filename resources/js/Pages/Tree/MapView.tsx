import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { Globe, MapPin, AlertTriangle, Lock } from 'lucide-react';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import { useTheme } from '@/hooks/useTheme';
import type { MapPayload, SharedPageProps, WorkspacePageProps } from '@/types/lineage';

const MigrationLeafletMap = lazy(() => import('@/components/map/MigrationLeafletMap'));

interface MapViewProps extends WorkspacePageProps {
    mapData: MapPayload;
    generations: number[];
}

export default function MapView({
    tree,
    accessibleTrees,
    guestMode,
    shareToken,
    initialPersonId,
    mapData,
    generations,
}: MapViewProps) {
    const { mapConfig } = usePage<SharedPageProps>().props;
    const { theme } = useTheme();

    const [selectedPersonId, setSelectedPersonId] = useState<number | null>(initialPersonId);
    const [genFilter, setGenFilter] = useState('all');
    const [branchFilter, setBranchFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [showMigrations, setShowMigrations] = useState(true);
    const [showComparisons, setShowComparisons] = useState(true);
    const [tileFailed, setTileFailed] = useState(false);
    const [focusCoords, setFocusCoords] = useState<[number, number] | null>(null);

    const filteredLocations = useMemo(() => {
        return mapData.locations_list.filter((loc) => {
            if (genFilter !== 'all' && loc.generation !== Number(genFilter)) return false;
            if (branchFilter !== 'all' && loc.branch !== branchFilter) return false;
            if (typeFilter !== 'all' && loc.event_type !== typeFilter) return false;
            return true;
        });
    }, [mapData.locations_list, genFilter, branchFilter, typeFilter]);

    const filteredMarkers = useMemo(
        () => filteredLocations.filter((l) => l.has_coordinates),
        [filteredLocations]
    );

    const filteredMigrations = useMemo(() => {
        return mapData.migration_paths.filter((p) => {
            if (genFilter !== 'all' && p.generation !== Number(genFilter)) return false;
            if (branchFilter !== 'all' && p.branch !== branchFilter) return false;
            return true;
        });
    }, [mapData.migration_paths, genFilter, branchFilter]);

    const filteredComparisons = useMemo(() => {
        return mapData.birthplace_comparisons.filter((c) => {
            if (genFilter !== 'all' && c.generation !== Number(genFilter)) return false;
            if (branchFilter !== 'all' && c.branch !== branchFilter) return false;
            return true;
        });
    }, [mapData.birthplace_comparisons, genFilter, branchFilter]);

    return (
        <>
            <Head title={`${tree.name} — Migration Map`} />
            <WorkspaceLayout
                tree={tree}
                accessibleTrees={accessibleTrees}
                activeTab="map"
                guestMode={guestMode}
                shareToken={shareToken}
                initialPersonId={initialPersonId}
                selectedPersonId={selectedPersonId}
                onSelectPerson={setSelectedPersonId}
            >
                <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                        <div>
                            <h1 className="font-display text-2xl font-semibold sm:text-3xl">World Migration Map</h1>
                            <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                                Trace documented migration journeys and compare generational birthplaces across the world.
                            </p>
                        </div>
                    </div>

                    {mapData.guest_restricted ? (
                        <div className="mt-8 rounded-2xl border border-warm-border bg-card p-10 text-center dark:border-surface-border dark:bg-surface">
                            <Lock className="mx-auto h-8 w-8 text-gold" />
                            <h2 className="mt-3 font-display text-xl font-semibold">Precise locations are hidden for guests</h2>
                            <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted dark:text-stone-400">
                                Geographic coordinates and location histories are only available to invited family members.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Filters & Legend */}
                            <div className="mt-5 flex flex-wrap items-end justify-between gap-4 rounded-xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface">
                                <div className="grid flex-1 gap-3 sm:grid-cols-3">
                                    <div>
                                        <label htmlFor="map-gen" className="block text-xs font-medium text-ink-muted">Generation</label>
                                        <select
                                            id="map-gen"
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
                                        <label htmlFor="map-branch" className="block text-xs font-medium text-ink-muted">Branch</label>
                                        <select
                                            id="map-branch"
                                            value={branchFilter}
                                            onChange={(e) => setBranchFilter(e.target.value)}
                                            className="mt-1 min-h-[40px] w-full rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                                        >
                                            <option value="all">All branches</option>
                                            <option value="root">Root</option>
                                            <option value="paternal">Paternal</option>
                                            <option value="maternal">Maternal</option>
                                            <option value="other">Other</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label htmlFor="map-type" className="block text-xs font-medium text-ink-muted">Event type</label>
                                        <select
                                            id="map-type"
                                            value={typeFilter}
                                            onChange={(e) => setTypeFilter(e.target.value)}
                                            className="mt-1 min-h-[40px] w-full rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                                        >
                                            <option value="all">All events</option>
                                            <option value="birth">Birthplaces</option>
                                            <option value="migration">Migrations</option>
                                            <option value="education">Education</option>
                                            <option value="career">Career</option>
                                            <option value="marriage">Marriage</option>
                                            <option value="military">Military</option>
                                            <option value="milestone">Milestone</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-4 text-xs">
                                    <label className="inline-flex cursor-pointer items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={showMigrations}
                                            onChange={(e) => setShowMigrations(e.target.checked)}
                                            className="h-4 w-4 rounded text-forest"
                                        />
                                        <span className="inline-block h-0.5 w-5 bg-forest dark:bg-gold" />
                                        Migration journeys ({filteredMigrations.length})
                                    </label>
                                    <label className="inline-flex cursor-pointer items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={showComparisons}
                                            onChange={(e) => setShowComparisons(e.target.checked)}
                                            className="h-4 w-4 rounded text-gold"
                                        />
                                        <span className="inline-block w-5 border-t-2 border-dashed border-gold" />
                                        Parent–child birthplace comparison ({filteredComparisons.length})
                                    </label>
                                </div>
                            </div>

                            {/* Split Map + Synchronized Location List */}
                            <div className="mt-5 grid gap-5 lg:grid-cols-3">
                                <div className="relative h-[460px] overflow-hidden rounded-2xl border border-warm-border bg-card lg:col-span-2 lg:h-[580px] dark:border-surface-border dark:bg-surface">
                                    {tileFailed && (
                                        <div className="absolute top-3 left-3 z-30 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 shadow">
                                            <AlertTriangle className="h-4 w-4 shrink-0" />
                                            Map tiles could not load. Use the synchronized location list to explore records.
                                        </div>
                                    )}
                                    <Suspense
                                        fallback={
                                            <div className="flex h-full items-center justify-center text-sm text-ink-muted">
                                                <Globe className="mr-2 h-4 w-4 animate-spin" /> Loading interactive map…
                                            </div>
                                        }
                                    >
                                        <MigrationLeafletMap
                                            markers={filteredMarkers}
                                            migrationPaths={filteredMigrations}
                                            birthplaceComparisons={filteredComparisons}
                                            showMigrations={showMigrations}
                                            showComparisons={showComparisons}
                                            mapConfig={mapConfig}
                                            isDark={theme === 'dark'}
                                            focusCoords={focusCoords}
                                            onSelectPerson={(id) => setSelectedPersonId(id)}
                                            onTileError={() => setTileFailed(true)}
                                        />
                                    </Suspense>
                                </div>

                                {/* Synchronized Location List (includes records without coordinates) */}
                                <aside
                                    aria-label="Recorded locations list"
                                    className="flex max-h-[580px] flex-col overflow-hidden rounded-2xl border border-warm-border bg-card dark:border-surface-border dark:bg-surface"
                                >
                                    <div className="border-b border-warm-border px-4 py-3 dark:border-surface-border">
                                        <h2 className="font-display text-base font-semibold">
                                            Locations ({filteredLocations.length})
                                        </h2>
                                        <p className="text-xs text-ink-muted dark:text-stone-400">
                                            {filteredMarkers.length} mapped · {filteredLocations.length - filteredMarkers.length} without coordinates
                                        </p>
                                    </div>
                                    <div className="flex-1 overflow-y-auto divide-y divide-warm-border/70 dark:divide-surface-border">
                                        {filteredLocations.length === 0 ? (
                                            <p className="p-6 text-center text-sm text-ink-muted">
                                                No locations match the current filters.
                                            </p>
                                        ) : (
                                            filteredLocations.map((loc) => (
                                                <div key={loc.id} className="p-3.5 text-sm">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedPersonId(loc.person_id)}
                                                            className="text-left font-medium text-ink hover:text-forest dark:text-stone-100 dark:hover:text-gold"
                                                        >
                                                            {loc.person_name}
                                                        </button>
                                                        <span className="shrink-0 rounded bg-parchment px-1.5 py-0.5 text-[11px] capitalize text-ink-muted dark:bg-charcoal">
                                                            {loc.event_type}
                                                        </span>
                                                    </div>
                                                    <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
                                                        {loc.location} · {loc.display_date}
                                                    </p>
                                                    <div className="mt-1.5 flex items-center gap-3">
                                                        {loc.has_coordinates && loc.latitude !== null && loc.longitude !== null ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => setFocusCoords([loc.latitude!, loc.longitude!])}
                                                                className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline dark:text-gold"
                                                            >
                                                                <MapPin className="h-3 w-3" /> Focus on map
                                                            </button>
                                                        ) : (
                                                            <span className="text-[11px] text-amber-700 dark:text-amber-400">
                                                                Missing coordinates (list only)
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </aside>
                            </div>
                        </>
                    )}
                </div>
            </WorkspaceLayout>
        </>
    );
}
