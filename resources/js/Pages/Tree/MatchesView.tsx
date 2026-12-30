import React from 'react';
import { Head, router } from '@inertiajs/react';
import {
    GitCompareArrows,
    ShieldCheck,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Mail,
    UserPlus,
    Lock,
    Clock,
} from 'lucide-react';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import type { WorkspacePageProps } from '@/types/lineage';

interface MatchRecord {
    id: number;
    confidence_score: number;
    match_reasons: string[];
    status: 'pending' | 'connected' | 'dismissed';
    my_status: 'pending' | 'approved' | 'dismissed';
    other_status: 'pending' | 'approved' | 'dismissed';
    connected_at: string | null;
    my_person: {
        id: number;
        full_name: string;
        lifespan: string;
        birth_place: string | null;
    };
    other_person: {
        full_name: string;
        lifespan: string;
        birth_place: string | null;
    };
    other_tree: {
        name: string;
        owner_name: string | null;
        owner_email: string | null;
        already_invited: boolean;
    };
}

interface MatchesViewProps extends WorkspacePageProps {
    matches: MatchRecord[];
    eligibleDeceasedCount: number;
}

export default function MatchesView({
    tree,
    accessibleTrees,
    guestMode,
    shareToken,
    matches,
    eligibleDeceasedCount,
}: MatchesViewProps) {
    const enabled = Boolean(tree.allow_ancestor_matching);
    const pending = matches.filter((m) => m.status === 'pending');
    const connected = matches.filter((m) => m.status === 'connected');
    const dismissed = matches.filter((m) => m.status === 'dismissed');

    const toggleOptIn = () => {
        router.patch(
            `/trees/${tree.id}/settings/matching`,
            { allow_ancestor_matching: !enabled },
            { preserveScroll: true }
        );
    };

    const runScan = () => {
        router.post(`/trees/${tree.id}/matches/scan`, {}, { preserveScroll: true });
    };

    const approveMatch = (matchId: number) => {
        router.post(`/trees/${tree.id}/matches/${matchId}/approve`, {}, { preserveScroll: true });
    };

    const dismissMatch = (matchId: number) => {
        if (!window.confirm('Dismiss this potential ancestor match?')) return;
        router.post(`/trees/${tree.id}/matches/${matchId}/dismiss`, {}, { preserveScroll: true });
    };

    const inviteOwner = (matchId: number, role: 'viewer' | 'editor') => {
        router.post(`/trees/${tree.id}/matches/${matchId}/invite`, { role }, { preserveScroll: true });
    };

    return (
        <>
            <Head title={`${tree.name} — Ancestor Matches`} />
            <WorkspaceLayout
                tree={tree}
                accessibleTrees={accessibleTrees}
                activeTab="matches"
                guestMode={guestMode}
                shareToken={shareToken}
            >
                <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h1 className="font-display text-2xl font-semibold sm:text-3xl">Opt-in Ancestor Matches</h1>
                            <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                                Discover relatives researching the same deceased ancestors without exposing living family members.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {enabled && (
                                <button
                                    type="button"
                                    onClick={runScan}
                                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-warm-border bg-card px-4 text-sm font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface dark:hover:bg-charcoal"
                                >
                                    <RefreshCw className="h-4 w-4" />
                                    Scan for matches
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={toggleOptIn}
                                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-medium transition ${
                                    enabled
                                        ? 'border border-warm-border bg-parchment text-ink hover:bg-warm-border/40 dark:border-surface-border dark:bg-charcoal dark:text-stone-100'
                                        : 'bg-forest text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal'
                                }`}
                            >
                                <GitCompareArrows className="h-4 w-4" />
                                {enabled ? 'Disable discovery' : 'Enable opt-in discovery'}
                            </button>
                        </div>
                    </div>

                    {/* Privacy Guarantee Banner */}
                    <div className="flex items-start gap-3 rounded-2xl border border-forest/25 bg-forest/5 p-4 text-sm dark:border-gold/30 dark:bg-gold/10">
                        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-forest dark:text-gold" />
                        <div className="space-y-1 text-xs text-ink-muted dark:text-stone-300">
                            <p className="font-semibold text-ink dark:text-stone-100">Privacy-first matching rules</p>
                            <p>
                                Only the <strong>{eligibleDeceasedCount}</strong> people explicitly marked as <strong>Deceased</strong> in this tree are eligible. Living relatives and people with unknown living status are never matched. Neither tree is revealed until <strong>both</strong> owners approve a match.
                            </p>
                        </div>
                    </div>

                    {!enabled ? (
                        <div className="rounded-2xl border border-dashed border-warm-border bg-card/60 p-12 text-center dark:border-surface-border dark:bg-surface/60">
                            <Lock className="mx-auto h-9 w-9 text-ink-muted/60" />
                            <h2 className="mt-3 font-display text-xl font-semibold">Ancestor discovery is off for this tree</h2>
                            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted dark:text-stone-400">
                                Your tree is completely isolated. Turn on opt-in discovery above whenever you want to check for shared deceased ancestors with other opted-in families.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Pending Matches */}
                            <section>
                                <h2 className="font-display text-xl font-semibold">
                                    Potential Matches ({pending.length})
                                </h2>
                                {pending.length === 0 ? (
                                    <p className="mt-3 rounded-xl border border-warm-border bg-card/60 p-6 text-sm text-ink-muted dark:border-surface-border dark:bg-surface/50">
                                        No pending matches found yet. Make sure historical ancestors are marked as <strong>Deceased</strong> with birth years or birthplaces, then click <strong>Scan for matches</strong>.
                                    </p>
                                ) : (
                                    <div className="mt-3 space-y-4">
                                        {pending.map((m) => (
                                            <article
                                                key={m.id}
                                                className="rounded-2xl border border-warm-border bg-card p-5 dark:border-surface-border dark:bg-surface"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="rounded-full bg-gold/20 px-3 py-0.5 text-xs font-semibold text-gold">
                                                        {m.confidence_score}% match confidence
                                                    </span>
                                                    <span className="text-xs text-ink-muted dark:text-stone-400">
                                                        Other tree: <strong>{m.other_tree.name}</strong> (Owner: {m.other_tree.owner_name})
                                                    </span>
                                                </div>

                                                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                                    <div className="rounded-xl border border-warm-border bg-parchment/60 p-3.5 dark:border-surface-border dark:bg-charcoal/60">
                                                        <p className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">In your tree</p>
                                                        <p className="mt-1 font-display text-base font-semibold">{m.my_person.full_name}</p>
                                                        <p className="text-xs text-ink-muted">{m.my_person.lifespan}{m.my_person.birth_place ? ` · ${m.my_person.birth_place}` : ''}</p>
                                                    </div>
                                                    <div className="rounded-xl border border-warm-border bg-parchment/60 p-3.5 dark:border-surface-border dark:bg-charcoal/60">
                                                        <p className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Matched deceased ancestor</p>
                                                        <p className="mt-1 font-display text-base font-semibold">{m.other_person.full_name}</p>
                                                        <p className="text-xs text-ink-muted">{m.other_person.lifespan}{m.other_person.birth_place ? ` · ${m.other_person.birth_place}` : ''}</p>
                                                    </div>
                                                </div>

                                                <div className="mt-3 flex flex-wrap gap-1.5">
                                                    {m.match_reasons.map((reason, idx) => (
                                                        <span key={idx} className="rounded-full bg-parchment px-2.5 py-0.5 text-xs text-ink-muted dark:bg-charcoal dark:text-stone-300">
                                                            {reason}
                                                        </span>
                                                    ))}
                                                </div>

                                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-warm-border pt-4 dark:border-surface-border">
                                                    {m.my_status === 'approved' ? (
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-forest dark:text-gold">
                                                            <Clock className="h-4 w-4" />
                                                            You approved this match — waiting for {m.other_tree.owner_name} to approve.
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-ink-muted">
                                                            Approve to connect with {m.other_tree.owner_name} once they also approve.
                                                        </span>
                                                    )}

                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => dismissMatch(m.id)}
                                                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-warm-border px-3.5 text-xs font-medium text-ink-muted hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                                        >
                                                            <XCircle className="h-4 w-4" /> Dismiss
                                                        </button>
                                                        {m.my_status !== 'approved' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => approveMatch(m.id)}
                                                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-forest px-4 text-xs font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                                                            >
                                                                <CheckCircle2 className="h-4 w-4" /> Approve match
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* Connected Matches (Mutually Approved) */}
                            <section className="pt-2">
                                <h2 className="font-display text-xl font-semibold">
                                    Connected Relatives ({connected.length})
                                </h2>
                                {connected.length === 0 ? (
                                    <p className="mt-2 text-sm text-ink-muted">
                                        Matches approved by both tree owners will appear here with contact and collaboration options.
                                    </p>
                                ) : (
                                    <div className="mt-3 space-y-4">
                                        {connected.map((m) => (
                                            <article
                                                key={m.id}
                                                className="rounded-2xl border border-forest/40 bg-card p-5 dark:border-gold/40 dark:bg-surface"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/15 px-3 py-0.5 text-xs font-semibold text-forest dark:bg-gold/20 dark:text-gold">
                                                        <CheckCircle2 className="h-3.5 w-3.5" /> Mutually connected
                                                    </span>
                                                    <span className="text-xs text-ink-muted">
                                                        {m.my_person.full_name} ↔ {m.other_person.full_name}
                                                    </span>
                                                </div>

                                                <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                                                    <div>
                                                        <p className="font-display text-lg font-semibold">{m.other_tree.owner_name}</p>
                                                        <p className="text-xs text-ink-muted">Tree: {m.other_tree.name}</p>
                                                        {m.other_tree.owner_email && (
                                                            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-forest dark:text-gold">
                                                                <Mail className="h-3.5 w-3.5" />
                                                                <a href={`mailto:${m.other_tree.owner_email}`} className="underline">
                                                                    {m.other_tree.owner_email}
                                                                </a>
                                                            </p>
                                                        )}
                                                    </div>

                                                    {m.other_tree.already_invited ? (
                                                        <span className="rounded-lg bg-parchment px-3 py-2 text-xs font-medium text-ink-muted dark:bg-charcoal">
                                                            Already a collaborator on your tree
                                                        </span>
                                                    ) : (
                                                        <div className="flex flex-wrap gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => inviteOwner(m.id, 'viewer')}
                                                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-warm-border px-3.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                                            >
                                                                <UserPlus className="h-3.5 w-3.5" /> Invite as Viewer
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => inviteOwner(m.id, 'editor')}
                                                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-forest px-3.5 text-xs font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                                                            >
                                                                <UserPlus className="h-3.5 w-3.5" /> Invite as Editor
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {dismissed.length > 0 && (
                                <section className="pt-2">
                                    <h2 className="font-display text-base font-semibold text-ink-muted">
                                        Dismissed ({dismissed.length})
                                    </h2>
                                    <ul className="mt-2 space-y-2 text-xs text-ink-muted">
                                        {dismissed.map((m) => (
                                            <li key={m.id} className="rounded-lg border border-warm-border/70 bg-card/50 px-3.5 py-2 dark:border-surface-border dark:bg-surface/40">
                                                {m.my_person.full_name} ↔ {m.other_person.full_name} ({m.other_tree.name})
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}
                        </>
                    )}
                </div>
            </WorkspaceLayout>
        </>
    );
}
