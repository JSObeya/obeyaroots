import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { PersonNode } from '@/types/lineage';

interface DuplicateMatch {
    id: number;
    full_name: string;
    lifespan: string;
    birth_place: string | null;
}

interface PersonFormModalProps {
    open: boolean;
    onClose: () => void;
    treeId: number;
    mode: 'create' | 'edit';
    person?: (PersonNode & { biography?: string | null; death_lat?: number | null; death_lng?: number | null }) | null;
    relationContext?: {
        anchorPersonId: number;
        anchorPersonName: string;
        role: 'parent' | 'spouse' | 'child';
    } | null;
    onSaved?: () => void;
    onSelectExisting?: (personId: number) => void;
}

export function PersonFormModal({
    open,
    onClose,
    treeId,
    mode,
    person,
    relationContext,
    onSaved,
    onSelectExisting,
}: PersonFormModalProps) {
    const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);

    const form = useForm({
        first_name: '',
        middle_name: '',
        last_name: '',
        maiden_name: '',
        preferred_name: '',
        gender: '',
        birth_date: '',
        birth_date_approx: '',
        birth_place: '',
        birth_lat: '',
        birth_lng: '',
        death_date: '',
        death_date_approx: '',
        death_place: '',
        is_living: '' as '' | 'true' | 'false',
        occupation: '',
        biography: '',
        branch: 'other' as 'root' | 'paternal' | 'maternal' | 'other',
        relation_to_person_id: '' as string | number,
        relation_role: '' as '' | 'parent' | 'spouse' | 'child',
        marriage_status: 'married' as 'married' | 'separated' | 'divorced' | 'widowed',
        marriage_date: '',
        marriage_date_approx: '',
        marriage_place: '',
        marriage_end_date: '',
        marriage_end_date_approx: '',
    });

    useEffect(() => {
        if (!open) return;
        setDuplicates([]);
        if (mode === 'edit' && person) {
            form.setData({
                first_name: person.first_name || '',
                middle_name: person.middle_name || '',
                last_name: person.last_name || '',
                maiden_name: person.maiden_name || '',
                preferred_name: person.preferred_name || '',
                gender: person.gender || '',
                birth_date: person.birth_date || '',
                birth_date_approx: person.birth_date_approx || '',
                birth_place: person.birth_place || '',
                birth_lat: person.birth_lat !== null && person.birth_lat !== undefined ? String(person.birth_lat) : '',
                birth_lng: person.birth_lng !== null && person.birth_lng !== undefined ? String(person.birth_lng) : '',
                death_date: person.death_date || '',
                death_date_approx: person.death_date_approx || '',
                death_place: person.death_place || '',
                is_living: person.is_living === true ? 'true' : person.is_living === false ? 'false' : '',
                occupation: person.occupation || '',
                biography: person.biography || '',
                branch: person.branch || 'other',
                relation_to_person_id: '',
                relation_role: '',
                marriage_status: 'married',
                marriage_date: '',
                marriage_date_approx: '',
                marriage_place: '',
                marriage_end_date: '',
                marriage_end_date_approx: '',
            });
        } else {
            form.setData({
                first_name: '',
                middle_name: '',
                last_name: '',
                maiden_name: '',
                preferred_name: '',
                gender: '',
                birth_date: '',
                birth_date_approx: '',
                birth_place: '',
                birth_lat: '',
                birth_lng: '',
                death_date: '',
                death_date_approx: '',
                death_place: '',
                is_living: '',
                occupation: '',
                biography: '',
                branch: 'other',
                relation_to_person_id: relationContext?.anchorPersonId || '',
                relation_role: relationContext?.role || '',
                marriage_status: 'married',
                marriage_date: '',
                marriage_date_approx: '',
                marriage_place: '',
                marriage_end_date: '',
                marriage_end_date_approx: '',
            });
        }
        form.clearErrors();
    }, [open, mode, person?.id, relationContext?.anchorPersonId, relationContext?.role]);

    // Check possible duplicates when creating a new person
    useEffect(() => {
        if (!open || mode !== 'create') return;
        const first = form.data.first_name.trim();
        if (first.length < 2) {
            setDuplicates([]);
            return;
        }
        const timer = setTimeout(async () => {
            try {
                const params = new URLSearchParams({ first_name: first });
                if (form.data.last_name.trim()) params.set('last_name', form.data.last_name.trim());
                if (form.data.birth_date) params.set('birth_year', form.data.birth_date.slice(0, 4));
                const res = await fetch(`/trees/${treeId}/people/duplicates?${params.toString()}`, {
                    headers: { Accept: 'application/json' },
                });
                if (res.ok) {
                    const data = await res.json();
                    setDuplicates(data.matches || []);
                }
            } catch {
                // ignore
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [open, mode, treeId, form.data.first_name, form.data.last_name, form.data.birth_date]);

    const handleClose = () => {
        if (form.isDirty && !window.confirm('Discard your unsaved changes?')) {
            return;
        }
        onClose();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload: Record<string, unknown> = {
            ...form.data,
            birth_lat: form.data.birth_lat !== '' ? Number(form.data.birth_lat) : null,
            birth_lng: form.data.birth_lng !== '' ? Number(form.data.birth_lng) : null,
            is_living: form.data.is_living === 'true' ? true : form.data.is_living === 'false' ? false : null,
        };

        form.transform(() => payload);

        if (mode === 'edit' && person) {
            form.patch(`/trees/${treeId}/people/${person.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    onSaved?.();
                    onClose();
                },
            });
        } else {
            form.post(`/trees/${treeId}/people`, {
                preserveScroll: true,
                onSuccess: () => {
                    onSaved?.();
                    onClose();
                },
            });
        }
    };

    const title =
        mode === 'edit'
            ? `Edit ${person?.full_name || 'person'}`
            : relationContext
              ? `Add ${relationContext.role} of ${relationContext.anchorPersonName}`
              : 'Add person to tree';

    return (
        <Modal open={open} onClose={handleClose} title={title} maxWidth="xl">
            <form onSubmit={submit} className="space-y-5">
                {duplicates.length > 0 && mode === 'create' && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                        <div className="flex items-center gap-2 font-medium">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            Possible existing matches in this tree
                        </div>
                        <ul className="mt-2 space-y-1.5">
                            {duplicates.map((m) => (
                                <li key={m.id} className="flex items-center justify-between gap-2 text-xs">
                                    <span>
                                        <strong>{m.full_name}</strong> · {m.lifespan}
                                        {m.birth_place ? ` · ${m.birth_place}` : ''}
                                    </span>
                                    {onSelectExisting && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onClose();
                                                onSelectExisting(m.id);
                                            }}
                                            className="font-medium text-forest underline dark:text-gold"
                                        >
                                            Open profile
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                        <label htmlFor="pf-first" className="block text-sm font-medium">First name *</label>
                        <input
                            id="pf-first"
                            type="text"
                            required
                            value={form.data.first_name}
                            onChange={(e) => form.setData('first_name', e.target.value)}
                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                        />
                        {form.errors.first_name && <p className="mt-1 text-xs text-red-600">{form.errors.first_name}</p>}
                    </div>
                    <div>
                        <label htmlFor="pf-middle" className="block text-sm font-medium">Middle name</label>
                        <input
                            id="pf-middle"
                            type="text"
                            value={form.data.middle_name}
                            onChange={(e) => form.setData('middle_name', e.target.value)}
                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                    <div>
                        <label htmlFor="pf-last" className="block text-sm font-medium">Surname</label>
                        <input
                            id="pf-last"
                            type="text"
                            value={form.data.last_name}
                            onChange={(e) => form.setData('last_name', e.target.value)}
                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                        <label htmlFor="pf-maiden" className="block text-sm font-medium">Maiden / former surname</label>
                        <input
                            id="pf-maiden"
                            type="text"
                            value={form.data.maiden_name}
                            onChange={(e) => form.setData('maiden_name', e.target.value)}
                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                    <div>
                        <label htmlFor="pf-pref" className="block text-sm font-medium">Nickname / preferred</label>
                        <input
                            id="pf-pref"
                            type="text"
                            value={form.data.preferred_name}
                            onChange={(e) => form.setData('preferred_name', e.target.value)}
                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                    <div>
                        <label htmlFor="pf-living" className="block text-sm font-medium">Living status</label>
                        <select
                            id="pf-living"
                            value={form.data.is_living}
                            onChange={(e) => form.setData('is_living', e.target.value as '' | 'true' | 'false')}
                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                        >
                            <option value="">Unknown / not recorded</option>
                            <option value="true">Living</option>
                            <option value="false">Deceased</option>
                        </select>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                        <label htmlFor="pf-gender" className="block text-sm font-medium">Gender</label>
                        <input
                            id="pf-gender"
                            type="text"
                            placeholder="Optional"
                            value={form.data.gender}
                            onChange={(e) => form.setData('gender', e.target.value)}
                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                    <div>
                        <label htmlFor="pf-branch" className="block text-sm font-medium">Family branch</label>
                        <select
                            id="pf-branch"
                            value={form.data.branch}
                            onChange={(e) => form.setData('branch', e.target.value as 'root' | 'paternal' | 'maternal' | 'other')}
                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                        >
                            <option value="root">Root</option>
                            <option value="paternal">Paternal</option>
                            <option value="maternal">Maternal</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="pf-occ" className="block text-sm font-medium">Occupation</label>
                        <input
                            id="pf-occ"
                            type="text"
                            value={form.data.occupation}
                            onChange={(e) => form.setData('occupation', e.target.value)}
                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                        />
                    </div>
                </div>

                <fieldset className="rounded-xl border border-warm-border p-4 dark:border-surface-border">
                    <legend className="px-2 text-xs font-semibold tracking-wider text-ink-muted uppercase dark:text-stone-400">
                        Birth details
                    </legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="pf-bdate" className="block text-sm font-medium">Exact birth date</label>
                            <input
                                id="pf-bdate"
                                type="date"
                                value={form.data.birth_date}
                                onChange={(e) => form.setData('birth_date', e.target.value)}
                                className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                        <div>
                            <label htmlFor="pf-bapprox" className="block text-sm font-medium">Approximate date label</label>
                            <input
                                id="pf-bapprox"
                                type="text"
                                placeholder="e.g., c. 1912 or early 1920s"
                                value={form.data.birth_date_approx}
                                onChange={(e) => form.setData('birth_date_approx', e.target.value)}
                                className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label htmlFor="pf-bplace" className="block text-sm font-medium">Birthplace</label>
                            <input
                                id="pf-bplace"
                                type="text"
                                placeholder="City, Region, Country"
                                value={form.data.birth_place}
                                onChange={(e) => form.setData('birth_place', e.target.value)}
                                className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                        <div>
                            <label htmlFor="pf-blat" className="block text-xs font-medium text-ink-muted">Latitude (-90 to 90)</label>
                            <input
                                id="pf-blat"
                                type="number"
                                step="any"
                                min="-90"
                                max="90"
                                placeholder="e.g., 6.5244"
                                value={form.data.birth_lat}
                                onChange={(e) => form.setData('birth_lat', e.target.value)}
                                className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                        <div>
                            <label htmlFor="pf-blng" className="block text-xs font-medium text-ink-muted">Longitude (-180 to 180)</label>
                            <input
                                id="pf-blng"
                                type="number"
                                step="any"
                                min="-180"
                                max="180"
                                placeholder="e.g., 3.3792"
                                value={form.data.birth_lng}
                                onChange={(e) => form.setData('birth_lng', e.target.value)}
                                className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                    </div>
                </fieldset>

                <fieldset className="rounded-xl border border-warm-border p-4 dark:border-surface-border">
                    <legend className="px-2 text-xs font-semibold tracking-wider text-ink-muted uppercase dark:text-stone-400">
                        Death details (if applicable)
                    </legend>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                            <label htmlFor="pf-ddate" className="block text-sm font-medium">Exact death date</label>
                            <input
                                id="pf-ddate"
                                type="date"
                                value={form.data.death_date}
                                onChange={(e) => form.setData('death_date', e.target.value)}
                                className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                            />
                            {form.errors.death_date && <p className="mt-1 text-xs text-red-600">{form.errors.death_date}</p>}
                        </div>
                        <div>
                            <label htmlFor="pf-dapprox" className="block text-sm font-medium">Approximate date</label>
                            <input
                                id="pf-dapprox"
                                type="text"
                                placeholder="e.g., c. 1998"
                                value={form.data.death_date_approx}
                                onChange={(e) => form.setData('death_date_approx', e.target.value)}
                                className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                        <div>
                            <label htmlFor="pf-dplace" className="block text-sm font-medium">Place of passing</label>
                            <input
                                id="pf-dplace"
                                type="text"
                                value={form.data.death_place}
                                onChange={(e) => form.setData('death_place', e.target.value)}
                                className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                    </div>
                </fieldset>

                {mode === 'create' && relationContext?.role === 'spouse' && (
                    <fieldset className="rounded-xl border border-gold/40 bg-gold/5 p-4">
                        <legend className="px-2 text-xs font-semibold tracking-wider text-gold uppercase">
                            Marriage / partner details (optional)
                        </legend>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="pf-mstatus" className="block text-sm font-medium">Relationship status</label>
                                <select
                                    id="pf-mstatus"
                                    value={form.data.marriage_status}
                                    onChange={(e) => form.setData('marriage_status', e.target.value as 'married' | 'separated' | 'divorced' | 'widowed')}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-charcoal"
                                >
                                    <option value="married">Married</option>
                                    <option value="separated">Separated</option>
                                    <option value="divorced">Divorced</option>
                                    <option value="widowed">Widowed</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="pf-mplace" className="block text-sm font-medium">Marriage place</label>
                                <input
                                    id="pf-mplace"
                                    type="text"
                                    value={form.data.marriage_place}
                                    onChange={(e) => form.setData('marriage_place', e.target.value)}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div>
                                <label htmlFor="pf-mdate" className="block text-sm font-medium">Marriage date</label>
                                <input
                                    id="pf-mdate"
                                    type="date"
                                    value={form.data.marriage_date}
                                    onChange={(e) => form.setData('marriage_date', e.target.value)}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            <div>
                                <label htmlFor="pf-mapprox" className="block text-sm font-medium">Approx. marriage date</label>
                                <input
                                    id="pf-mapprox"
                                    type="text"
                                    placeholder="e.g., c. 1968"
                                    value={form.data.marriage_date_approx}
                                    onChange={(e) => form.setData('marriage_date_approx', e.target.value)}
                                    className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-charcoal"
                                />
                            </div>
                            {(form.data.marriage_status === 'separated' || form.data.marriage_status === 'divorced') && (
                                <>
                                    <div>
                                        <label htmlFor="pf-menddate" className="block text-sm font-medium">
                                            {form.data.marriage_status === 'divorced' ? 'Divorce date' : 'Separation date'}
                                        </label>
                                        <input
                                            id="pf-menddate"
                                            type="date"
                                            value={form.data.marriage_end_date}
                                            onChange={(e) => form.setData('marriage_end_date', e.target.value)}
                                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-charcoal"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="pf-mendapprox" className="block text-sm font-medium">
                                            Approx. {form.data.marriage_status === 'divorced' ? 'divorce' : 'separation'} date
                                        </label>
                                        <input
                                            id="pf-mendapprox"
                                            type="text"
                                            placeholder="e.g., c. 2004"
                                            value={form.data.marriage_end_date_approx}
                                            onChange={(e) => form.setData('marriage_end_date_approx', e.target.value)}
                                            className="mt-1 block min-h-[44px] w-full rounded-lg border border-warm-border bg-card px-3 dark:border-surface-border dark:bg-charcoal"
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                    </fieldset>
                )}

                <div>
                    <label htmlFor="pf-bio" className="block text-sm font-medium">Biography & notes</label>
                    <textarea
                        id="pf-bio"
                        rows={3}
                        value={form.data.biography}
                        onChange={(e) => form.setData('biography', e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-warm-border bg-parchment px-3 py-2 dark:border-surface-border dark:bg-charcoal"
                    />
                </div>

                <div className="flex justify-end gap-3 border-t border-warm-border pt-4 dark:border-surface-border">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-warm-border px-4 text-sm font-medium dark:border-surface-border"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal"
                    >
                        {form.processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                        {form.processing ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Add person'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
