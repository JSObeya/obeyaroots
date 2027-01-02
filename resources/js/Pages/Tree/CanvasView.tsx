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

const CARD_W = 196;
const CARD_H = 196;
const SPOUSE_GAP = 32;
const UNIT_GAP = 34;
const GEN_GAP = 258;
const PADDING = 80;

function MedallionAvatar({ gender }: { gender: string | null }) {
    const g = (gender || '').toLowerCase();
    const isFemale = g === 'female' || g === 'f';
    return (
        <svg viewBox="0 0 48 48" className="h-11 w-11 text-[#A8521A] dark:text-[#D48A4F]" aria-hidden="true">
            {isFemale ? (
                <>
                    <path
                        d="M14 23c0-6.5 4.4-11 10-11s10 4.5 10 11v6c0 1.5-1 2.5-2.5 2.5h-15C15 31.5 14 30.5 14 29v-6z"
                        fill="currentColor"
                        opacity="0.22"
                    />
                    <circle cx="24" cy="19" r="6.5" fill="currentColor" />
                    <path d="M12 42c1.5-7 6-10.5 12-10.5S34.5 35 36 42" fill="currentColor" />
                </>
            ) : (
                <>
                    <circle cx="24" cy="18" r="6.8" fill="currentColor" />
                    <path d="M11.5 42c1.6-7.2 6.2-11 12.5-11s10.9 3.8 12.5 11" fill="currentColor" />
                </>
            )}
        </svg>
    );
}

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

    // Build SVG connector lines (classic T-bar marriage-to-child connectors)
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

        // Map spouse pairs laid out in the same row so children drop cleanly from the couple's midpoint
        const spouseMidpointByPerson = new Map<number, { x: number; y: number; partnerId: number }>();
        const spouseCountInRow = new Map<number, number>();

        for (const rel of relationships) {
            if (rel.type !== 'spouse') continue;
            const n1 = layout.nodeMap.get(rel.person_id);
            const n2 = layout.nodeMap.get(rel.related_person_id);
            if (!n1 || !n2) continue;

            const dimmed = Boolean(
                focusedLineageIds && (!focusedLineageIds.has(rel.person_id) || !focusedLineageIds.has(rel.related_person_id))
            );

            const left = n1.x < n2.x ? n1 : n2;
            const right = n1.x < n2.x ? n2 : n1;
            const x1 = left.x + CARD_W;
            const x2 = right.x;
            const yMid = left.y + CARD_H / 2;

            sLines.push({
                id: `sp-${rel.id}`,
                x1,
                y1: yMid,
                x2,
                y2: yMid,
                status: rel.status || 'married',
                dimmed,
            });

            if (Math.abs(n1.y - n2.y) < 5) {
                spouseCountInRow.set(rel.person_id, (spouseCountInRow.get(rel.person_id) || 0) + 1);
                spouseCountInRow.set(rel.related_person_id, (spouseCountInRow.get(rel.related_person_id) || 0) + 1);
                const mid = { x: (x1 + x2) / 2, y: yMid };
                spouseMidpointByPerson.set(rel.person_id, { ...mid, partnerId: rel.related_person_id });
                spouseMidpointByPerson.set(rel.related_person_id, { ...mid, partnerId: rel.person_id });
            }
        }

        // Group parent_child edges per child so couples drop ONE crisp stem from their midpoint
        const parentsByChild = new Map<number, number[]>();
        for (const rel of relationships) {
            if (rel.type !== 'parent_child') continue;
            if (!layout.nodeMap.has(rel.person_id) || !layout.nodeMap.has(rel.related_person_id)) continue;
            const list = parentsByChild.get(rel.related_person_id) || [];
            if (!list.includes(rel.person_id)) list.push(rel.person_id);
            parentsByChild.set(rel.related_person_id, list);
        }

        parentsByChild.forEach((pIds, childId) => {
            const childNode = layout.nodeMap.get(childId);
            if (!childNode) return;
            const endX = childNode.x + CARD_W / 2;
            const endY = childNode.y;

            let startX: number;
            let startY: number;
            let dimmed: boolean;

            if (pIds.length >= 2) {
                const nA = layout.nodeMap.get(pIds[0])!;
                const nB = layout.nodeMap.get(pIds[1])!;
                const left = nA.x < nB.x ? nA : nB;
                const right = nA.x < nB.x ? nB : nA;
                startX = (left.x + CARD_W + right.x) / 2;
                startY = left.y + CARD_H / 2;
                dimmed = Boolean(
                    focusedLineageIds &&
                        (!focusedLineageIds.has(childId) || (!focusedLineageIds.has(pIds[0]) && !focusedLineageIds.has(pIds[1])))
                );
            } else {
                const pId = pIds[0];
                const pNode = layout.nodeMap.get(pId)!;
                const spMid = spouseCountInRow.get(pId) === 1 ? spouseMidpointByPerson.get(pId) : undefined;
                if (spMid) {
                    startX = spMid.x;
                    startY = spMid.y;
                } else {
                    startX = pNode.x + CARD_W / 2;
                    startY = pNode.y + CARD_H;
                }
                dimmed = Boolean(
                    focusedLineageIds && (!focusedLineageIds.has(childId) || !focusedLineageIds.has(pId))
                );
            }

            const barY = endY - (GEN_GAP - CARD_H) * 0.45;
            pcPaths.push({
                id: `pc-child-${childId}`,
                d: `M ${startX} ${startY} L ${startX} ${barY} L ${endX} ${barY} L ${endX} ${endY}`,
                dimmed,
            });
        });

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
                                                strokeWidth={2.5}
                                                strokeLinejoin="round"
                                                className={`transition-opacity ${
                                                    edge.dimmed
                                                        ? 'text-[#A8521A]/20 dark:text-[#D48A4F]/20'
                                                        : 'text-[#A8521A] dark:text-[#D48A4F]'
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
                                                        strokeWidth={2.75}
                                                        strokeDasharray={isEnded ? '6 4' : undefined}
                                                        className={
                                                            line.dimmed
                                                                ? 'text-[#A8521A]/20 dark:text-[#D48A4F]/20'
                                                                : isEnded
                                                                  ? 'text-amber-600 dark:text-amber-400'
                                                                  : 'text-[#A8521A] dark:text-[#D48A4F]'
                                                        }
                                                    />
                                                    {isEnded && (
                                                        <g className={line.dimmed ? 'text-red-600/20' : 'text-red-600 dark:text-red-400'}>
                                                            <line x1={midX - 5} y1={midY + 6} x2={midX - 1} y2={midY - 6} stroke="currentColor" strokeWidth={2.2} />
                                                            {line.status === 'divorced' && (
                                                                <line x1={midX + 1} y1={midY + 6} x2={midX + 5} y2={midY - 6} stroke="currentColor" strokeWidth={2.2} />
                                                            )}
                                                        </g>
                                                    )}
                                                </g>
                                            );
                                        })}
                                    </svg>

                                    {/* Circular Heritage Medallion Person Cards */}
                                    {layout.nodes.map(({ person, x, y }) => {
                                        const isRoot = tree.root_person_id === person.id;
                                        const isSelected = selectedPersonId === person.id;
                                        const isDimmed = Boolean(focusedLineageIds && !focusedLineageIds.has(person.id));
                                        const hasKids = (childrenOf.get(person.id) || []).length > 0;
                                        const isCollapsed = collapsedIds.has(person.id);
                                        const roleBadge = isRoot ? 'Root · Gen 0' : `Gen ${person.generation}`;

                                        return (
                                            <div
                                                key={person.id}
                                                style={{ left: x, top: y, width: CARD_W, height: CARD_H }}
                                                className={`print-break-avoid group absolute flex flex-col items-center justify-center rounded-full text-center shadow-sm transition ${
                                                    isDimmed ? 'opacity-25' : 'opacity-100'
                                                } ${
                                                    isSelected
                                                        ? 'border-[3.5px] border-[#8C3D0E] bg-[#F5DAC6] ring-4 ring-[#A8521A]/20 dark:border-gold dark:bg-[#352920] dark:ring-gold/25'
                                                        : isRoot
                                                          ? 'border-[3px] border-[#A8521A] bg-[#F7DFCC] shadow-md dark:border-gold dark:bg-[#32261E]'
                                                          : 'border-[2px] border-[#B46028] bg-[#FCECE0] hover:border-[#8C3D0E] hover:shadow-md dark:border-[#C57D43] dark:bg-[#261F1A] dark:hover:border-gold'
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedPersonId(person.id)}
                                                    className="flex h-full w-full flex-col items-center justify-center rounded-full px-4 py-3 text-center"
                                                >
                                                    <span className="text-[11px] font-bold tracking-wide text-[#9A4714] dark:text-gold">
                                                        {roleBadge}
                                                    </span>

                                                    {person.portrait_url ? (
                                                        <img
                                                            src={person.portrait_url}
                                                            alt=""
                                                            loading="lazy"
                                                            className="mt-1.5 h-14 w-14 shrink-0 rounded-full border-2 border-[#A8521A] bg-white object-cover shadow-xs dark:border-[#D48A4F]"
                                                        />
                                                    ) : (
                                                        <span className="relative mt-1.5 flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#A8521A] bg-white shadow-xs dark:border-[#D48A4F] dark:bg-charcoal">
                                                            <MedallionAvatar gender={person.gender} />
                                                            {tree.can_edit && (
                                                                <Camera
                                                                    className="absolute right-0.5 bottom-0.5 h-3.5 w-3.5 rounded-full bg-white p-0.5 text-[#A8521A] shadow dark:bg-surface dark:text-gold"
                                                                    aria-hidden="true"
                                                                />
                                                            )}
                                                        </span>
                                                    )}

                                                    <p className="mt-1.5 line-clamp-2 max-w-[152px] font-sans text-[12.5px] leading-tight font-bold text-[#241810] dark:text-stone-100">
                                                        {person.full_name}
                                                    </p>
                                                    <p className="mt-0.5 max-w-[144px] truncate text-[10.5px] font-medium text-[#5A3E2B] dark:text-stone-300">
                                                        {person.lifespan}
                                                    </p>
                                                    {person.birth_place && (
                                                        <p className="max-w-[136px] truncate text-[10px] text-[#7A5B47] dark:text-stone-400">
                                                            {person.birth_place}
                                                        </p>
                                                    )}
                                                </button>

                                                {/* Subtle floating micro-actions on bottom rim */}
                                                <div className="no-print absolute -bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#B46028]/50 bg-white/95 px-1.5 py-0.5 shadow-sm dark:border-[#C57D43]/50 dark:bg-surface/95">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setFocusedPersonId((cur) => (cur === person.id ? null : person.id));
                                                        }}
                                                        title={focusedLineageIds && focusedPersonId === person.id ? 'Clear focus' : 'Focus lineage'}
                                                        aria-label={`Focus lineage of ${person.full_name}`}
                                                        className={`flex h-5 w-5 items-center justify-center rounded-full text-xs transition ${
                                                            focusedPersonId === person.id
                                                                ? 'bg-[#A8521A] text-white dark:bg-gold dark:text-charcoal'
                                                                : 'text-[#8C4A20] hover:bg-[#FCECE0] dark:text-stone-300 dark:hover:bg-charcoal'
                                                        }`}
                                                    >
                                                        <Focus className="h-3 w-3" />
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
