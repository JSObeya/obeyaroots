import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Pencil, Trash2, Megaphone } from 'lucide-react';
import { AdminLayout } from '@/layouts/AdminLayout';
import { Modal } from '@/components/ui/Modal';
import type { SharedPageProps } from '@/types/lineage';

interface AdminAnnouncement {
    id: number;
    title: string;
    message: string;
    priority: 'info' | 'celebration' | 'urgent';
    is_active: boolean;
    starts_at: string | null;
    expires_at: string | null;
    creator_name: string;
}

interface AdminAnnouncementsProps extends SharedPageProps {
    announcementItems: { data: AdminAnnouncement[]; total: number };
}

export default function AdminAnnouncements({ announcementItems }: AdminAnnouncementsProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AdminAnnouncement | null>(null);

    const form = useForm({
        title: '',
        message: '',
        priority: 'celebration' as 'info' | 'celebration' | 'urgent',
        is_active: true,
        starts_at: '',
        expires_at: '',
    });

    const openCreate = () => {
        setEditing(null);
        form.setData({ title: '', message: '', priority: 'celebration', is_active: true, starts_at: '', expires_at: '' });
        setModalOpen(true);
    };

    const openEdit = (a: AdminAnnouncement) => {
        setEditing(a);
        form.setData({
            title: a.title,
            message: a.message,
            priority: a.priority,
            is_active: a.is_active,
            starts_at: a.starts_at || '',
            expires_at: a.expires_at || '',
        });
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.patch(`/admin/announcements/${editing.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/announcements', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const remove = (a: AdminAnnouncement) => {
        if (!window.confirm(`Delete announcement "${a.title}"?`)) return;
        router.delete(`/admin/announcements/${a.id}`, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Superadmin — Announcements" />
            <AdminLayout activeTab="announcements">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-semibold">Announcements & Notifications ({announcementItems.total})</h1>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Active announcements appear as a site-wide notification banner and in every member’s notification bell.
                        </p>
                    </div>
                    <button type="button" onClick={openCreate} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-forest px-4 text-sm font-medium text-white dark:bg-gold dark:text-charcoal">
                        <Plus className="h-4 w-4" /> New Announcement
                    </button>
                </div>

                <div className="mt-6 space-y-3">
                    {announcementItems.data.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-warm-border bg-card/60 p-10 text-center text-sm text-ink-muted dark:border-surface-border dark:bg-surface/60">
                            <Megaphone className="mx-auto h-9 w-9 opacity-60" />
                            <p className="mt-2">No announcements yet. Create one to notify the Obeya family about reunions, meetings, or milestones.</p>
                        </div>
                    ) : (
                        announcementItems.data.map((a) => (
                            <div key={a.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface">
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                            a.priority === 'urgent'
                                                ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                                                : a.priority === 'celebration'
                                                  ? 'bg-gold/20 text-[#9A742B] dark:text-gold'
                                                  : 'bg-forest/15 text-forest dark:text-emerald-300'
                                        }`}>
                                            {a.priority}
                                        </span>
                                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${a.is_active ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-parchment text-ink-muted dark:bg-charcoal'}`}>
                                            {a.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </div>
                                    <h2 className="mt-1.5 font-display text-lg font-semibold">{a.title}</h2>
                                    <p className="mt-0.5 text-sm text-ink-muted dark:text-stone-300">{a.message}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button type="button" onClick={() => openEdit(a)} className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-warm-border px-3 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal">
                                        <Pencil className="h-3.5 w-3.5" /> Edit
                                    </button>
                                    <button type="button" onClick={() => remove(a)} aria-label={`Delete ${a.title}`} className="inline-flex min-h-[38px] items-center rounded-lg border border-red-300 px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400">
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit announcement' : 'New family announcement'} maxWidth="lg">
                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium">Title *</label>
                            <input type="text" required placeholder="e.g., Annual Obeya Family Meeting — Oklenyi" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium">Message *</label>
                            <textarea rows={3} required value={form.data.message} onChange={(e) => form.setData('message', e.target.value)} className="mt-1 w-full rounded-lg border border-warm-border bg-parchment px-3.5 py-2 dark:border-surface-border dark:bg-charcoal" />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <label className="block text-sm font-medium">Priority</label>
                                <select value={form.data.priority} onChange={(e) => form.setData('priority', e.target.value as 'info' | 'celebration' | 'urgent')} className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal">
                                    <option value="info">Info</option>
                                    <option value="celebration">Celebration</option>
                                    <option value="urgent">Urgent</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-ink-muted">Starts at (optional)</label>
                                <input type="datetime-local" value={form.data.starts_at} onChange={(e) => form.setData('starts_at', e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-2.5 text-xs dark:border-surface-border dark:bg-charcoal" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-ink-muted">Expires at (optional)</label>
                                <input type="datetime-local" value={form.data.expires_at} onChange={(e) => form.setData('expires_at', e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-2.5 text-xs dark:border-surface-border dark:bg-charcoal" />
                            </div>
                        </div>
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                            <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} className="h-4 w-4 rounded text-forest" />
                            Active (visible to all visitors and members)
                        </label>
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setModalOpen(false)} className="min-h-[42px] rounded-lg border border-warm-border px-4 text-sm">Cancel</button>
                            <button type="submit" disabled={form.processing} className="min-h-[42px] rounded-lg bg-forest px-5 text-sm font-medium text-white dark:bg-gold dark:text-charcoal">
                                {editing ? 'Save Announcement' : 'Publish Announcement'}
                            </button>
                        </div>
                    </form>
                </Modal>
            </AdminLayout>
        </>
    );
}
