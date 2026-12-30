import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Popup, Tooltip, useMap } from 'react-leaflet';
import type { MapBirthplaceComparison, MapConfig, MapLocationItem, MapMigrationPath } from '@/types/lineage';

interface MigrationLeafletMapProps {
    markers: MapLocationItem[];
    migrationPaths: MapMigrationPath[];
    birthplaceComparisons: MapBirthplaceComparison[];
    showMigrations: boolean;
    showComparisons: boolean;
    mapConfig: MapConfig;
    isDark: boolean;
    focusCoords: [number, number] | null;
    onSelectPerson: (personId: number) => void;
    onTileError: () => void;
}

function MapPanController({ focusCoords }: { focusCoords: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
        if (focusCoords) {
            map.flyTo(focusCoords, 7, { duration: 0.7 });
        }
    }, [focusCoords, map]);
    return null;
}

interface MarkerCluster {
    key: string;
    lat: number;
    lng: number;
    items: MapLocationItem[];
}

export default function MigrationLeafletMap({
    markers,
    migrationPaths,
    birthplaceComparisons,
    showMigrations,
    showComparisons,
    mapConfig,
    isDark,
    focusCoords,
    onSelectPerson,
    onTileError,
}: MigrationLeafletMapProps) {
    // Lightweight proximity clustering (groups events within ~0.15 deg)
    const clusters = useMemo<MarkerCluster[]>(() => {
        const groups = new Map<string, MarkerCluster>();
        for (const m of markers) {
            if (m.latitude === null || m.longitude === null) continue;
            const key = `${Math.round(m.latitude * 6) / 6},${Math.round(m.longitude * 6) / 6}`;
            const existing = groups.get(key);
            if (existing) {
                existing.items.push(m);
            } else {
                groups.set(key, { key, lat: m.latitude, lng: m.longitude, items: [m] });
            }
        }
        return Array.from(groups.values());
    }, [markers]);

    const initialCenter = useMemo<[number, number]>(() => {
        if (clusters.length > 0) {
            const lat = clusters.reduce((s, c) => s + c.lat, 0) / clusters.length;
            const lng = clusters.reduce((s, c) => s + c.lng, 0) / clusters.length;
            return [lat, lng];
        }
        return [25, 10];
    }, []);

    const tileUrl = isDark ? mapConfig.darkUrl : mapConfig.lightUrl;

    return (
        <MapContainer
            center={initialCenter}
            zoom={clusters.length > 0 ? 3 : 2}
            scrollWheelZoom
            className="h-full w-full"
        >
            <TileLayer
                key={tileUrl}
                url={tileUrl}
                attribution={mapConfig.attribution}
                eventHandlers={{ tileerror: onTileError }}
            />
            <MapPanController focusCoords={focusCoords} />

            {/* Chronological directional migration paths (solid forest/gold) */}
            {showMigrations &&
                migrationPaths.map((path) => (
                    <Polyline
                        key={path.id}
                        positions={path.points.map((pt) => [pt.lat, pt.lng] as [number, number])}
                        pathOptions={{
                            color: isDark ? '#B8924A' : '#2A4738',
                            weight: 3,
                            opacity: 0.85,
                        }}
                    >
                        <Tooltip sticky>
                            <div className="text-xs">
                                <strong>{path.person_name} — Migration journey</strong>
                                <div className="mt-0.5">
                                    {path.points.map((pt) => `${pt.label}${pt.year ? ` (${pt.year})` : ''}`).join(' → ')}
                                </div>
                            </div>
                        </Tooltip>
                    </Polyline>
                ))}

            {/* Parent-to-child birthplace comparisons (distinct dashed style, labeled as comparisons) */}
            {showComparisons &&
                birthplaceComparisons.map((cmp) => (
                    <Polyline
                        key={cmp.id}
                        positions={[
                            [cmp.from.lat, cmp.from.lng],
                            [cmp.to.lat, cmp.to.lng],
                        ]}
                        pathOptions={{
                            color: '#B8924A',
                            weight: 2,
                            dashArray: '6 8',
                            opacity: 0.7,
                        }}
                    >
                        <Tooltip sticky>
                            <div className="text-xs">
                                <strong>Birthplace comparison (not a documented journey)</strong>
                                <div>
                                    {cmp.parent_name} ({cmp.from.label}) → {cmp.child_name} ({cmp.to.label})
                                </div>
                            </div>
                        </Tooltip>
                    </Polyline>
                ))}

            {/* Clustered Markers */}
            {clusters.map((cluster) => {
                const count = cluster.items.length;
                const radius = count > 1 ? Math.min(18, 9 + count * 1.5) : 8;
                return (
                    <CircleMarker
                        key={cluster.key}
                        center={[cluster.lat, cluster.lng]}
                        radius={radius}
                        pathOptions={{
                            color: isDark ? '#FAF8F5' : '#FFFFFF',
                            weight: 2,
                            fillColor: count > 1 ? '#B8924A' : '#2A4738',
                            fillOpacity: 0.9,
                        }}
                    >
                        <Tooltip direction="top" offset={[0, -6]}>
                            <span className="text-xs font-medium">
                                {cluster.items[0].location} {count > 1 ? `(${count} records)` : ''}
                            </span>
                        </Tooltip>
                        <Popup maxWidth={280}>
                            <div className="max-h-56 space-y-2 overflow-y-auto p-0.5 text-xs text-ink">
                                <p className="font-semibold text-forest">{cluster.items[0].location}</p>
                                {cluster.items.map((item) => (
                                    <div key={item.id} className="border-t border-warm-border pt-1.5">
                                        <button
                                            type="button"
                                            onClick={() => onSelectPerson(item.person_id)}
                                            className="font-semibold text-forest underline hover:text-forest-hover"
                                        >
                                            {item.person_name}
                                        </button>
                                        <p className="text-[11px] text-ink-muted">
                                            {item.title} · {item.display_date}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </Popup>
                    </CircleMarker>
                );
            })}
        </MapContainer>
    );
}
