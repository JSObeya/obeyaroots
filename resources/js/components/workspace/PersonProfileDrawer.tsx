import React, { useCallback, useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    X,
    Pencil,
    Trash2,
    Camera,
    Trees,
    MapPin,
    Briefcase,
    Calendar,
    BookOpen,
    Images,
    Plus,
    Unlink,
    UserPlus,
    Link2,
    AlertTriangle,
    FileText,
} from 'lucide-react';
import { PersonFormModal } from './PersonFormModal';
import type { PersonNode, PersonProfilePayload } from '@/types/lineage';

interface PersonProfileDrawerProps {
    personId: number | null;
    onClose: () => void;
    treeId: number;
    canEdit: boolean;
    guestMode: boolean;
    shareToken: string | null;
    allPeople?: Array<{ id: number; full_name: string }>;
    onSelectPerson: (personId: number) => void;
    onShowInTree?: (personId: number) => void;
}

export function PersonProfileDrawer({
    personId,
    onClose,
    treeId,
    canEdit,
    guestMode,
    shareToken,
    allPeople = [],
    onSelectPerson,
    onShowInTree,
}: PersonProfileDrawerProps) {
    const [profile, setProfile] = useState<PersonProfilePayload | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [reloadCounter, setReloadCounter] = useState(0);

    // Sub-modals & inline forms
    const [editOpen, setEditOpen] = useState(false);
    const [addRelRole, setAddRelRole] = useState<'parent' | 'spouse' | 'child' | null>(null);
    const [linkExistingOpen, setLinkExistingOpen] = useState(false);
    const [linkRole, setLinkRole] = useState<'parent' | 'spouse' | 'child'>('parent');
    const [linkTargetId, setLinkTargetId] = useState('');
    const [linkStatus, setLinkStatus] = useState<'married' | 'separated' | 'divorced' | 'widowed'>('married');

    // Inline spouse status editor
    const [editingSpouseRelId, setEditingSpouseRelId] = useState<number | null>(null);
    const [editSpouseStatus, setEditSpouseStatus] = useState<'married' | 'separated' | 'divorced' | 'widowed'>('married');
    const [editSpouseEndDate, setEditSpouseEndDate] = useState('');
    const [editSpouseEndApprox, setEditSpouseEndApprox] = useState('');

    // Inline story form
    const [storyOpen, setStoryOpen] = useState(false);
    const [storyTitle, setStoryTitle] = useState('');
    const [storyAuthor, setStoryAuthor] = useState('');
    const [storyContent, setStoryContent] = useState('');

    // Inline event form
    const [eventOpen, setEventOpen] = useState(false);
    const [eventTitle, setEventTitle] = useState('');
    const [eventType, setEventType] = useState('migration');
    const [eventDate, setEventDate] = useState('');
    const [eventApprox, setEventApprox] = useState('');
    const [eventLocation, setEventLocation] = useState('');
    const [eventLat, setEventLat] = useState('');
    const [eventLng, setEventLng] = useState('');
    const [eventDesc, setEventDesc] = useState('');

    // Delete person confirmation
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [newRootId, setNewRootId] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchProfile = useCallback(async () => {
        if (!personId) return;
        setLoading(true);
        setError(null);
        try {
            const url = guestMode && shareToken
                ? `/shared/${shareToken}/people/${personId}`
                : `/trees/${treeId}/people/${personId}`;
            const res = await fetch(url, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Could not load person profile.');
            const data: PersonProfilePayload = await res.json();
            setProfile(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load profile.');
        } finally {
            setLoading(false);
        }
    }, [personId, treeId, guestMode, shareToken]);

    useEffect(() => {
        if (personId) {
            setDeleteConfirmOpen(false);
            setStoryOpen(false);
            setEventOpen(false);
            setLinkExistingOpen(false);
            fetchProfile();
        } else {
            setProfile(null);
        }
    }, [personId, reloadCounter, fetchProfile]);

    useEffect(() => {
        if (!personId) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !editOpen && !addRelRole) {
                onClose();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [personId, editOpen, addRelRole, onClose]);

    if (!personId) return null;

    const refresh = () => setReloadCounter((c) => c + 1);

    const handlePortraitUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !personId) return;
        const fd = new FormData();
        fd.append('portrait', file);
        router.post(`/trees/${treeId}/people/${personId}/avatar`, fd, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: refresh,
        });
        e.target.value = '';
    };

    const handleRemoveRelationship = (relationshipId: number, label: string) => {
        if (!window.confirm(`Remove the ${label} relationship? Both people will remain in the tree.`)) return;
        router.delete(`/trees/${treeId}/relationships/${relationshipId}`, {
            preserveScroll: true,
            onSuccess: refresh,
        });
    };

    const handleLinkExisting = (e: React.FormEvent) => {
        e.preventDefault();
        if (!linkTargetId || !personId) return;
        const targetNum = Number(linkTargetId);

        let payload: {
            person_id: number;
            related_person_id: number;
            type: 'parent_child' | 'spouse';
            status?: 'married' | 'separated' | 'divorced' | 'widowed';
        };
        if (linkRole === 'parent') {
            payload = { person_id: targetNum, related_person_id: personId, type: 'parent_child' };
        } else if (linkRole === 'child') {
            payload = { person_id: personId, related_person_id: targetNum, type: 'parent_child' };
        } else {
            payload = { person_id: personId, related_person_id: targetNum, type: 'spouse', status: linkStatus };
        }

        router.post(`/trees/${treeId}/relationships`, payload, {
            preserveScroll: true,
            onSuccess: () => {
                setLinkExistingOpen(false);
                setLinkTargetId('');
                setLinkStatus('married');
                refresh();
            },
        });
    };

    const handleUpdateSpouseStatus = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingSpouseRelId) return;
        router.patch(
            `/trees/${treeId}/relationships/${editingSpouseRelId}`,
            {
                status: editSpouseStatus,
                end_date: editSpouseStatus === 'divorced' || editSpouseStatus === 'separated' ? (editSpouseEndDate || null) : null,
                end_date_approx: editSpouseStatus === 'divorced' || editSpouseStatus === 'separated' ? (editSpouseEndApprox || null) : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingSpouseRelId(null);
                    refresh();
                },
            }
        );
    };

    const handleAddStory = (e: React.FormEvent) => {
        e.preventDefault();
        if (!personId) return;
        router.post(
            `/trees/${treeId}/people/${personId}/stories`,
            { title: storyTitle, author_name: storyAuthor || undefined, content: storyContent },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setStoryTitle('');
                    setStoryAuthor('');
                    setStoryContent('');
                    setStoryOpen(false);
                    refresh();
                },
            }
        );
    };

    const handleDeleteStory = (storyId: number) => {
        if (!window.confirm('Delete this memory?')) return;
        router.delete(`/trees/${treeId}/stories/${storyId}`, {
            preserveScroll: true,
            onSuccess: refresh,
        });
    };

    const handleAddEvent = (e: React.FormEvent) => {
        e.preventDefault();
        if (!personId) return;
        router.post(
            `/trees/${treeId}/people/${personId}/events`,
            {
                title: eventTitle,
                event_type: eventType,
                event_date: eventDate || null,
                date_approx: eventApprox || null,
                location: eventLocation || null,
                latitude: eventLat !== '' ? Number(eventLat) : null,
                longitude: eventLng !== '' ? Number(eventLng) : null,
                description: eventDesc || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEventTitle('');
                    setEventDate('');
                    setEventApprox('');
                    setEventLocation('');
                    setEventLat('');
                    setEventLng('');
                    setEventDesc('');
                    setEventOpen(false);
                    refresh();
                },
            }
        );
    };

    const handleDeleteEvent = (eventId: number) => {
        if (!window.confirm('Delete this life event?')) return;
        router.delete(`/trees/${treeId}/events/${eventId}`, {
            preserveScroll: true,
            onSuccess: refresh,
        });
    };

    const handleDetachMedia = (mediaId: number) => {
        if (!personId) return;
        if (!window.confirm('Remove this person’s tag from the media item? The original file and other tags will be preserved.')) return;
        router.delete(`/trees/${treeId}/media/${mediaId}/people/${personId}`, {
            preserveScroll: true,
            onSuccess: refresh,
        });
    };

    const handleDeletePerson = () => {
        if (!personId) return;
        router.delete(`/trees/${treeId}/people/${personId}`, {
            data: newRootId ? { new_root_person_id: Number(newRootId) } : {},
            preserveScroll: true,
            onSuccess: () => {
                setDeleteConfirmOpen(false);
                onClose();
            },
        });
    };

    const handleShowInTree = () => {
        if (!personId) return;
        if (onShowInTree) {
            onShowInTree(personId);
            onClose();
        } else {
            const url = guestMode && shareToken
                ? `/shared/${shareToken}?person=${personId}`
                : `/trees/${treeId}/tree?person=${personId}`;
            router.visit(url);
        }
    };

    const p = profile?.person;

    return (
        <>
            <div
                className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[1px]"
                role="presentation"
                onMouseDown={(e) => {
                    if (e.target === e.currentTarget) onClose();
                }}
            >
                <aside
                    role="dialog"
                    aria-modal="true"
                    aria-label={p ? `${p.full_name} profile` : 'Person profile'}
                    className="flex h-full w-full flex-col overflow-hidden bg-card text-ink shadow-2xl md:max-w-xl md:border-l md:border-warm-border dark:bg-surface dark:text-stone-100 md:dark:border-surface-border"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between gap-3 border-b border-warm-border px-5 py-3.5 dark:border-surface-border">
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleShowInTree}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-warm-border bg-parchment px-3 text-xs font-medium text-forest hover:bg-warm-border/40 dark:border-surface-border dark:bg-charcoal dark:text-gold"
                            >
                                <Trees className="h-4 w-4" aria-hidden="true" />
                                Show in tree
                            </button>
                            {canEdit && p && (
                                <button
                                    type="button"
                                    onClick={() => setEditOpen(true)}
                                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-warm-border px-3 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                >
                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                    Edit
                                </button>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close profile"
                            className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-parchment dark:text-stone-400 dark:hover:bg-charcoal"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="flex-1 overflow-y-auto px-5 py-6">
                        {loading && !profile && (
                            <p className="py-12 text-center text-sm text-ink-muted">Loading profile…</p>
                        )}
                        {error && (
                            <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                                <p>{error}</p>
                                <button type="button" onClick={refresh} className="mt-2 font-medium underline">
                                    Retry
                                </button>
                            </div>
                        )}

                        {p && profile && (
                            <div className="space-y-7">
                                {/* Identity header */}
                                <div className="flex items-start gap-4">
                                    <div className="relative shrink-0">
                                        {p.portrait_url ? (
                                            <img
                                                src={p.portrait_url}
                                                alt={p.full_name}
                                                className="h-20 w-20 rounded-2xl border border-warm-border object-cover dark:border-surface-border"
                                            />
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={!canEdit}
                                                onClick={() => canEdit && fileInputRef.current?.click()}
                                                title={canEdit ? 'Click to upload portrait photo' : p.full_name}
                                                className="flex h-20 w-20 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-dashed border-gold/60 bg-parchment font-display text-xl font-semibold text-forest transition hover:border-forest disabled:cursor-default dark:bg-charcoal dark:text-gold"
                                            >
                                                <span>{p.initials}</span>
                                                {canEdit && <span className="font-sans text-[10px] font-medium text-ink-muted">Add photo</span>}
                                            </button>
                                        )}
                                        {canEdit && (
                                            <>
                                                <input
                                                    ref={fileInputRef}
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    onChange={handlePortraitUpload}
                                                    className="hidden"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => fileInputRef.current?.click()}
                                                    aria-label="Upload portrait"
                                                    title="Upload portrait"
                                                    className="absolute -right-1.5 -bottom-1.5 flex h-8 w-8 items-center justify-center rounded-full border border-warm-border bg-card text-ink shadow-sm hover:bg-parchment dark:border-surface-border dark:bg-surface dark:text-stone-100"
                                                >
                                                    <Camera className="h-3.5 w-3.5" />
                                                </button>
                                            </>
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="font-display text-2xl font-semibold text-ink dark:text-stone-100">
                                                {p.full_name}
                                            </h2>
                                            {p.is_root && (
                                                <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-xs font-medium text-gold">
                                                    Root
                                                </span>
                                            )}
                                        </div>
                                        {(p.maiden_name || p.preferred_name) && (
                                            <p className="mt-0.5 text-sm text-ink-muted dark:text-stone-400">
                                                {[
                                                    p.maiden_name ? `née ${p.maiden_name}` : null,
                                                    p.preferred_name ? `Known as “${p.preferred_name}”` : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                        )}
                                        <p className="mt-1 text-sm font-medium text-forest dark:text-gold">
                                            {p.lifespan}
                                            {p.age !== null && (
                                                <span className="font-normal text-ink-muted dark:text-stone-400">
                                                    {' '}· {p.is_living ? `Age ${p.age}` : `Lived ${p.age} years`}
                                                </span>
                                            )}
                                        </p>
                                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-ink-muted dark:text-stone-400">
                                            <span className="rounded-md bg-parchment px-2 py-0.5 capitalize dark:bg-charcoal">
                                                {p.branch} branch
                                            </span>
                                            {p.is_living === true && (
                                                <span className="rounded-md bg-forest/10 px-2 py-0.5 text-forest dark:bg-gold/15 dark:text-gold">
                                                    Living
                                                </span>
                                            )}
                                            {p.is_living === false && (
                                                <span className="rounded-md bg-parchment px-2 py-0.5 dark:bg-charcoal">
                                                    Deceased
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Key facts */}
                                <dl className="grid gap-3 rounded-xl border border-warm-border bg-parchment/60 p-4 text-sm sm:grid-cols-2 dark:border-surface-border dark:bg-charcoal/60">
                                    {p.birth_place && (
                                        <div className="flex items-start gap-2">
                                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest dark:text-gold" />
                                            <div>
                                                <dt className="text-xs text-ink-muted dark:text-stone-400">Birthplace</dt>
                                                <dd className="font-medium">{p.birth_place}</dd>
                                            </div>
                                        </div>
                                    )}
                                    {p.death_place && (
                                        <div className="flex items-start gap-2">
                                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                                            <div>
                                                <dt className="text-xs text-ink-muted dark:text-stone-400">Place of passing</dt>
                                                <dd className="font-medium">{p.death_place}</dd>
                                            </div>
                                        </div>
                                    )}
                                    {p.occupation && (
                                        <div className="flex items-start gap-2">
                                            <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-forest dark:text-gold" />
                                            <div>
                                                <dt className="text-xs text-ink-muted dark:text-stone-400">Occupation</dt>
                                                <dd className="font-medium">{p.occupation}</dd>
                                            </div>
                                        </div>
                                    )}
                                    {!p.birth_place && !p.death_place && !p.occupation && (
                                        <p className="text-xs text-ink-muted sm:col-span-2">
                                            {guestMode && p.is_masked
                                                ? 'Living person details are hidden on guest share links.'
                                                : 'No locations or occupation recorded yet.'}
                                        </p>
                                    )}
                                </dl>

                                {p.biography && (
                                    <section>
                                        <h3 className="font-display text-base font-semibold">Biography</h3>
                                        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-muted dark:text-stone-300">
                                            {p.biography}
                                        </p>
                                    </section>
                                )}

                                {/* Family Connections */}
                                <section className="space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="font-display text-base font-semibold">Immediate Family</h3>
                                        {canEdit && (
                                            <div className="flex flex-wrap gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setAddRelRole('parent')}
                                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-warm-border px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                                >
                                                    <UserPlus className="h-3.5 w-3.5" /> + Parent
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setAddRelRole('spouse')}
                                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-warm-border px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                                >
                                                    <UserPlus className="h-3.5 w-3.5" /> + Partner
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setAddRelRole('child')}
                                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-warm-border px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                                >
                                                    <UserPlus className="h-3.5 w-3.5" /> + Child
                                                </button>
                                                {allPeople.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setLinkExistingOpen((v) => !v)}
                                                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-forest/40 px-2.5 text-xs font-medium text-forest hover:bg-forest/5 dark:border-gold/40 dark:text-gold"
                                                    >
                                                        <Link2 className="h-3.5 w-3.5" /> Link existing
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {linkExistingOpen && canEdit && (
                                        <form onSubmit={handleLinkExisting} className="rounded-xl border border-warm-border bg-parchment p-3.5 text-sm dark:border-surface-border dark:bg-charcoal">
                                            <p className="font-medium">Link an existing person in this tree</p>
                                            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                                                <select
                                                    value={linkRole}
                                                    onChange={(e) => setLinkRole(e.target.value as 'parent' | 'spouse' | 'child')}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-2.5 dark:border-surface-border dark:bg-surface"
                                                >
                                                    <option value="parent">Is parent of {p.first_name}</option>
                                                    <option value="spouse">Is partner/spouse of {p.first_name}</option>
                                                    <option value="child">Is child of {p.first_name}</option>
                                                </select>
                                                <select
                                                    required
                                                    value={linkTargetId}
                                                    onChange={(e) => setLinkTargetId(e.target.value)}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-2.5 dark:border-surface-border dark:bg-surface"
                                                >
                                                    <option value="">Select person…</option>
                                                    {allPeople
                                                        .filter((item) => item.id !== p.id)
                                                        .map((item) => (
                                                            <option key={item.id} value={item.id}>
                                                                {item.full_name}
                                                            </option>
                                                        ))}
                                                </select>
                                            </div>
                                            {linkRole === 'spouse' && (
                                                <div className="mt-2.5">
                                                    <label className="block text-xs font-medium text-ink-muted">Relationship status</label>
                                                    <select
                                                        value={linkStatus}
                                                        onChange={(e) => setLinkStatus(e.target.value as 'married' | 'separated' | 'divorced' | 'widowed')}
                                                        className="mt-1 min-h-[40px] w-full rounded-lg border border-warm-border bg-card px-2.5 dark:border-surface-border dark:bg-surface"
                                                    >
                                                        <option value="married">Married</option>
                                                        <option value="separated">Separated</option>
                                                        <option value="divorced">Divorced</option>
                                                        <option value="widowed">Widowed</option>
                                                    </select>
                                                </div>
                                            )}
                                            <div className="mt-3 flex justify-end gap-2">
                                                <button type="button" onClick={() => setLinkExistingOpen(false)} className="px-3 py-1.5 text-xs">
                                                    Cancel
                                                </button>
                                                <button type="submit" className="rounded-lg bg-forest px-3.5 py-1.5 text-xs font-medium text-white dark:bg-gold dark:text-charcoal">
                                                    Save link
                                                </button>
                                            </div>
                                        </form>
                                    )}

                                    <RelativeGroup
                                        label="Parents"
                                        items={profile.parents.map((x) => ({ person: x.person, relId: x.relationship_id }))}
                                        canEdit={canEdit}
                                        onSelect={onSelectPerson}
                                        onUnlink={(relId) => handleRemoveRelationship(relId, 'parent')}
                                    />
                                    <RelativeGroup
                                        label="Partners"
                                        items={profile.spouses.map((x) => {
                                            const st = x.status || 'married';
                                            const statusLabel =
                                                st === 'divorced'
                                                    ? 'Divorced'
                                                    : st === 'separated'
                                                      ? 'Separated'
                                                      : st === 'widowed'
                                                        ? 'Widowed'
                                                        : 'Married';
                                            const endStr = x.end_date_approx || x.end_date;
                                            return {
                                                person: x.person,
                                                relId: x.relationship_id,
                                                badge: st !== 'married' ? statusLabel : undefined,
                                                badgeTone: st === 'divorced' || st === 'separated' ? 'amber' : 'neutral',
                                                extra: [
                                                    x.marriage_date_approx || x.marriage_date,
                                                    x.marriage_place,
                                                    endStr ? `${statusLabel} ${endStr}` : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · '),
                                            };
                                        })}
                                        canEdit={canEdit}
                                        onSelect={onSelectPerson}
                                        onEditStatus={(relId) => {
                                            const found = profile.spouses.find((s) => s.relationship_id === relId);
                                            if (!found) return;
                                            setEditingSpouseRelId(relId);
                                            setEditSpouseStatus((found.status as 'married' | 'separated' | 'divorced' | 'widowed') || 'married');
                                            setEditSpouseEndDate(found.end_date || '');
                                            setEditSpouseEndApprox(found.end_date_approx || '');
                                        }}
                                        onUnlink={(relId) => handleRemoveRelationship(relId, 'partner')}
                                    />

                                    {editingSpouseRelId && canEdit && (
                                        <form
                                            onSubmit={handleUpdateSpouseStatus}
                                            className="rounded-xl border border-gold/40 bg-parchment p-3.5 text-sm dark:border-surface-border dark:bg-charcoal"
                                        >
                                            <p className="font-medium">Update partner relationship status</p>
                                            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                                                <select
                                                    value={editSpouseStatus}
                                                    onChange={(e) => setEditSpouseStatus(e.target.value as 'married' | 'separated' | 'divorced' | 'widowed')}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-2.5 sm:col-span-2 dark:border-surface-border dark:bg-surface"
                                                >
                                                    <option value="married">Married</option>
                                                    <option value="separated">Separated</option>
                                                    <option value="divorced">Divorced</option>
                                                    <option value="widowed">Widowed</option>
                                                </select>
                                                {(editSpouseStatus === 'divorced' || editSpouseStatus === 'separated') && (
                                                    <>
                                                        <input
                                                            type="date"
                                                            value={editSpouseEndDate}
                                                            onChange={(e) => setEditSpouseEndDate(e.target.value)}
                                                            aria-label="Separation or divorce date"
                                                            className="min-h-[40px] rounded-lg border border-warm-border bg-card px-2.5 dark:border-surface-border dark:bg-surface"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="Approx. date (e.g., c. 2010)"
                                                            value={editSpouseEndApprox}
                                                            onChange={(e) => setEditSpouseEndApprox(e.target.value)}
                                                            className="min-h-[40px] rounded-lg border border-warm-border bg-card px-2.5 dark:border-surface-border dark:bg-surface"
                                                        />
                                                    </>
                                                )}
                                            </div>
                                            <div className="mt-3 flex justify-end gap-2">
                                                <button type="button" onClick={() => setEditingSpouseRelId(null)} className="px-3 py-1.5 text-xs">
                                                    Cancel
                                                </button>
                                                <button type="submit" className="rounded-lg bg-forest px-3.5 py-1.5 text-xs font-medium text-white dark:bg-gold dark:text-charcoal">
                                                    Save status
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                    <RelativeGroup
                                        label="Siblings"
                                        items={profile.siblings.map((s) => ({ person: s }))}
                                        canEdit={false}
                                        onSelect={onSelectPerson}
                                    />
                                    <RelativeGroup
                                        label="Children"
                                        items={profile.children.map((x) => ({ person: x.person, relId: x.relationship_id }))}
                                        canEdit={canEdit}
                                        onSelect={onSelectPerson}
                                        onUnlink={(relId) => handleRemoveRelationship(relId, 'child')}
                                    />
                                </section>

                                {/* Life Events */}
                                <section>
                                    <div className="flex items-center justify-between">
                                        <h3 className="inline-flex items-center gap-2 font-display text-base font-semibold">
                                            <Calendar className="h-4 w-4 text-forest dark:text-gold" />
                                            Life Events ({profile.life_events.length})
                                        </h3>
                                        {canEdit && (
                                            <button
                                                type="button"
                                                onClick={() => setEventOpen((v) => !v)}
                                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-warm-border px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                            >
                                                <Plus className="h-3.5 w-3.5" /> Add event
                                            </button>
                                        )}
                                    </div>

                                    {eventOpen && canEdit && (
                                        <form onSubmit={handleAddEvent} className="mt-3 space-y-3 rounded-xl border border-warm-border bg-parchment p-4 text-sm dark:border-surface-border dark:bg-charcoal">
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder="Event title (e.g., Moved to London)"
                                                    value={eventTitle}
                                                    onChange={(e) => setEventTitle(e.target.value)}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                                />
                                                <select
                                                    value={eventType}
                                                    onChange={(e) => setEventType(e.target.value)}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                                >
                                                    <option value="migration">Migration</option>
                                                    <option value="education">Education</option>
                                                    <option value="career">Career</option>
                                                    <option value="marriage">Marriage</option>
                                                    <option value="military">Military service</option>
                                                    <option value="milestone">Milestone</option>
                                                </select>
                                                <input
                                                    type="date"
                                                    value={eventDate}
                                                    onChange={(e) => setEventDate(e.target.value)}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Approx. date (e.g., c. 1974)"
                                                    value={eventApprox}
                                                    onChange={(e) => setEventApprox(e.target.value)}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Location (City, Country)"
                                                    value={eventLocation}
                                                    onChange={(e) => setEventLocation(e.target.value)}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-3 sm:col-span-2 dark:border-surface-border dark:bg-surface"
                                                />
                                                <input
                                                    type="number"
                                                    step="any"
                                                    min="-90"
                                                    max="90"
                                                    placeholder="Latitude (optional)"
                                                    value={eventLat}
                                                    onChange={(e) => setEventLat(e.target.value)}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                                />
                                                <input
                                                    type="number"
                                                    step="any"
                                                    min="-180"
                                                    max="180"
                                                    placeholder="Longitude (optional)"
                                                    value={eventLng}
                                                    onChange={(e) => setEventLng(e.target.value)}
                                                    className="min-h-[40px] rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                                />
                                            </div>
                                            <textarea
                                                rows={2}
                                                placeholder="Description (optional)"
                                                value={eventDesc}
                                                onChange={(e) => setEventDesc(e.target.value)}
                                                className="w-full rounded-lg border border-warm-border bg-card px-3 py-2 dark:border-surface-border dark:bg-surface"
                                            />
                                            <div className="flex justify-end gap-2">
                                                <button type="button" onClick={() => setEventOpen(false)} className="px-3 py-1.5 text-xs">Cancel</button>
                                                <button type="submit" className="rounded-lg bg-forest px-3.5 py-1.5 text-xs font-medium text-white dark:bg-gold dark:text-charcoal">
                                                    Save event
                                                </button>
                                            </div>
                                        </form>
                                    )}

                                    {profile.life_events.length === 0 ? (
                                        <p className="mt-2 text-xs text-ink-muted">No life events recorded yet.</p>
                                    ) : (
                                        <ul className="mt-2.5 space-y-2">
                                            {profile.life_events.map((ev) => (
                                                <li key={ev.id} className="flex items-start justify-between gap-2 rounded-xl border border-warm-border p-3 text-sm dark:border-surface-border">
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="font-medium">{ev.title}</span>
                                                            <span className="rounded bg-parchment px-1.5 py-0.5 text-[11px] capitalize text-ink-muted dark:bg-charcoal">
                                                                {ev.event_type}
                                                            </span>
                                                        </div>
                                                        <p className="mt-0.5 text-xs text-ink-muted dark:text-stone-400">
                                                            {ev.display_date}
                                                            {ev.location ? ` · ${ev.location}` : ''}
                                                        </p>
                                                        {ev.description && <p className="mt-1 text-xs text-ink-muted dark:text-stone-300">{ev.description}</p>}
                                                    </div>
                                                    {canEdit && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteEvent(ev.id)}
                                                            aria-label={`Delete ${ev.title}`}
                                                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-red-600"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </section>

                                {/* Memories & Stories */}
                                {!guestMode && (
                                    <section>
                                        <div className="flex items-center justify-between">
                                            <h3 className="inline-flex items-center gap-2 font-display text-base font-semibold">
                                                <BookOpen className="h-4 w-4 text-forest dark:text-gold" />
                                                Stories & Memories ({profile.stories.length})
                                            </h3>
                                            {canEdit && (
                                                <button
                                                    type="button"
                                                    onClick={() => setStoryOpen((v) => !v)}
                                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-warm-border px-2.5 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal"
                                                >
                                                    <Plus className="h-3.5 w-3.5" /> Add story
                                                </button>
                                            )}
                                        </div>

                                        {storyOpen && canEdit && (
                                            <form onSubmit={handleAddStory} className="mt-3 space-y-3 rounded-xl border border-warm-border bg-parchment p-4 text-sm dark:border-surface-border dark:bg-charcoal">
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder="Memory title"
                                                    value={storyTitle}
                                                    onChange={(e) => setStoryTitle(e.target.value)}
                                                    className="min-h-[40px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Attributed to (defaults to your name)"
                                                    value={storyAuthor}
                                                    onChange={(e) => setStoryAuthor(e.target.value)}
                                                    className="min-h-[40px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-surface"
                                                />
                                                <textarea
                                                    rows={3}
                                                    required
                                                    placeholder="Write the memory or story…"
                                                    value={storyContent}
                                                    onChange={(e) => setStoryContent(e.target.value)}
                                                    className="w-full rounded-lg border border-warm-border bg-card px-3 py-2 dark:border-surface-border dark:bg-surface"
                                                />
                                                <div className="flex justify-end gap-2">
                                                    <button type="button" onClick={() => setStoryOpen(false)} className="px-3 py-1.5 text-xs">Cancel</button>
                                                    <button type="submit" className="rounded-lg bg-forest px-3.5 py-1.5 text-xs font-medium text-white dark:bg-gold dark:text-charcoal">
                                                        Save memory
                                                    </button>
                                                </div>
                                            </form>
                                        )}

                                        {profile.stories.length === 0 ? (
                                            <p className="mt-2 text-xs text-ink-muted">No stories recorded yet.</p>
                                        ) : (
                                            <div className="mt-2.5 space-y-3">
                                                {profile.stories.map((st) => (
                                                    <article key={st.id} className="rounded-xl border border-warm-border bg-parchment/50 p-4 dark:border-surface-border dark:bg-charcoal/50">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div>
                                                                <h4 className="font-display text-base font-semibold">{st.title}</h4>
                                                                <p className="text-xs text-ink-muted dark:text-stone-400">Recorded by {st.author_name}</p>
                                                            </div>
                                                            {canEdit && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteStory(st.id)}
                                                                    aria-label={`Delete story ${st.title}`}
                                                                    className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:text-red-600"
                                                                >
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                </button>
                                                            )}
                                                        </div>
                                                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink dark:text-stone-200">
                                                            {st.content}
                                                        </p>
                                                    </article>
                                                ))}
                                            </div>
                                        )}
                                    </section>
                                )}

                                {/* Tagged Media */}
                                {!guestMode && (
                                    <section>
                                        <h3 className="inline-flex items-center gap-2 font-display text-base font-semibold">
                                            <Images className="h-4 w-4 text-forest dark:text-gold" />
                                            Tagged Media ({profile.media_items.length})
                                        </h3>
                                        {profile.media_items.length === 0 ? (
                                            <p className="mt-2 text-xs text-ink-muted">No photos or documents tagged yet.</p>
                                        ) : (
                                            <div className="mt-2.5 grid grid-cols-2 gap-3">
                                                {profile.media_items.map((m) => (
                                                    <div key={m.id} className="group relative overflow-hidden rounded-xl border border-warm-border bg-parchment dark:border-surface-border dark:bg-charcoal">
                                                        <button
                                                            type="button"
                                                            onClick={() => router.visit(`/trees/${treeId}/gallery?media=${m.id}`)}
                                                            className="block w-full text-left"
                                                        >
                                                            {m.thumbnail_url ? (
                                                                <img
                                                                    src={m.thumbnail_url}
                                                                    alt={m.title}
                                                                    loading="lazy"
                                                                    className="h-28 w-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="flex h-28 items-center justify-center bg-warm-border/30">
                                                                    <FileText className="h-8 w-8 text-ink-muted" />
                                                                </div>
                                                            )}
                                                            <div className="p-2.5">
                                                                <p className="truncate text-xs font-medium">{m.title}</p>
                                                                <p className="text-[11px] text-ink-muted">{m.year || m.album}</p>
                                                            </div>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDetachMedia(m.id)}
                                                                title="Remove tag from this person"
                                                                aria-label={`Untag ${p.full_name} from ${m.title}`}
                                                                className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white opacity-90 hover:bg-red-600"
                                                            >
                                                                <Unlink className="h-3.5 w-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </section>
                                )}

                                {/* Delete Person */}
                                {canEdit && profile.deletion_impact && (
                                    <section className="border-t border-warm-border pt-5 dark:border-surface-border">
                                        {!deleteConfirmOpen ? (
                                            <button
                                                type="button"
                                                onClick={() => setDeleteConfirmOpen(true)}
                                                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-red-300 px-3.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                Delete person from tree
                                            </button>
                                        ) : (
                                            <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-950 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
                                                <div className="flex items-center gap-2 font-semibold">
                                                    <AlertTriangle className="h-4 w-4 text-red-600" />
                                                    Confirm deleting {p.full_name}
                                                </div>
                                                <p className="mt-1.5 text-xs">
                                                    This permanently deletes this person along with{' '}
                                                    <strong>{profile.deletion_impact.relationships_count}</strong> relationships,{' '}
                                                    <strong>{profile.deletion_impact.events_count}</strong> life events,{' '}
                                                    <strong>{profile.deletion_impact.stories_count}</strong> stories, and removes{' '}
                                                    <strong>{profile.deletion_impact.media_tags_count}</strong> media tags (original media files remain intact).
                                                </p>

                                                {profile.deletion_impact.is_root && allPeople.length > 1 && (
                                                    <div className="mt-3">
                                                        <label htmlFor="reassign-root" className="block text-xs font-medium">
                                                            Reassign tree root person before deleting:
                                                        </label>
                                                        <select
                                                            id="reassign-root"
                                                            value={newRootId}
                                                            onChange={(e) => setNewRootId(e.target.value)}
                                                            className="mt-1 min-h-[40px] w-full rounded-lg border border-red-300 bg-white px-2.5 text-xs text-ink dark:bg-charcoal dark:text-stone-100"
                                                        >
                                                            <option value="">Auto-assign another person</option>
                                                            {allPeople
                                                                .filter((x) => x.id !== p.id)
                                                                .map((x) => (
                                                                    <option key={x.id} value={x.id}>
                                                                        {x.full_name}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                    </div>
                                                )}

                                                <div className="mt-4 flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteConfirmOpen(false)}
                                                        className="rounded-lg border border-warm-border bg-white px-3 py-1.5 text-xs font-medium text-ink dark:bg-surface dark:text-stone-100"
                                                    >
                                                        Cancel
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={handleDeletePerson}
                                                        className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                                                    >
                                                        Permanently delete
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </section>
                                )}
                            </div>
                        )}
                    </div>
                </aside>
            </div>

            {/* Edit Person Modal */}
            {p && (
                <PersonFormModal
                    open={editOpen}
                    onClose={() => setEditOpen(false)}
                    treeId={treeId}
                    mode="edit"
                    person={p}
                    onSaved={refresh}
                />
            )}

            {/* Add Parent / Spouse / Child Modal */}
            {p && addRelRole && (
                <PersonFormModal
                    open={Boolean(addRelRole)}
                    onClose={() => setAddRelRole(null)}
                    treeId={treeId}
                    mode="create"
                    relationContext={{
                        anchorPersonId: p.id,
                        anchorPersonName: p.full_name,
                        role: addRelRole,
                    }}
                    onSaved={refresh}
                    onSelectExisting={(id) => {
                        setAddRelRole(null);
                        onSelectPerson(id);
                    }}
                />
            )}
        </>
    );
}

function RelativeGroup({
    label,
    items,
    canEdit,
    onSelect,
    onEditStatus,
    onUnlink,
}: {
    label: string;
    items: Array<{ person: PersonNode; relId?: number; extra?: string; badge?: string; badgeTone?: 'amber' | 'neutral' }>;
    canEdit: boolean;
    onSelect: (id: number) => void;
    onEditStatus?: (relId: number) => void;
    onUnlink?: (relId: number) => void;
}) {
    if (items.length === 0) return null;
    return (
        <div>
            <h4 className="text-xs font-semibold tracking-wider text-ink-muted uppercase dark:text-stone-400">
                {label}
            </h4>
            <ul className="mt-1.5 space-y-1.5">
                {items.map(({ person, relId, extra, badge, badgeTone }) => (
                    <li
                        key={`${label}-${person.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-warm-border bg-parchment/40 px-3 py-2 dark:border-surface-border dark:bg-charcoal/40"
                    >
                        <button
                            type="button"
                            onClick={() => onSelect(person.id)}
                            className="min-w-0 flex-1 text-left hover:text-forest dark:hover:text-gold"
                        >
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-sm font-medium">{person.full_name}</span>
                                {badge && (
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                            badgeTone === 'amber'
                                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                                : 'bg-parchment text-ink-muted dark:bg-charcoal dark:text-stone-300'
                                        }`}
                                    >
                                        {badge}
                                    </span>
                                )}
                            </div>
                            <div className="truncate text-xs text-ink-muted dark:text-stone-400">
                                {person.lifespan}
                                {extra ? ` · ${extra}` : ''}
                            </div>
                        </button>
                        <div className="flex shrink-0 items-center gap-1">
                            {canEdit && relId && onEditStatus && (
                                <button
                                    type="button"
                                    onClick={() => onEditStatus(relId)}
                                    title="Edit partner status (Married / Separated / Divorced)"
                                    aria-label={`Edit relationship status with ${person.full_name}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-parchment hover:text-forest dark:hover:bg-charcoal dark:hover:text-gold"
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                </button>
                            )}
                            {canEdit && relId && onUnlink && (
                                <button
                                    type="button"
                                    onClick={() => onUnlink(relId)}
                                    title="Remove relationship (keeps person in tree)"
                                    aria-label={`Remove relationship with ${person.full_name}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                                >
                                    <Unlink className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
