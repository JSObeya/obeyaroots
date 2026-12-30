import React, { useCallback, useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Trees,
    Images,
    Globe,
    Clock,
    BookUser,
    Search,
    UserPlus,
    Share2,
    Settings,
    ChevronDown,
    MoreVertical,
    LayoutDashboard,
    User as UserIcon,
    LogOut,
    Lock,
    GitCompareArrows,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { AnnouncementBanner, AnnouncementBell } from '@/components/ui/AnnouncementBanner';
import { FlashToast } from '@/components/ui/FlashToast';
import { GlobalSearchModal } from '@/components/workspace/GlobalSearchModal';
import { PersonProfileDrawer } from '@/components/workspace/PersonProfileDrawer';
import { PersonFormModal } from '@/components/workspace/PersonFormModal';
import type { AccessibleTreeOption, SharedPageProps, WorkspaceTree } from '@/types/lineage';

export type WorkspaceTab = 'tree' | 'gallery' | 'map' | 'timeline' | 'directory' | 'settings' | 'matches';

interface WorkspaceLayoutProps {
    tree: WorkspaceTree;
    accessibleTrees: AccessibleTreeOption[];
    activeTab: WorkspaceTab;
    guestMode: boolean;
    shareToken: string | null;
    initialPersonId?: number | null;
    allPeople?: Array<{ id: number; full_name: string }>;
    selectedPersonId?: number | null;
    onSelectPerson?: (personId: number | null) => void;
    onShowInTree?: (personId: number) => void;
    children: React.ReactNode;
}

const NAV_ITEMS: Array<{ key: Exclude<WorkspaceTab, 'settings' | 'matches'>; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'tree', label: 'Tree', icon: Trees },
    { key: 'gallery', label: 'Gallery', icon: Images },
    { key: 'map', label: 'Map', icon: Globe },
    { key: 'timeline', label: 'Timeline', icon: Clock },
    { key: 'directory', label: 'Directory', icon: BookUser },
];

