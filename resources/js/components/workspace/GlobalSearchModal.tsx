import React, { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { Search, User, BookOpen, Image as ImageIcon, X } from 'lucide-react';
import type { SearchResults } from '@/types/lineage';

interface GlobalSearchModalProps {
    open: boolean;
    onClose: () => void;
    treeId: number;
    guestMode: boolean;
    shareToken: string | null;
    onSelectPerson: (personId: number) => void;
}

type FlatItem =
    | { kind: 'person'; id: number; title: string; subtitle: string; personId: number }
    | { kind: 'story'; id: number; title: string; subtitle: string; personId: number }
    | { kind: 'media'; id: number; title: string; subtitle: string; mediaId: number };

export function GlobalSearchModal({
    open,
    onClose,
    treeId,
    guestMode,
    shareToken,
    onSelectPerson,
}: GlobalSearchModalProps) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResults>({ people: [], stories: [], media: [] });
    const [loading, setLoading] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            setQuery('');
            setResults({ people: [], stories: [], media: [] });
            setActiveIndex(0);
            setTimeout(() => inputRef.current?.focus(), 20);
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const trimmed = query.trim();
        if (!trimmed) {
            setResults({ people: [], stories: [], media: [] });
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        setLoading(true);

        const timer = setTimeout(async () => {
            try {
                const base = guestMode && shareToken ? `/shared/${shareToken}/search` : `/trees/${treeId}/search`;
                const res = await fetch(`${base}?q=${encodeURIComponent(trimmed)}`, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (res.ok) {
                    const data: SearchResults = await res.json();
                    setResults(data);
                    setActiveIndex(0);
                }
            } catch {
                // ignore abort errors
            } finally {
                setLoading(false);
            }
        }, 160);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, open, treeId, guestMode, shareToken]);

    const flatItems = useMemo<FlatItem[]>(() => {
        const items: FlatItem[] = [];
        for (const p of results.people) {
            const extras = [
                p.maiden_name ? `née ${p.maiden_name}` : null,
                p.preferred_name ? `"${p.preferred_name}"` : null,
                p.lifespan,
                p.birth_place,
            ].filter(Boolean);
            items.push({
                kind: 'person',
                id: p.id,
                title: p.full_name,
                subtitle: extras.join(' · '),
                personId: p.id,
            });
        }
        for (const s of results.stories) {
            items.push({
                kind: 'story',
                id: s.id,
                title: s.title,
                subtitle: `${s.person_name || 'Relative'} · by ${s.author_name}`,
                personId: s.person_id,
            });
        }
        for (const m of results.media) {
            items.push({
                kind: 'media',
                id: m.id,
                title: m.title,
                subtitle: [m.album, m.year, m.media_type].filter(Boolean).join(' · '),
                mediaId: m.id,
            });
        }
        return items;
    }, [results]);

    const activateItem = (item: FlatItem) => {
        onClose();
        if (item.kind === 'person' || item.kind === 'story') {
            onSelectPerson(item.personId);
        } else if (item.kind === 'media') {
            const galleryUrl = guestMode && shareToken
                ? `/shared/${shareToken}/gallery?media=${item.mediaId}`
                : `/trees/${treeId}/gallery?media=${item.mediaId}`;
            router.visit(galleryUrl);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
            return;
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((prev) => (flatItems.length > 0 ? (prev + 1) % flatItems.length : 0));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((prev) => (flatItems.length > 0 ? (prev - 1 + flatItems.length) % flatItems.length : 0));
        } else if (e.key === 'Enter' && flatItems[activeIndex]) {
            e.preventDefault();
            activateItem(flatItems[activeIndex]);
        }
    };

    if (!open) return null;

    let runningIndex = -1;

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-[2px]"
            role="presentation"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Search family tree"
                onKeyDown={handleKeyDown}
                className="w-full max-w-xl overflow-hidden rounded-2xl border border-warm-border bg-card shadow-2xl dark:border-surface-border dark:bg-surface"
            >
                <div className="flex items-center gap-3 border-b border-warm-border px-4 py-3 dark:border-surface-border">
                    <Search className="h-5 w-5 shrink-0 text-ink-muted dark:text-stone-400" aria-hidden="true" />
                    <input
                        ref={inputRef}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search people, former surnames, nicknames, stories, or media…"
                        aria-label="Search active tree"
                        className="min-h-[40px] w-full bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none dark:text-stone-100 dark:placeholder:text-stone-500"
                    />
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close search"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-parchment dark:hover:bg-charcoal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="max-h-[60vh] overflow-y-auto p-2">
                    {!query.trim() ? (
                        <p className="px-4 py-8 text-center text-sm text-ink-muted dark:text-stone-400">
                            Type a name, maiden surname, nickname, place, story title, or album. Use ↑ ↓ and Enter to open.
                        </p>
                    ) : loading ? (
                        <p className="px-4 py-8 text-center text-sm text-ink-muted dark:text-stone-400">Searching…</p>
                    ) : flatItems.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-ink-muted dark:text-stone-400">
                            No matches found for “{query}”.
                        </p>
                    ) : (
                        <div className="space-y-3 p-1">
                            {results.people.length > 0 && (
                                <div>
                                    <p className="px-3 pb-1 text-xs font-semibold tracking-wider text-ink-muted uppercase dark:text-stone-400">
                                        People
                                    </p>
                                    {results.people.map((p) => {
                                        runningIndex += 1;
                                        const idx = runningIndex;
                                        const item = flatItems[idx];
                                        const active = idx === activeIndex;
                                        return (
                                            <button
                                                key={`p-${p.id}`}
                                                type="button"
                                                onClick={() => activateItem(item)}
                                                onMouseEnter={() => setActiveIndex(idx)}
                                                className={`flex min-h-[48px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                                                    active
                                                        ? 'bg-forest/10 text-forest dark:bg-gold/15 dark:text-gold'
                                                        : 'text-ink hover:bg-parchment dark:text-stone-100 dark:hover:bg-charcoal'
                                                }`}
                                            >
                                                <User className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
                                                <div className="min-w-0 flex-1">
                                                    <div className="truncate font-medium">{item.title}</div>
                                                    {item.subtitle && (
                                                        <div className="truncate text-xs text-ink-muted dark:text-stone-400">
                                                            {item.subtitle}
                                                        </div>
                                                    )}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {results.stories.length > 0 && (
                                <div>
                                    <p className="px-3 pb-1 text-xs font-semibold tracking-wider text-ink-muted uppercase dark:text-stone-400">
                                        Stories & Memories
                                    </p>
                                    {results.stories.map((s) => {
                                        runningIndex += 1;
                                        const idx = runningIndex;
                                        const item = flatItems[idx];
                                        const active = idx === activeIndex;
                                        return (
                                            <button
                                                key={`s-${s.id}`}
                                                type="button"
                                                onClick={() => activateItem(item)}
                                                onMouseEnter={() => setActiveIndex(idx)}
                                                className={`flex min-h-[48px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                                                    active
                                                        ? 'bg-forest/10 text-forest dark:bg-gold/15 dark:text-gold'
                                                        : 'text-ink hover:bg-parchment dark:text-stone-100 dark:hover:bg-charcoal'
                                                }`}
                                            >
                                                <BookOpen className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
                                                <div className="min-w-0 flex-1">
                                                    <div className="truncate font-medium">{item.title}</div>
                                                    <div className="truncate text-xs text-ink-muted dark:text-stone-400">
                                                        {item.subtitle}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {results.media.length > 0 && (
                                <div>
                                    <p className="px-3 pb-1 text-xs font-semibold tracking-wider text-ink-muted uppercase dark:text-stone-400">
                                        Gallery & Heirlooms
                                    </p>
                                    {results.media.map((m) => {
                                        runningIndex += 1;
                                        const idx = runningIndex;
                                        const item = flatItems[idx];
                                        const active = idx === activeIndex;
                                        return (
                                            <button
                                                key={`m-${m.id}`}
                                                type="button"
                                                onClick={() => activateItem(item)}
                                                onMouseEnter={() => setActiveIndex(idx)}
                                                className={`flex min-h-[48px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                                                    active
                                                        ? 'bg-forest/10 text-forest dark:bg-gold/15 dark:text-gold'
                                                        : 'text-ink hover:bg-parchment dark:text-stone-100 dark:hover:bg-charcoal'
                                                }`}
                                            >
                                                <ImageIcon className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
                                                <div className="min-w-0 flex-1">
                                                    <div className="truncate font-medium">{item.title}</div>
                                                    <div className="truncate text-xs text-ink-muted dark:text-stone-400">
                                                        {item.subtitle}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-between border-t border-warm-border bg-parchment/60 px-4 py-2 text-xs text-ink-muted dark:border-surface-border dark:bg-charcoal/60 dark:text-stone-400">
                    <span>↑ ↓ navigate · Enter open · Esc close</span>
                    <span className="font-mono">Ctrl / ⌘ K</span>
                </div>
            </div>
        </div>
    );
}
