import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Pencil, Trash2, ExternalLink } from 'lucide-react';
import { AdminLayout } from '@/layouts/AdminLayout';
import { Modal } from '@/components/ui/Modal';
import type { SharedPageProps } from '@/types/lineage';

interface AdminBlogPost {
    id: number;
    title: string;
    slug: string;
    category: string;
    excerpt: string | null;
    body: string;
    is_published: boolean;
    published_at: string | null;
    author_name: string;
    cover_url: string | null;
}

interface AdminBlogProps extends SharedPageProps {
    posts: { data: AdminBlogPost[]; total: number };
    categories: string[];
}

export default function AdminBlog({ posts, categories }: AdminBlogProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AdminBlogPost | null>(null);

    const form = useForm({
        title: '',
        category: categories[0] || 'Family Heritage',
        excerpt: '',
        body: '',
        is_published: true,
        cover_image: null as File | null,
    });

    const openCreate = () => {
        setEditing(null);
        form.setData({
            title: '',
            category: categories[0] || 'Family Heritage',
            excerpt: '',
            body: '',
            is_published: true,
            cover_image: null,
        });
        setModalOpen(true);
    };

    const openEdit = (post: AdminBlogPost) => {
        setEditing(post);
        form.setData({
            title: post.title,
            category: post.category,
            excerpt: post.excerpt || '',
            body: post.body,
            is_published: post.is_published,
            cover_image: null,
        });
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            router.post(
                `/admin/blog/${editing.id}`,
                { ...form.data, _method: 'PATCH' },
                {
                    forceFormData: true,
                    preserveScroll: true,
                    onSuccess: () => setModalOpen(false),
                }
            );
        } else {
            form.post('/admin/blog', {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const remove = (post: AdminBlogPost) => {
        if (!window.confirm(`Delete blog post "${post.title}"?`)) return;
        router.delete(`/admin/blog/${post.id}`, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Superadmin — Family Blog" />
            <AdminLayout activeTab="blog">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-semibold">Family Blog ({posts.total})</h1>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Publish heritage stories, reunion recaps, and cultural history articles to <code>/blog</code>.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <a href="/blog" target="_blank" rel="noreferrer" className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-warm-border bg-card px-3.5 text-sm font-medium dark:border-surface-border dark:bg-surface">
                            <ExternalLink className="h-4 w-4" /> View Blog
                        </a>
                        <button type="button" onClick={openCreate} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-forest px-4 text-sm font-medium text-white dark:bg-gold dark:text-charcoal">
                            <Plus className="h-4 w-4" /> New Post
                        </button>
                    </div>
                </div>

                <div className="mt-6 space-y-3">
                    {posts.data.length === 0 ? (
                        <p className="rounded-2xl border border-dashed border-warm-border bg-card/60 p-10 text-center text-sm text-ink-muted dark:border-surface-border dark:bg-surface/60">
                            No blog posts yet. Click <strong>New Post</strong> to publish the first Obeya Family story.
                        </p>
                    ) : (
                        posts.data.map((p) => (
                            <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface">
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#9A742B] dark:text-gold">{p.category}</span>
                                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${p.is_published ? 'bg-forest/15 text-forest dark:text-emerald-300' : 'bg-parchment text-ink-muted dark:bg-charcoal'}`}>
                                            {p.is_published ? 'Published' : 'Draft'}
                                        </span>
                                    </div>
                                    <h2 className="mt-1.5 font-display text-lg font-semibold">{p.title}</h2>
                                    <p className="text-xs text-ink-muted">By {p.author_name} · /blog/{p.slug}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button type="button" onClick={() => openEdit(p)} className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-warm-border px-3 text-xs font-medium hover:bg-parchment dark:border-surface-border dark:hover:bg-charcoal">
                                        <Pencil className="h-3.5 w-3.5" /> Edit
                                    </button>
                                    <button type="button" onClick={() => remove(p)} aria-label={`Delete ${p.title}`} className="inline-flex min-h-[38px] items-center rounded-lg border border-red-300 px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400">
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit blog post' : 'New family blog post'} maxWidth="xl">
                    <form onSubmit={submit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label className="block text-sm font-medium">Title *</label>
                                <input type="text" required value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 dark:border-surface-border dark:bg-charcoal" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium">Category</label>
                                <select value={form.data.category} onChange={(e) => form.setData('category', e.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3 dark:border-surface-border dark:bg-charcoal">
                                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium">Cover image (optional)</label>
                                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => form.setData('cover_image', e.target.files?.[0] || null)} className="mt-1 block w-full text-xs" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium">Short excerpt (optional)</label>
                            <textarea rows={2} value={form.data.excerpt} onChange={(e) => form.setData('excerpt', e.target.value)} className="mt-1 w-full rounded-lg border border-warm-border bg-parchment px-3.5 py-2 dark:border-surface-border dark:bg-charcoal" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium">Article body *</label>
                            <textarea rows={7} required value={form.data.body} onChange={(e) => form.setData('body', e.target.value)} className="mt-1 w-full rounded-lg border border-warm-border bg-parchment px-3.5 py-2 dark:border-surface-border dark:bg-charcoal" />
                        </div>
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                            <input type="checkbox" checked={form.data.is_published} onChange={(e) => form.setData('is_published', e.target.checked)} className="h-4 w-4 rounded text-forest" />
                            Publish immediately
                        </label>
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setModalOpen(false)} className="min-h-[42px] rounded-lg border border-warm-border px-4 text-sm">Cancel</button>
                            <button type="submit" disabled={form.processing} className="min-h-[42px] rounded-lg bg-forest px-5 text-sm font-medium text-white dark:bg-gold dark:text-charcoal">
                                {editing ? 'Update Post' : 'Publish Post'}
                            </button>
                        </div>
                    </form>
                </Modal>
            </AdminLayout>
        </>
    );
}