export function WorkspaceLayout({
    tree,
    accessibleTrees,
    activeTab,
    guestMode,
    shareToken,
    initialPersonId = null,
    allPeople = [],
    selectedPersonId: controlledPersonId,
    onSelectPerson: controlledOnSelectPerson,
    onShowInTree,
    children,
}: WorkspaceLayoutProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const [internalPersonId, setInternalPersonId] = useState<number | null>(initialPersonId);
    const [searchOpen, setSearchOpen] = useState(false);
    const [addPersonOpen, setAddPersonOpen] = useState(false);
    const [switcherOpen, setSwitcherOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const activePersonId = controlledPersonId !== undefined ? controlledPersonId : internalPersonId;

    const openPerson = useCallback(
        (id: number | null, pushHistory = true) => {
            if (controlledOnSelectPerson) {
                controlledOnSelectPerson(id);
            } else {
                setInternalPersonId(id);
            }

            if (pushHistory && typeof window !== 'undefined') {
                const url = new URL(window.location.href);
                if (id) {
                    url.searchParams.set('person', String(id));
                } else {
                    url.searchParams.delete('person');
                }
                window.history.pushState({ personId: id }, '', url.toString());
            }
        },
        [controlledOnSelectPerson]
    );

    // Sync with browser Back/Forward so closing a profile or pressing Back preserves view state
    useEffect(() => {
        const handlePopState = () => {
            const params = new URLSearchParams(window.location.search);
            const p = params.get('person');
            const parsed = p ? Number(p) : null;
            if (controlledOnSelectPerson) {
                controlledOnSelectPerson(parsed);
            } else {
                setInternalPersonId(parsed);
            }
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [controlledOnSelectPerson]);

    // Global Ctrl/Cmd + K shortcut
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((v) => !v);
            }
        };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, []);

    const navHref = (tab: Exclude<WorkspaceTab, 'settings' | 'matches'>) => {
        if (guestMode && shareToken) {
            return tab === 'tree' ? `/shared/${shareToken}` : `/shared/${shareToken}/${tab}`;
        }
        return `/trees/${tree.id}/${tab}`;
    };

    const roleBadge =
        tree.role === 'owner'
            ? 'Owner'
            : tree.role === 'editor'
              ? 'Editor'
              : tree.role === 'viewer'
                ? 'Viewer'
                : 'Guest';

    return (
        <div className="flex min-h-screen flex-col bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
            <AnnouncementBanner />
            {/* Top Workspace Header */}
            <header className="no-print sticky top-0 z-30 border-b border-warm-border bg-card/95 backdrop-blur dark:border-surface-border dark:bg-surface/95">
                <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-5">
                    {/* Left: Brand + Tree Switcher + Role */}
                    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                        <Link
                            href={guestMode ? '/' : '/dashboard'}
                            aria-label={guestMode ? 'Obeya Family Roots home' : 'My Family Trees'}
                            className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gold/40 bg-white p-0.5"
                        >
                            <img src="/images/obeya-logo.png" alt="Obeya Family Roots" className="h-full w-full object-contain" />
                        </Link>

                        <div className="relative min-w-0">
                            {!guestMode && accessibleTrees.length > 0 ? (
                                <button
                                    type="button"
                                    onClick={() => setSwitcherOpen((v) => !v)}
                                    aria-expanded={switcherOpen}
                                    className="flex min-h-[44px] max-w-[190px] items-center gap-1.5 rounded-lg px-2 text-left hover:bg-parchment sm:max-w-[240px] dark:hover:bg-charcoal"
                                >
                                    <span className="truncate font-display text-base font-semibold sm:text-lg">
                                        {tree.name}
                                    </span>
                                    <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                                </button>
                            ) : (
                                <span className="block max-w-[200px] truncate font-display text-base font-semibold sm:text-lg">
                                    {tree.name}
                                </span>
                            )}

                            {switcherOpen && (
                                <>
                                    <div className="fixed inset-0 z-30" onClick={() => setSwitcherOpen(false)} />
                                    <div className="absolute left-0 z-40 mt-1.5 w-64 rounded-xl border border-warm-border bg-card p-1.5 shadow-xl dark:border-surface-border dark:bg-surface">
                                        <p className="px-3 py-1.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                                            Switch family tree
                                        </p>
                                        {accessibleTrees.map((t) => (
                                            <Link
                                                key={t.id}
                                                href={`/trees/${t.id}/tree`}
                                                onClick={() => setSwitcherOpen(false)}
                                                className={`flex min-h-[40px] items-center justify-between rounded-lg px-3 text-sm ${
                                                    t.id === tree.id
                                                        ? 'bg-forest/10 font-medium text-forest dark:bg-gold/15 dark:text-gold'
                                                        : 'hover:bg-parchment dark:hover:bg-charcoal'
                                                }`}
                                            >
                                                <span className="truncate">{t.name}</span>
                                                <span className="ml-2 text-xs capitalize text-ink-muted">{t.role}</span>
                                            </Link>
                                        ))}
                                        <div className="mt-1 border-t border-warm-border pt-1 dark:border-surface-border">
                                            <Link
                                                href="/dashboard"
                                                onClick={() => setSwitcherOpen(false)}
                                                className="flex min-h-[40px] items-center gap-2 rounded-lg px-3 text-sm text-ink-muted hover:bg-parchment hover:text-ink dark:hover:bg-charcoal"
                                            >
                                                <LayoutDashboard className="h-4 w-4" />
                                                All family trees
                                            </Link>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        <span className="hidden rounded-full border border-warm-border bg-parchment px-2.5 py-0.5 text-xs font-medium text-ink-muted sm:inline-block dark:border-surface-border dark:bg-charcoal dark:text-stone-300">
                            {roleBadge}
                        </span>
                    </div>

                    {/* Center: Compact Desktop Navigation (5 destinations in exact order) */}
                    <nav aria-label="Workspace views" className="hidden items-center gap-1 lg:flex">
                        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
                            const active = activeTab === key;
                            return (
                                <Link
                                    key={key}
                                    href={navHref(key)}
                                    aria-current={active ? 'page' : undefined}
                                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition ${
                                        active
                                            ? 'bg-forest/12 text-forest dark:bg-gold/15 dark:text-gold'
                                            : 'text-ink-muted hover:bg-parchment hover:text-ink dark:text-stone-400 dark:hover:bg-charcoal dark:hover:text-stone-100'
                                    }`}
                                >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                    {label}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Right: Search, Add person, Share, Secondary Menu */}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            aria-label="Search tree"
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-warm-border bg-parchment px-3 text-sm text-ink-muted transition hover:text-ink dark:border-surface-border dark:bg-charcoal dark:text-stone-400 dark:hover:text-stone-100"
                        >
                            <Search className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden xl:inline">Search…</span>
                            <kbd className="hidden rounded border border-warm-border px-1.5 py-0.5 font-mono text-[10px] xl:inline dark:border-surface-border">
                                ⌘K
                            </kbd>
                        </button>

                        {tree.can_edit && (
                            <button
                                type="button"
                                onClick={() => setAddPersonOpen(true)}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-forest px-3.5 text-sm font-medium text-white transition hover:bg-forest-hover dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover"
                            >
                                <UserPlus className="h-4 w-4" aria-hidden="true" />
                                <span className="hidden sm:inline">Add person</span>
                            </button>
                        )}

                        {tree.is_owner && (
                            <Link
                                href={`/trees/${tree.id}/settings#share`}
                                className="hidden min-h-[44px] items-center gap-1.5 rounded-lg border border-warm-border bg-card px-3 text-sm font-medium text-ink transition hover:bg-parchment md:inline-flex dark:border-surface-border dark:bg-surface dark:text-stone-100 dark:hover:bg-charcoal"
                            >
                                <Share2 className="h-4 w-4" aria-hidden="true" />
                                Share
                            </Link>
                        )}

                        {!guestMode && auth.user && <AnnouncementBell />}

                        <div className="hidden md:block">
                            <ThemeToggle />
                        </div>

                        {/* Secondary Menu */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setMenuOpen((v) => !v)}
                                aria-label="Tree and account menu"
                                aria-expanded={menuOpen}
                                className="flex h-11 w-11 items-center justify-center rounded-lg border border-warm-border bg-card text-ink hover:bg-parchment dark:border-surface-border dark:bg-surface dark:text-stone-100 dark:hover:bg-charcoal"
                            >
                                <MoreVertical className="h-4 w-4" />
                            </button>

                            {menuOpen && (
                                <>
                                    <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                                    <div className="absolute right-0 z-40 mt-1.5 w-56 rounded-xl border border-warm-border bg-card p-1.5 shadow-xl dark:border-surface-border dark:bg-surface">
                                        {tree.is_owner && (
                                            <>
                                                <Link
                                                    href={`/trees/${tree.id}/settings#share`}
                                                    onClick={() => setMenuOpen(false)}
                                                    className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-parchment md:hidden dark:hover:bg-charcoal"
                                                >
                                                    <Share2 className="h-4 w-4" />
                                                    Share & collaborators
                                                </Link>
                                                <Link
                                                    href={`/trees/${tree.id}/matches`}
                                                    onClick={() => setMenuOpen(false)}
                                                    className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-parchment dark:hover:bg-charcoal"
                                                >
                                                    <GitCompareArrows className="h-4 w-4" />
                                                    Ancestor matches
                                                </Link>
                                                <Link
                                                    href={`/trees/${tree.id}/settings`}
                                                    onClick={() => setMenuOpen(false)}
                                                    className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-parchment dark:hover:bg-charcoal"
                                                >
                                                    <Settings className="h-4 w-4" />
                                                    Tree settings & backup
                                                </Link>
                                            </>
                                        )}
                                        <div className="px-1.5 py-1 md:hidden">
                                            <ThemeToggle showLabel className="w-full justify-start border-0" />
                                        </div>
                                        {!guestMode && auth.user && (
                                            <>
                                                <Link
                                                    href="/dashboard"
                                                    onClick={() => setMenuOpen(false)}
                                                    className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-parchment dark:hover:bg-charcoal"
                                                >
                                                    <LayoutDashboard className="h-4 w-4" />
                                                    My Family Trees
                                                </Link>
                                                <Link
                                                    href="/account"
                                                    onClick={() => setMenuOpen(false)}
                                                    className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-parchment dark:hover:bg-charcoal"
                                                >
                                                    <UserIcon className="h-4 w-4" />
                                                    Account ({auth.user.name})
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => router.post('/logout')}
                                                    className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                                                >
                                                    <LogOut className="h-4 w-4" />
                                                    Sign out
                                                </button>
                                            </>
                                        )}
                                        {guestMode && (
                                            <Link
                                                href="/login"
                                                className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-parchment dark:hover:bg-charcoal"
                                            >
                                                <UserIcon className="h-4 w-4" />
                                                Sign in to Lineage
                                            </Link>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* Guest Privacy Notice */}
            {guestMode && (
                <div className="no-print border-b border-gold/30 bg-gold/10 px-4 py-2 text-center text-xs text-ink dark:text-stone-200">
                    <span className="inline-flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                        Read-only guest view. Living relatives’ identifying details, private stories, media, and exact locations are masked.
                    </span>
                </div>
            )}

            {/* Main Content */}
            <main className="flex-1 pb-20 lg:pb-0">{children}</main>

            {/* Mobile Labeled Bottom Navigation Bar */}
            <nav
                aria-label="Mobile workspace navigation"
                className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-warm-border bg-card/95 backdrop-blur lg:hidden dark:border-surface-border dark:bg-surface/95"
            >
                <div className="grid grid-cols-5">
                    {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
                        const active = activeTab === key;
                        return (
                            <Link
                                key={key}
                                href={navHref(key)}
                                aria-current={active ? 'page' : undefined}
                                className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition ${
                                    active
                                        ? 'text-forest dark:text-gold'
                                        : 'text-ink-muted dark:text-stone-400'
                                }`}
                            >
                                <Icon className="h-5 w-5" aria-hidden="true" />
                                <span>{label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>

            {/* Global Search Modal */}
            <GlobalSearchModal
                open={searchOpen}
                onClose={() => setSearchOpen(false)}
                treeId={tree.id}
                guestMode={guestMode}
                shareToken={shareToken}
                onSelectPerson={(id) => openPerson(id)}
            />

            {/* Shared Person Profile Drawer */}
            <PersonProfileDrawer
                personId={activePersonId}
                onClose={() => openPerson(null)}
                treeId={tree.id}
                canEdit={tree.can_edit}
                guestMode={guestMode}
                shareToken={shareToken}
                allPeople={allPeople}
                onSelectPerson={(id) => openPerson(id)}
                onShowInTree={onShowInTree}
            />

            {/* Add Person Modal */}
            {tree.can_edit && (
                <PersonFormModal
                    open={addPersonOpen}
                    onClose={() => setAddPersonOpen(false)}
                    treeId={tree.id}
                    mode="create"
                    onSelectExisting={(id) => openPerson(id)}
                />
            )}

            <FlashToast />
        </div>
    );
}
