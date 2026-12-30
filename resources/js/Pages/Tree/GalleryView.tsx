import React, { useEffect, useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Upload,
    Images,
    FileText,
    Download,
    ChevronLeft,
    ChevronRight,
    X,
    Pencil,
    Trash2,
    Lock,
    Tag,
} from 'lucide-react';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import { Modal } from '@/components/ui/Modal';
import type { MediaItemRecord, WorkspacePageProps } from '@/types/lineage';

interface GalleryViewProps extends WorkspacePageProps {
    mediaItems: MediaItemRecord[];
    peopleOptions: Array<{ id: number; full_name: string }>;
    albums: string[];
}

export default function GalleryView({
    tree,
    accessibleTrees,
    guestMode,
    shareToken,
    initialPersonId,
    mediaItems,
    peopleOptions,
    albums,
}: GalleryViewProps) {
    const [selectedPersonId, setSelectedPersonId] = useState<number | null>(initialPersonId);

    // Filters
    const [albumFilter, setAlbumFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [decadeFilter, setDecadeFilter] = useState('all');
    const [personFilter, setPersonFilter] = useState('all');

    // Upload & Edit modals
    const [uploadOpen, setUploadOpen] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [editingMedia, setEditingMedia] = useState<MediaItemRecord | null>(null);

    // Full-screen Lightbox
    const [lightboxId, setLightboxId] = useState<number | null>(() => {
        if (typeof window === 'undefined') return null;
        const m = new URLSearchParams(window.location.search).get('media');
        return m ? Number(m) : null;
    });

    const uploadForm = useForm({
        file: null as File | null,
        title: '',
        caption: '',
        media_type: 'photo' as 'photo' | 'document' | 'certificate',
        year: '',
        location: '',
        album: 'General',
        person_ids: [] as number[],
    });

    const editForm = useForm({
        title: '',
        caption: '',
        media_type: 'photo' as 'photo' | 'document' | 'certificate',
        year: '',
        location: '',
        album: 'General',
        person_ids: [] as number[],
    });

    const decades = useMemo(() => {
        const set = new Set<number>();
        mediaItems.forEach((m) => {
            if (m.year) set.add(Math.floor(m.year / 10) * 10);
        });
        return Array.from(set).sort((a, b) => a - b);
    }, [mediaItems]);

    const filtered = useMemo(() => {
        return mediaItems.filter((m) => {
            if (albumFilter !== 'all' && m.album !== albumFilter) return false;
            if (typeFilter !== 'all' && m.media_type !== typeFilter) return false;
            if (decadeFilter !== 'all') {
                const dec = Number(decadeFilter);
                if (!m.year || Math.floor(m.year / 10) * 10 !== dec) return false;
            }
            if (personFilter !== 'all') {
                const pid = Number(personFilter);
                if (!m.tagged_people.some((tp) => tp.id === pid)) return false;
            }
            return true;
        });
    }, [mediaItems, albumFilter, typeFilter, decadeFilter, personFilter]);

    const lightboxIndex = useMemo(
        () => (lightboxId ? filtered.findIndex((m) => m.id === lightboxId) : -1),
        [filtered, lightboxId]
    );
    const activeMedia = lightboxIndex >= 0 ? filtered[lightboxIndex] : mediaItems.find((m) => m.id === lightboxId) || null;

    // Keyboard navigation in lightbox
    useEffect(() => {
        if (!activeMedia) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setLightboxId(null);
            if (e.key === 'ArrowRight' && filtered.length > 1) {
                const next = (lightboxIndex + 1) % filtered.length;
                setLightboxId(filtered[next].id);
            }
            if (e.key === 'ArrowLeft' && filtered.length > 1) {
                const prev = (lightboxIndex - 1 + filtered.length) % filtered.length;
                setLightboxId(filtered[prev].id);
            }
        };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [activeMedia, filtered, lightboxIndex]);

    const handleFileSelect = (file: File | null) => {
        if (!file) return;
        uploadForm.setData((prev) => ({
            ...prev,
            file,
            title: prev.title || file.name.replace(/\.[^.]+$/, ''),
            media_type: file.type === 'application/pdf' ? 'document' : prev.media_type,
        }));
    };

    const toggleUploadPerson = (id: number) => {
        uploadForm.setData(
            'person_ids',
            uploadForm.data.person_ids.includes(id)
                ? uploadForm.data.person_ids.filter((x) => x !== id)
                : [...uploadForm.data.person_ids, id]
        );
    };

    const submitUpload = (e: React.FormEvent) => {
        e.preventDefault();
        uploadForm.post(`/trees/${tree.id}/media`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setUploadOpen(false);
                uploadForm.reset();
            },
        });
    };

    const openEdit = (m: MediaItemRecord) => {
        setEditingMedia(m);
        editForm.setData({
            title: m.title,
            caption: m.caption || '',
            media_type: m.media_type,
            year: m.year ? String(m.year) : '',
            location: m.location || '',
            album: m.album || 'General',
            person_ids: m.tagged_people.map((tp) => tp.id),
        });
    };

    const submitEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingMedia) return;
        editForm.patch(`/trees/${tree.id}/media/${editingMedia.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingMedia(null),
        });
    };

    const handleDelete = (m: MediaItemRecord) => {
        if (!window.confirm(`Permanently delete “${m.title}”?`)) return;
        router.delete(`/trees/${tree.id}/media/${m.id}`, {
            preserveScroll: true,
            onSuccess: () => setLightboxId(null),
        });
    };

    return (
        <>
            <Head title={`${tree.name} — Gallery`} />
            <WorkspaceLayout
                tree={tree}
                accessibleTrees={accessibleTrees}
                activeTab="gallery"
                guestMode={guestMode}
                shareToken={shareToken}
                initialPersonId={initialPersonId}
                allPeople={peopleOptions}
                selectedPersonId={selectedPersonId}
                onSelectPerson={setSelectedPersonId}
            >
                <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <h1 className="font-display text-2xl font-semibold sm:text-3xl">Gallery & Heirloom Vault</h1>
                            <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                                Family photographs, letters, and certificates stored privately outside the web root.
                            </p>
                        </div>
                        {tree.can_edit && (
                            <button
                                type="button"
                                onClick={() => setUploadOpen(true)}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-forest px-4 text-sm font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                            >
                                <Upload className="h-4 w-4" />
                                Upload media
                            </button>
                        )}
                    </div>

                    {guestMode ? (
                        <div className="mt-10 rounded-2xl border border-warm-border bg-card p-10 text-center dark:border-surface-border dark:bg-surface">
                            <Lock className="mx-auto h-8 w-8 text-gold" />
                            <h2 className="mt-3 font-display text-xl font-semibold">Private media is hidden for guests</h2>
                            <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted dark:text-stone-400">
                                Family photographs and documents are only visible to signed-in family collaborators.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Filters */}
                            <div className="mt-6 grid gap-3 rounded-xl border border-warm-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-surface-border dark:bg-surface">
                                <div>
                                    <label htmlFor="gal-album" className="block text-xs font-medium text-ink-muted">Album</label>
                                    <select
                                        id="gal-album"
                                        value={albumFilter}
                                        onChange={(e) => setAlbumFilter(e.target.value)}
                                        className="mt-1 min-h-[40px] w-full rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                                    >
                                        <option value="all">All albums</option>
                                        {albums.map((a) => (
                                            <option key={a} value={a}>{a}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="gal-type" className="block text-xs font-medium text-ink-muted">Media type</label>
                                    <select
                                        id="gal-type"
                                        value={typeFilter}
                                        onChange={(e) => setTypeFilter(e.target.value)}
                                        className="mt-1 min-h-[40px] w-full rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                                    >
                                        <option value="all">All types</option>
                                        <option value="photo">Photographs</option>
                                        <option value="document">Documents</option>
                                        <option value="certificate">Certificates</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="gal-decade" className="block text-xs font-medium text-ink-muted">Decade</label>
                                    <select
                                        id="gal-decade"
                                        value={decadeFilter}
                                        onChange={(e) => setDecadeFilter(e.target.value)}
                                        className="mt-1 min-h-[40px] w-full rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                                    >
                                        <option value="all">All decades</option>
                                        {decades.map((d) => (
                                            <option key={d} value={d}>{d}s</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="gal-person" className="block text-xs font-medium text-ink-muted">Tagged person</label>
                                    <select
                                        id="gal-person"
                                        value={personFilter}
                                        onChange={(e) => setPersonFilter(e.target.value)}
                                        className="mt-1 min-h-[40px] w-full rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                                    >
                                        <option value="all">Everyone</option>
                                        {peopleOptions.map((p) => (
                                            <option key={p.id} value={p.id}>{p.full_name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Grid */}
                            {filtered.length === 0 ? (
                                <div className="mt-8 rounded-2xl border border-dashed border-warm-border bg-card/60 p-12 text-center dark:border-surface-border dark:bg-surface/60">
                                    <Images className="mx-auto h-10 w-10 text-ink-muted/60" />
                                    <h2 className="mt-3 font-display text-lg font-semibold">No media items match</h2>
                                    <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                                        {mediaItems.length === 0
                                            ? 'Upload your first family photograph, certificate, or heirloom PDF.'
                                            : 'Try clearing one of the filters above.'}
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                                    {filtered.map((item) => (
                                        <article
                                            key={item.id}
                                            className="group overflow-hidden rounded-2xl border border-warm-border bg-card transition hover:border-forest/50 dark:border-surface-border dark:bg-surface dark:hover:border-gold/50"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => setLightboxId(item.id)}
                                                className="block w-full text-left"
                                            >
                                                <div className="relative aspect-[4/3] overflow-hidden bg-parchment dark:bg-charcoal">
                                                    {item.thumbnail_url ? (
                                                        <img
                                                            src={item.thumbnail_url}
                                                            alt={item.title}
                                                            loading="lazy"
                                                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-muted">
                                                            <FileText className="h-10 w-10" />
                                                            <span className="text-xs uppercase">{item.media_type}</span>
                                                        </div>
                                                    )}
                                                    <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-medium text-white capitalize">
                                                        {item.media_type}
                                                    </span>
                                                </div>
                                                <div className="p-3.5">
                                                    <h2 className="truncate font-display text-base font-semibold">{item.title}</h2>
                                                    <p className="mt-0.5 truncate text-xs text-ink-muted dark:text-stone-400">
                                                        {[item.year, item.location, item.album].filter(Boolean).join(' · ')}
                                                    </p>
                                                    {item.tagged_people.length > 0 && (
                                                        <p className="mt-2 truncate text-xs text-forest dark:text-gold">
                                                            <Tag className="mr-1 inline h-3 w-3" />
                                                            {item.tagged_people.map((tp) => tp.full_name).join(', ')}
                                                        </p>
                                                    )}
                                                </div>
                                            </button>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Upload Media Modal */}
                <Modal
                    open={uploadOpen}
                    onClose={() => setUploadOpen(false)}
                    title="Upload photograph or document"
                    description="Accepted formats: JPEG, PNG, WebP, or PDF (max 10 MB). GPS metadata is stripped from display copies."
                    maxWidth="xl"
                >
                    <form onSubmit={submitUpload} className="space-y-4">
                        <div
                            onDragOver={(e) => {
                                e.preventDefault();
                                setDragActive(true);
                            }}
                            onDragLeave={() => setDragActive(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setDragActive(false);
                                handleFileSelect(e.dataTransfer.files?.[0] || null);
                            }}
                            className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
                                dragActive
                                    ? 'border-forest bg-forest/5 dark:border-gold dark:bg-gold/10'
                                    : 'border-warm-border bg-parchment/50 dark:border-surface-border dark:bg-charcoal/50'
                            }`}
                        >
                            <Upload className="mx-auto h-7 w-7 text-ink-muted" />
                            <p className="mt-2 text-sm font-medium">
                                {uploadForm.data.file ? uploadForm.data.file.name : 'Drag and drop a file here, or choose from device'}
                            </p>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                                className="mt-3 text-xs"
                            />
                            {uploadForm.errors.file && <p className="mt-2 text-xs text-red-600">{uploadForm.errors.file}</p>}
                        </div>

                        {uploadForm.progress && (
                            <div className="h-2 w-full overflow-hidden rounded-full bg-warm-border">
                                <div
                                    className="h-full bg-forest transition-all dark:bg-gold"
                                    style={{ width: `${uploadForm.progress.percentage}%` }}
                                />
                            </div>
                        )}

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="up-title" className="block text-sm font-medium">Title *</label>
                                <input
                                    id="up-title"
                                    type="text"
                                    required
                                    value={uploadForm.data.title}
                                    onChange={(e) => uploadForm.setData('title', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div>
                                <label htmlFor="up-type" className="block text-sm font-medium">Type</label>
                                <select
                                    id="up-type"
                                    value={uploadForm.data.media_type}
                                    onChange={(e) => uploadForm.setData('media_type', e.target.value as 'photo' | 'document' | 'certificate')}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                                >
                                    <option value="photo">Photograph</option>
                                    <option value="document">Document</option>
                                    <option value="certificate">Certificate</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="up-year" className="block text-sm font-medium">Year</label>
                                <input
                                    id="up-year"
                                    type="number"
                                    min="1000"
                                    max="2100"
                                    placeholder="e.g., 1968"
                                    value={uploadForm.data.year}
                                    onChange={(e) => uploadForm.setData('year', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div>
                                <label htmlFor="up-album" className="block text-sm font-medium">Album</label>
                                <input
                                    id="up-album"
                                    type="text"
                                    value={uploadForm.data.album}
                                    onChange={(e) => uploadForm.setData('album', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="up-loc" className="block text-sm font-medium">Location</label>
                                <input
                                    id="up-loc"
                                    type="text"
                                    value={uploadForm.data.location}
                                    onChange={(e) => uploadForm.setData('location', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="up-cap" className="block text-sm font-medium">Caption</label>
                                <textarea
                                    id="up-cap"
                                    rows={2}
                                    value={uploadForm.data.caption}
                                    onChange={(e) => uploadForm.setData('caption', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-warm-border bg-parchment px-3 py-2 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                        </div>

                        {peopleOptions.length > 0 && (
                            <div>
                                <p className="text-sm font-medium">Tag people in this item</p>
                                <div className="mt-2 flex max-h-36 flex-wrap gap-2 overflow-y-auto rounded-xl border border-warm-border p-3 dark:border-surface-border">
                                    {peopleOptions.map((person) => {
                                        const checked = uploadForm.data.person_ids.includes(person.id);
                                        return (
                                            <label
                                                key={person.id}
                                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                                                    checked
                                                        ? 'border-forest bg-forest/10 text-forest dark:border-gold dark:bg-gold/15 dark:text-gold'
                                                        : 'border-warm-border dark:border-surface-border'
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => toggleUploadPerson(person.id)}
                                                    className="sr-only"
                                                />
                                                {person.full_name}
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => setUploadOpen(false)}
                                className="min-h-[44px] rounded-lg border border-warm-border px-4 text-sm dark:border-surface-border"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={uploadForm.processing || !uploadForm.data.file}
                                className="min-h-[44px] rounded-lg bg-forest px-5 text-sm font-medium text-white disabled:opacity-50 dark:bg-gold dark:text-charcoal"
                            >
                                {uploadForm.processing ? 'Uploading…' : 'Upload'}
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Edit Media Metadata Modal */}
                <Modal
                    open={Boolean(editingMedia)}
                    onClose={() => setEditingMedia(null)}
                    title="Edit media details & tags"
                    maxWidth="lg"
                >
                    <form onSubmit={submitEdit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label htmlFor="ed-title" className="block text-sm font-medium">Title *</label>
                                <input
                                    id="ed-title"
                                    type="text"
                                    required
                                    value={editForm.data.title}
                                    onChange={(e) => editForm.setData('title', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div>
                                <label htmlFor="ed-year" className="block text-sm font-medium">Year</label>
                                <input
                                    id="ed-year"
                                    type="number"
                                    value={editForm.data.year}
                                    onChange={(e) => editForm.setData('year', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div>
                                <label htmlFor="ed-album" className="block text-sm font-medium">Album</label>
                                <input
                                    id="ed-album"
                                    type="text"
                                    value={editForm.data.album}
                                    onChange={(e) => editForm.setData('album', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="ed-loc" className="block text-sm font-medium">Location</label>
                                <input
                                    id="ed-loc"
                                    type="text"
                                    value={editForm.data.location}
                                    onChange={(e) => editForm.setData('location', e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="ed-cap" className="block text-sm font-medium">Caption</label>
                                <textarea
                                    id="ed-cap"
                                    rows={2}
                                    value={editForm.data.caption}
                                    onChange={(e) => editForm.setData('caption', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-warm-border bg-parchment px-3 py-2 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                        </div>

                        <div>
                            <p className="text-sm font-medium">Tagged people</p>
                            <div className="mt-2 flex max-h-36 flex-wrap gap-2 overflow-y-auto rounded-xl border border-warm-border p-3 dark:border-surface-border">
                                {peopleOptions.map((person) => {
                                    const checked = editForm.data.person_ids.includes(person.id);
                                    return (
                                        <label
                                            key={person.id}
                                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                                                checked
                                                    ? 'border-forest bg-forest/10 text-forest dark:border-gold dark:bg-gold/15 dark:text-gold'
                                                    : 'border-warm-border dark:border-surface-border'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() =>
                                                    editForm.setData(
                                                        'person_ids',
                                                        checked
                                                            ? editForm.data.person_ids.filter((x) => x !== person.id)
                                                            : [...editForm.data.person_ids, person.id]
                                                    )
                                                }
                                                className="sr-only"
                                            />
                                            {person.full_name}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <button type="button" onClick={() => setEditingMedia(null)} className="min-h-[44px] rounded-lg border border-warm-border px-4 text-sm">
                                Cancel
                            </button>
                            <button type="submit" disabled={editForm.processing} className="min-h-[44px] rounded-lg bg-forest px-5 text-sm font-medium text-white dark:bg-gold dark:text-charcoal">
                                Save details
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Full-Screen Accessible Lightbox */}
                {activeMedia && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={activeMedia.title}
                        className="fixed inset-0 z-50 flex flex-col bg-black/92 text-white"
                    >
                        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3">
                            <div className="min-w-0">
                                <h2 className="truncate font-display text-lg font-semibold">{activeMedia.title}</h2>
                                <p className="text-xs text-stone-300">
                                    {[activeMedia.year, activeMedia.location, activeMedia.album].filter(Boolean).join(' · ')}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <a
                                    href={`${activeMedia.file_url}?download=1`}
                                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-medium hover:bg-white/20"
                                >
                                    <Download className="h-4 w-4" /> Download
                                </a>
                                {tree.can_edit && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => openEdit(activeMedia)}
                                            aria-label="Edit media metadata"
                                            className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20"
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(activeMedia)}
                                            aria-label="Delete media item"
                                            className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-600/80 hover:bg-red-600"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setLightboxId(null)}
                                    aria-label="Close viewer"
                                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>

                        <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
                            {filtered.length > 1 && (
                                <button
                                    type="button"
                                    aria-label="Previous item"
                                    onClick={() =>
                                        setLightboxId(filtered[(lightboxIndex - 1 + filtered.length) % filtered.length].id)
                                    }
                                    className="absolute left-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/60 hover:bg-black/80"
                                >
                                    <ChevronLeft className="h-6 w-6" />
                                </button>
                            )}

                            {activeMedia.mime_type === 'application/pdf' ? (
                                <iframe
                                    src={activeMedia.file_url}
                                    title={activeMedia.title}
                                    className="h-full w-full max-w-4xl rounded-xl bg-white"
                                />
                            ) : (
                                <img
                                    src={activeMedia.file_url}
                                    alt={activeMedia.title}
                                    className="max-h-full max-w-full rounded-lg object-contain"
                                />
                            )}

                            {filtered.length > 1 && (
                                <button
                                    type="button"
                                    aria-label="Next item"
                                    onClick={() => setLightboxId(filtered[(lightboxIndex + 1) % filtered.length].id)}
                                    className="absolute right-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/60 hover:bg-black/80"
                                >
                                    <ChevronRight className="h-6 w-6" />
                                </button>
                            )}
                        </div>

                        <div className="border-t border-white/10 bg-black/70 px-6 py-4">
                            {activeMedia.caption && <p className="text-sm text-stone-200">{activeMedia.caption}</p>}
                            {activeMedia.tagged_people.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                    <span className="text-xs text-stone-400">Tagged:</span>
                                    {activeMedia.tagged_people.map((tp) => (
                                        <button
                                            key={tp.id}
                                            type="button"
                                            onClick={() => {
                                                setLightboxId(null);
                                                setSelectedPersonId(tp.id);
                                            }}
                                            className="rounded-full bg-gold/25 px-3 py-1 text-xs font-medium text-gold hover:bg-gold/40"
                                        >
                                            {tp.full_name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </WorkspaceLayout>
        </>
    );
}
