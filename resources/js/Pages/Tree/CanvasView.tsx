import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import {
    ZoomIn,
    ZoomOut,
    Maximize2,
    Crosshair,
    Focus,
    XCircle,
    List,
    GitFork,
    UserPlus,
    ChevronDown,
    ChevronRight,
    Printer,
    Camera,
} from 'lucide-react';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import { PersonFormModal } from '@/components/workspace/PersonFormModal';
import type { PersonNode, RelationshipEdge, SharedPageProps, WorkspacePageProps } from '@/types/lineage';

interface CanvasViewProps extends WorkspacePageProps {
    people: PersonNode[];
    relationships: RelationshipEdge[];
}

const CARD_W = 224;
const CARD_H = 108;
const SPOUSE_GAP = 26;
const UNIT_GAP = 48;
const GEN_GAP = 172;
const PADDING = 80;

interface PositionedNode {
    person: PersonNode;
    x: number;
    y: number;
}

export default function CanvasView({
    tree,
    accessibleTrees,
    guestMode,
    shareToken,
    initialPersonId,
    people,
    relationships,
}: CanvasViewProps) {
    const { flash } = usePage<SharedPageProps>().props;
    const containerRef = useRef<HTMLDivElement>(null);

    const [selectedPersonId, setSelectedPersonId] = useState<number | null>(initialPersonId);
    const [focusedPersonId, setFocusedPersonId] = useState<number | null>(null);
    const [collapsedIds, setCollapsedIds] = useState<Set<number>>(new Set());
    const [viewMode, setViewMode] = useState<'canvas' | 'list'>('canvas');
    const [addFirstOpen, setAddFirstOpen] = useState(false);

    // Pan & Zoom state
    const [scale, setScale] = useState(0.92);
    const [offset, setOffset] = useState({ x: 40, y: 40 });
    const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
        active: false,
        startX: 0,
        startY: 0,
        origX: 0,
        origY: 0,
    });
    const pinchRef = useRef<{ distance: number; scale: number } | null>(null);

    // Build adjacency maps
    const { parentsOf, childrenOf, spousesOf } = useMemo(() => {
        const pOf = new Map<number, number[]>();
        const cOf = new Map<number, number[]>();
        const sOf = new Map<number, number[]>();

        for (const r of relationships) {
            if (r.type === 'parent_child') {
                cOf.set(r.person_id, [...(cOf.get(r.person_id) || []), r.related_person_id]);
                pOf.set(r.related_person_id, [...(pOf.get(r.related_person_id) || []), r.person_id]);
            } else if (r.type === 'spouse') {
                sOf.set(r.person_id, [...(sOf.get(r.person_id) || []), r.related_person_id]);
                sOf.set(r.related_person_id, [...(sOf.get(r.related_person_id) || []), r.person_id]);
            }
        }
        return { parentsOf: pOf, childrenOf: cOf, spousesOf: sOf };
    }, [relationships]);

    // Compute hidden descendants when branches are collapsed
    const hiddenIds = useMemo(() => {
        const hidden = new Set<number>();
        const hideDescendants = (parentId: number) => {
            const kids = childrenOf.get(parentId) || [];
            for (const kid of kids) {
                // Only hide if ALL parents of kid are collapsed or hidden
                const kidParents = parentsOf.get(kid) || [];
                const allBlocked = kidParents.every((pid) => collapsedIds.has(pid) || hidden.has(pid));
                if (allBlocked && !hidden.has(kid)) {
                    hidden.add(kid);
                    hideDescendants(kid);
                }
            }
        };
        collapsedIds.forEach((id) => hideDescendants(id));
        return hidden;
    }, [collapsedIds, childrenOf, parentsOf]);

    // Compute focused lineage (ancestors + descendants + direct spouses of focused person)
    const focusedLineageIds = useMemo(() => {
        if (!focusedPersonId) return null;
        const set = new Set<number>([focusedPersonId]);
        for (const sp of spousesOf.get(focusedPersonId) || []) {
            set.add(sp);
        }

        // Walk ancestors
        const upQueue = [focusedPersonId];
        while (upQueue.length > 0) {
            const cur = upQueue.shift()!;
            for (const p of parentsOf.get(cur) || []) {
                if (!set.has(p)) {
                    set.add(p);
                    upQueue.push(p);
                }
            }
        }

        // Walk descendants
        const downQueue = [focusedPersonId];
        while (downQueue.length > 0) {
            const cur = downQueue.shift()!;
            for (const c of childrenOf.get(cur) || []) {
                if (!set.has(c)) {
                    set.add(c);
                    downQueue.push(c);
                }
            }
        }
        return set;
    }, [focusedPersonId, parentsOf, childrenOf, spousesOf]);

    // Deterministic non-overlapping generational layout grouping spouses horizontally
    const layout = useMemo(() => {
        const visiblePeople = people.filter((p) => !hiddenIds.has(p.id));
        if (visiblePeople.length === 0) {
            return { nodes: [] as PositionedNode[], nodeMap: new Map<number, PositionedNode>(), width: 800, height: 500 };
        }

        const genNumbers = Array.from(new Set(visiblePeople.map((p) => p.generation))).sort((a, b) => a - b);
        const genIndexMap = new Map<number, number>();
        genNumbers.forEach((g, idx) => genIndexMap.set(g, idx));

        const nodeMap = new Map<number, PositionedNode>();
        const FAMILY_GAP = 110;
        const rows: Array<{ gen: number; groups: PersonNode[][][] }> = [];

        for (const gen of genNumbers) {
            const rowPeople = visiblePeople.filter((p) => p.generation === gen);
            const rowSet = new Set(rowPeople.map((p) => p.id));
            const placed = new Set<number>();

            // Sort row people by parent average X (if parents already laid out), then birth year, then ID
            rowPeople.sort((a, b) => {
                const aParents = (parentsOf.get(a.id) || []).map((id) => nodeMap.get(id)?.x).filter((x): x is number => x !== undefined);
                const bParents = (parentsOf.get(b.id) || []).map((id) => nodeMap.get(id)?.x).filter((x): x is number => x !== undefined);
                if (aParents.length && bParents.length) {
                    const avgA = aParents.reduce((s, v) => s + v, 0) / aParents.length;
                    const avgB = bParents.reduce((s, v) => s + v, 0) / bParents.length;
                    if (Math.abs(avgA - avgB) > 1) return avgA - avgB;
                }
                return (a.birth_year ?? 9999) - (b.birth_year ?? 9999) || a.id - b.id;
            });

            // Group spouses in the same generation into horizontal partner units, tagged by parent group
            const unitsWithGroup: Array<{ unit: PersonNode[]; groupKey: string; parentAvgX: number }> = [];
            for (const person of rowPeople) {
                if (placed.has(person.id)) continue;
                const unit: PersonNode[] = [person];
                placed.add(person.id);

                const spouses = (spousesOf.get(person.id) || [])
                    .filter((sid) => rowSet.has(sid) && !placed.has(sid))
                    .map((sid) => rowPeople.find((p) => p.id === sid)!)
                    .filter(Boolean);

                for (const sp of spouses) {
                    unit.push(sp);
                    placed.add(sp.id);
                }

                // Determine sibling group key from the member(s) in this unit who have parents in the tree
                const parentIds = Array.from(
                    new Set(unit.flatMap((m) => parentsOf.get(m.id) || []))
                ).sort((a, b) => a - b);

                const parentXs = parentIds
                    .map((id) => nodeMap.get(id)?.x)
                    .filter((x): x is number => x !== undefined);
                const parentAvgX = parentXs.length
                    ? parentXs.reduce((s, v) => s + v, 0) / parentXs.length
                    : Number.MAX_SAFE_INTEGER;
                const groupKey = parentIds.length > 0 ? parentIds.join('-') : `unlinked-${person.id}`;

                unitsWithGroup.push({ unit, groupKey, parentAvgX });
            }

            // Group contiguous sibling units by their parent(s) so brothers & sisters ALWAYS stay side-by-side
            const groupMap = new Map<string, { parentAvgX: number; units: PersonNode[][] }>();
            for (const item of unitsWithGroup) {
                const existing = groupMap.get(item.groupKey);
                if (existing) {
                    existing.units.push(item.unit);
                } else {
                    groupMap.set(item.groupKey, { parentAvgX: item.parentAvgX, units: [item.unit] });
                }
            }

            const orderedGroups = Array.from(groupMap.values())
                .sort((a, b) => a.parentAvgX - b.parentAvgX)
                .map(({ units: groupUnits }) => {
                    // Only center a single primary root-line member (e.g. Sunday Obeya) within its OWN sibling group
                    if (groupUnits.length >= 3) {
                        const rootIndices = groupUnits
                            .map((u, idx) => (u.some((p) => p.branch === 'root') ? idx : -1))
                            .filter((idx) => idx !== -1);
                        if (rootIndices.length === 1) {
                            const [rootUnit] = groupUnits.splice(rootIndices[0], 1);
                            const middleIdx = Math.floor(groupUnits.length / 2);
                            groupUnits.splice(middleIdx, 0, rootUnit);
                        }
                    }
                    return groupUnits;
                });

            rows.push({ gen, groups: orderedGroups });

            // Preliminary X assignment for this row so child rows can sort beneath parents
            let cursorX = PADDING;
            const rowY = PADDING + (genIndexMap.get(gen) || 0) * GEN_GAP;
            orderedGroups.forEach((groupUnits, gIdx) => {
                groupUnits.forEach((unit, uIdx) => {
                    for (let i = 0; i < unit.length; i++) {
                        const person = unit[i];
                        nodeMap.set(person.id, { person, x: cursorX, y: rowY });
                        cursorX += CARD_W + (i < unit.length - 1 ? SPOUSE_GAP : 0);
                    }
                    if (uIdx < groupUnits.length - 1) cursorX += UNIT_GAP;
                });
                if (gIdx < orderedGroups.length - 1) cursorX += FAMILY_GAP;
            });
        }

        // Center each row horizontally relative to the widest row
        let maxRowWidth = 0;
        const rowWidths = rows.map(({ groups }) => {
            if (groups.length === 0) return 0;
            let w = 0;
            groups.forEach((groupUnits, gIdx) => {
                groupUnits.forEach((unit, uIdx) => {
                    w += unit.length * CARD_W + Math.max(0, unit.length - 1) * SPOUSE_GAP;
                    if (uIdx < groupUnits.length - 1) w += UNIT_GAP;
                });
                if (gIdx < groups.length - 1) w += FAMILY_GAP;
            });
            if (w > maxRowWidth) maxRowWidth = w;
            return w;
        });

        rows.forEach(({ gen, groups }, rIdx) => {
            const rowW = rowWidths[rIdx];
            const startX = PADDING + (maxRowWidth - rowW) / 2;
            const rowY = PADDING + (genIndexMap.get(gen) || 0) * GEN_GAP;
            let cursorX = startX;
            groups.forEach((groupUnits, gIdx) => {
                groupUnits.forEach((unit, uIdx) => {
                    for (let i = 0; i < unit.length; i++) {
                        const person = unit[i];
                        nodeMap.set(person.id, { person, x: cursorX, y: rowY });
                        cursorX += CARD_W + (i < unit.length - 1 ? SPOUSE_GAP : 0);
                    }
                    if (uIdx < groupUnits.length - 1) cursorX += UNIT_GAP;
                });
                if (gIdx < groups.length - 1) cursorX += FAMILY_GAP;
            });
        });

        const width = Math.max(900, maxRowWidth + PADDING * 2);
        const height = Math.max(520, genNumbers.length * GEN_GAP + PADDING * 2);

        return {
            nodes: Array.from(nodeMap.values()),
            nodeMap,
            width,
            height,
        };
    }, [people, hiddenIds, parentsOf, spousesOf]);

    const centerOnPerson = useCallback(
        (personId: number, keepZoom = true) => {
            const node = layout.nodeMap.get(personId);
            const rect = containerRef.current?.getBoundingClientRect();
            if (!node || !rect) return;
            const targetScale = keepZoom ? scale : 0.95;
            if (!keepZoom) setScale(targetScale);
            setOffset({
                x: rect.width / 2 - (node.x + CARD_W / 2) * targetScale,
                y: rect.height / 2 - (node.y + CARD_H / 2) * targetScale,
            });
        },
        [layout.nodeMap, scale]
    );

    const fitTree = useCallback(() => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || layout.nodes.length === 0) return;
        const scaleX = (rect.width - 48) / layout.width;
        const scaleY = (rect.height - 48) / layout.height;
        const nextScale = Math.max(0.35, Math.min(1.05, Math.min(scaleX, scaleY)));
        setScale(nextScale);
        setOffset({
            x: (rect.width - layout.width * nextScale) / 2,
            y: Math.max(24, (rect.height - layout.height * nextScale) / 2),
        });
    }, [layout.width, layout.height, layout.nodes.length]);

    // Fit tree on initial mount
    const initializedRef = useRef(false);
    useEffect(() => {
        if (initializedRef.current || layout.nodes.length === 0) return;
        initializedRef.current = true;
        if (initialPersonId && layout.nodeMap.has(initialPersonId)) {
            centerOnPerson(initialPersonId, false);
        } else {
            fitTree();
        }
    }, [layout.nodes.length, initialPersonId, layout.nodeMap, centerOnPerson, fitTree]);

    // Center newly created relative without resetting the entire canvas zoom
    useEffect(() => {
        if (flash?.created_person_id && layout.nodeMap.has(flash.created_person_id)) {
            centerOnPerson(flash.created_person_id, true);
        }
    }, [flash?.created_person_id]);

    // Mouse / Touch Pan & Pinch handlers
    const handlePointerDown = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest('button, a')) return;
        dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, origX: offset.x, origY: offset.y };
    };

    const handlePointerMove = (e: React.MouseEvent) => {
        if (!dragRef.current.active) return;
        setOffset({
            x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
            y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
        });
    };

    const handlePointerUp = () => {
        dragRef.current.active = false;
    };

    const handleWheel = (e: React.WheelEvent) => {
        if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 1.08 : 0.92;
            setScale((s) => Math.max(0.3, Math.min(2.0, s * delta)));
        }
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        if (e.touches.length === 1) {
            dragRef.current = {
                active: true,
                startX: e.touches[0].clientX,
                startY: e.touches[0].clientY,
                origX: offset.x,
                origY: offset.y,
            };
        } else if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchRef.current = { distance: Math.hypot(dx, dy), scale };
        }
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (e.touches.length === 1 && dragRef.current.active) {
            setOffset({
                x: dragRef.current.origX + (e.touches[0].clientX - dragRef.current.startX),
                y: dragRef.current.origY + (e.touches[0].clientY - dragRef.current.startY),
            });
        } else if (e.touches.length === 2 && pinchRef.current) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.hypot(dx, dy);
            const nextScale = Math.max(0.3, Math.min(2.0, pinchRef.current.scale * (dist / pinchRef.current.distance)));
            setScale(nextScale);
        }
    };

    const handleTouchEnd = () => {
        dragRef.current.active = false;
        pinchRef.current = null;
    };

    const toggleCollapse = (personId: number, e: React.MouseEvent) => {
        e.stopPropagation();
        setCollapsedIds((prev) => {
            const next = new Set(prev);
            if (next.has(personId)) next.delete(personId);
            else next.add(personId);
            return next;
        });
    };

    const allPeopleOptions = useMemo(
        () => people.map((p) => ({ id: p.id, full_name: p.full_name })),
        [people]
    );

    // Build SVG connector lines
    const { spouseLines, parentChildPaths } = useMemo(() => {
        const sLines: Array<{
            id: string;
            x1: number;
            y1: number;
            x2: number;
            y2: number;
            status: string;
            dimmed: boolean;
        }> = [];
        const pcPaths: Array<{ id: string; d: string; dimmed: boolean }> = [];

        for (const rel of relationships) {
            const n1 = layout.nodeMap.get(rel.person_id);
            const n2 = layout.nodeMap.get(rel.related_person_id);
            if (!n1 || !n2) continue;

            const dimmed = Boolean(
                focusedLineageIds && (!focusedLineageIds.has(rel.person_id) || !focusedLineageIds.has(rel.related_person_id))
            );

            if (rel.type === 'spouse') {
                const left = n1.x < n2.x ? n1 : n2;
                const right = n1.x < n2.x ? n2 : n1;
                sLines.push({
                    id: `sp-${rel.id}`,
                    x1: left.x + CARD_W,
                    y1: left.y + CARD_H / 2,
                    x2: right.x,
                    y2: right.y + CARD_H / 2,
                    status: rel.status || 'married',
                    dimmed,
                });
            } else if (rel.type === 'parent_child') {
                const startX = n1.x + CARD_W / 2;
                const startY = n1.y + CARD_H;
                const endX = n2.x + CARD_W / 2;
                const endY = n2.y;
                const midY = startY + (endY - startY) * 0.5;
                pcPaths.push({
                    id: `pc-${rel.id}`,
                    d: `M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`,
                    dimmed,
                });
            }
        }

        return { spouseLines: sLines, parentChildPaths: pcPaths };
    }, [relationships, layout.nodeMap, focusedLineageIds]);

    return (
        <>
            <Head title={`${tree.name} — Tree`} />
            <WorkspaceLayout
                tree={tree}
                accessibleTrees={accessibleTrees}
                activeTab="tree"
                guestMode={guestMode}
                shareToken={shareToken}
                initialPersonId={initialPersonId}
                allPeople={allPeopleOptions}
                selectedPersonId={selectedPersonId}
                onSelectPerson={setSelectedPersonId}
                onShowInTree={(id) => {
                    setViewMode('canvas');
                    centerOnPerson(id, true);
                }}
            >
                {people.length === 0 ? (
                    <div className="mx-auto max-w-lg px-6 py-24 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-forest/10 text-forest dark:bg-gold/15 dark:text-gold">
                            <GitFork className="h-7 w-7" />
                        </div>
                        <h1 className="mt-5 font-display text-2xl font-semibold">This family tree is empty</h1>
                        <p className="mt-2 text-sm text-ink-muted dark:text-stone-400">
                            Begin by adding the first person — yourself, a parent, or a founding ancestor — and grow outward from there.
                        </p>
                        {tree.can_edit && (
                            <button
                                type="button"
                                onClick={() => setAddFirstOpen(true)}
                                className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                            >
                                <UserPlus className="h-4 w-4" />
                                Add first person
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="relative flex h-[calc(100vh-4rem-4.5rem)] flex-col lg:h-[calc(100vh-4rem)]">
                        {/* Canvas Toolbar */}
                        <div className="no-print z-20 flex flex-wrap items-center justify-between gap-2 border-b border-warm-border bg-parchment/95 px-3 py-2 backdrop-blur sm:px-5 dark:border-surface-border dark:bg-charcoal/95">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <div className="inline-flex rounded-lg border border-warm-border bg-card p-0.5 dark:border-surface-border dark:bg-surface">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('canvas')}
                                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium ${
                                            viewMode === 'canvas'
                                                ? 'bg-forest text-white dark:bg-gold dark:text-charcoal'
                                                : 'text-ink-muted'
                                        }`}
                                    >
                                        <GitFork className="h-3.5 w-3.5" />
                                        Canvas
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('list')}
                                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium ${
                                            viewMode === 'list'
                                                ? 'bg-forest text-white dark:bg-gold dark:text-charcoal'
                                                : 'text-ink-muted'
                                        }`}
                                    >
                                        <List className="h-3.5 w-3.5" />
                                        List view
                                    </button>
                                </div>

                                {focusedPersonId && (
                                    <button
                                        type="button"
                                        onClick={() => setFocusedPersonId(null)}
                                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-gold bg-gold/15 px-3 text-xs font-medium text-ink dark:text-gold"
                                    >
                                        <XCircle className="h-3.5 w-3.5" />
                                        Clear focus
                                    </button>
                                )}
                            </div>

                            {viewMode === 'canvas' && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setScale((s) => Math.max(0.3, s - 0.12))}
                                        aria-label="Zoom out"
                                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-warm-border bg-card hover:bg-parchment dark:border-surface-border dark:bg-surface"
                                    >
                                        <ZoomOut className="h-4 w-4" />
                                    </button>
                                    <span className="min-w-[42px] text-center text-xs font-medium text-ink-muted">
                                        {Math.round(scale * 100)}%
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setScale((s) => Math.min(2.0, s + 0.12))}
                                        aria-label="Zoom in"
                                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-warm-border bg-card hover:bg-parchment dark:border-surface-border dark:bg-surface"
                                    >
                                        <ZoomIn className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={fitTree}
                                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-warm-border bg-card px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface"
                                    >
                                        <Maximize2 className="h-3.5 w-3.5" />
                                        Fit tree
                                    </button>
                                    {tree.root_person_id && (
                                        <button
                                            type="button"
                                            onClick={() => centerOnPerson(tree.root_person_id!, false)}
                                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-warm-border bg-card px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface"
                                        >
                                            <Crosshair className="h-3.5 w-3.5" />
                                            Go to root
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => window.print()}
                                        aria-label="Print tree"
                                        className="hidden min-h-[36px] items-center gap-1.5 rounded-lg border border-warm-border bg-card px-2.5 text-xs font-medium hover:bg-parchment sm:inline-flex dark:border-surface-border dark:bg-surface"
                                    >
                                        <Printer className="h-3.5 w-3.5" />
                                        Print
                                    </button>
                                </div>
                            )}
                        </div>

                        {viewMode === 'canvas' ? (
                            <div
                                ref={containerRef}
                                onMouseDown={handlePointerDown}
                                onMouseMove={handlePointerMove}
                                onMouseUp={handlePointerUp}
                                onMouseLeave={handlePointerUp}
                                onWheel={handleWheel}
                                onTouchStart={handleTouchStart}
                                onTouchMove={handleTouchMove}
                                onTouchEnd={handleTouchEnd}
                                className="relative flex-1 cursor-grab overflow-hidden bg-parchment active:cursor-grabbing dark:bg-charcoal"
                            >
                                <div
                                    style={{
                                        transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
                                        transformOrigin: '0 0',
                                        width: layout.width,
                                        height: layout.height,
                                    }}
                                    className="relative"
                                >
                                    {/* SVG Connectors */}
                                    <svg
                                        width={layout.width}
                                        height={layout.height}
                                        className="pointer-events-none absolute inset-0"
                                        aria-hidden="true"
                                    >
                                        {parentChildPaths.map((edge) => (
                                            <path
                                                key={edge.id}
                                                d={edge.d}
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth={2}
                                                className={`transition-opacity ${
                                                    edge.dimmed
                                                        ? 'text-warm-border/30 dark:text-surface-border/30'
                                                        : 'text-forest/45 dark:text-stone-500'
                                                }`}
                                            />
                                        ))}
                                        {spouseLines.map((line) => {
                                            const isEnded = line.status === 'divorced' || line.status === 'separated';
                                            const midX = (line.x1 + line.x2) / 2;
                                            const midY = (line.y1 + line.y2) / 2;
                                            return (
                                                <g key={line.id}>
                                                    <line
                                                        x1={line.x1}
                                                        y1={line.y1}
                                                        x2={line.x2}
                                                        y2={line.y2}
                                                        stroke="currentColor"
                                                        strokeWidth={2.5}
                                                        strokeDasharray={isEnded ? '6 4' : undefined}
                                                        className={
                                                            line.dimmed
                                                                ? 'text-gold/20'
                                                                : isEnded
                                                                  ? 'text-amber-600 dark:text-amber-400'
                                                                  : 'text-gold'
                                                        }
                                                    />
                                                    {isEnded && (
                                                        <g className={line.dimmed ? 'text-amber-600/20' : 'text-red-600 dark:text-red-400'}>
                                                            <line x1={midX - 5} y1={midY + 6} x2={midX - 1} y2={midY - 6} stroke="currentColor" strokeWidth={2} />
                                                            {line.status === 'divorced' && (
                                                                <line x1={midX + 1} y1={midY + 6} x2={midX + 5} y2={midY - 6} stroke="currentColor" strokeWidth={2} />
                                                            )}
                                                        </g>
                                                    )}
                                                </g>
                                            );
                                        })}
                                    </svg>

                                    {/* Person Cards */}
                                    {layout.nodes.map(({ person, x, y }) => {
                                        const isRoot = tree.root_person_id === person.id;
                                        const isSelected = selectedPersonId === person.id;
                                        const isDimmed = Boolean(focusedLineageIds && !focusedLineageIds.has(person.id));
                                        const hasKids = (childrenOf.get(person.id) || []).length > 0;
                                        const isCollapsed = collapsedIds.has(person.id);

                                        return (
                                            <div
                                                key={person.id}
                                                style={{ left: x, top: y, width: CARD_W, height: CARD_H }}
                                                className={`print-break-avoid absolute rounded-xl border bg-card p-3 shadow-sm transition ${
                                                    isDimmed ? 'opacity-25' : 'opacity-100'
                                                } ${
                                                    isSelected
                                                        ? 'border-forest ring-2 ring-forest/30 dark:border-gold dark:ring-gold/30'
                                                        : isRoot
                                                          ? 'border-gold/70 dark:border-gold/60'
                                                          : 'border-warm-border hover:border-forest/50 dark:border-surface-border dark:hover:border-gold/50'
                                                } dark:bg-surface`}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedPersonId(person.id)}
                                                    className="flex h-full w-full items-start gap-3 text-left"
                                                >
                                                    {person.portrait_url ? (
                                                        <img
                                                            src={person.portrait_url}
                                                            alt=""
                                                            loading="lazy"
                                                            className="h-12 w-12 shrink-0 rounded-lg border border-warm-border object-cover dark:border-surface-border"
                                                        />
                                                    ) : (
                                                        <span className="relative flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-gold/60 bg-parchment font-display text-sm font-semibold text-forest dark:bg-charcoal dark:text-gold">
                                                            {person.initials}
                                                            {tree.can_edit && (
                                                                <Camera className="absolute -right-1 -bottom-1 h-3.5 w-3.5 rounded-full bg-card p-0.5 text-gold shadow dark:bg-surface" aria-hidden="true" />
                                                            )}
                                                        </span>
                                                    )}
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate font-display text-sm font-semibold text-ink dark:text-stone-100">
                                                            {person.full_name}
                                                        </p>
                                                        <p className="mt-0.5 truncate text-xs font-medium text-forest dark:text-gold">
                                                            {person.lifespan}
                                                        </p>
                                                        {person.birth_place && (
                                                            <p className="mt-0.5 truncate text-[11px] text-ink-muted dark:text-stone-400">
                                                                {person.birth_place}
                                                            </p>
                                                        )}
                                                        <span className="mt-1 inline-block rounded bg-parchment px-1.5 py-0.5 text-[10px] capitalize text-ink-muted dark:bg-charcoal dark:text-stone-400">
                                                            {isRoot ? 'Root' : person.branch}
                                                        </span>
                                                    </div>
                                                </button>

                                                {/* Card micro-actions: Focus & Collapse/Expand */}
                                                <div className="no-print absolute right-1.5 bottom-1.5 flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setFocusedPersonId((cur) => (cur === person.id ? null : person.id));
                                                        }}
                                                        title={focusedPersonId === person.id ? 'Clear focus' : 'Focus lineage'}
                                                        aria-label={`Focus lineage of ${person.full_name}`}
                                                        className={`flex h-6 w-6 items-center justify-center rounded-md text-xs transition ${
                                                            focusedPersonId === person.id
                                                                ? 'bg-gold text-charcoal'
                                                                : 'text-ink-muted hover:bg-parchment dark:hover:bg-charcoal'
                                                        }`}
                                                    >
                                                        <Focus className="h-3.5 w-3.5" />
                                                    </button>
                                                    {hasKids && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => toggleCollapse(person.id, e)}
                                                            title={isCollapsed ? 'Expand descendants' : 'Collapse descendants'}
                                                            aria-label={
                                                                isCollapsed
                                                                    ? `Expand descendants of ${person.full_name}`
                                                                    : `Collapse descendants of ${person.full_name}`
                                                            }
                                                            className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-parchment dark:hover:bg-charcoal"
                                                        >
                                                            {isCollapsed ? (
                                                                <ChevronRight className="h-3.5 w-3.5" />
                                                            ) : (
                                                                <ChevronDown className="h-3.5 w-3.5" />
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            /* Accessible List Alternative (no canvas dragging required) */
                            <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
                                <div className="mx-auto max-w-4xl space-y-6">
                                    {Array.from(new Set(people.map((p) => p.generation)))
                                        .sort((a, b) => a - b)
                                        .map((gen) => (
                                            <section key={gen}>
                                                <h2 className="font-display text-lg font-semibold text-forest dark:text-gold">
                                                    {gen === 0
                                                        ? 'Root Generation (0)'
                                                        : gen < 0
                                                          ? `Ancestor Generation (${gen})`
                                                          : `Descendant Generation (+${gen})`}
                                                </h2>
                                                <ul className="mt-2.5 grid gap-3 sm:grid-cols-2">
                                                    {people
                                                        .filter((p) => p.generation === gen)
                                                        .map((p) => (
                                                            <li key={p.id}>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setSelectedPersonId(p.id)}
                                                                    className="flex w-full items-center gap-3 rounded-xl border border-warm-border bg-card p-3.5 text-left transition hover:border-forest dark:border-surface-border dark:bg-surface dark:hover:border-gold"
                                                                >
                                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-parchment font-display text-sm font-semibold text-forest dark:bg-charcoal dark:text-gold">
                                                                        {p.initials}
                                                                    </span>
                                                                    <div className="min-w-0 flex-1">
                                                                        <p className="truncate font-medium">{p.full_name}</p>
                                                                        <p className="truncate text-xs text-ink-muted dark:text-stone-400">
                                                                            {p.lifespan}
                                                                            {p.birth_place ? ` · ${p.birth_place}` : ''}
                                                                        </p>
                                                                    </div>
                                                                </button>
                                                            </li>
                                                        ))}
                                                </ul>
                                            </section>
                                        ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {tree.can_edit && (
                    <PersonFormModal
                        open={addFirstOpen}
                        onClose={() => setAddFirstOpen(false)}
                        treeId={tree.id}
                        mode="create"
                    />
                )}
            </WorkspaceLayout>
        </>
    );
}
