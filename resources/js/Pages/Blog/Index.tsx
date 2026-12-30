import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Search, Calendar, User, ArrowRight, BookOpen } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { AnnouncementBanner } from '@/components/ui/AnnouncementBanner';
import type { SharedPageProps } from '@/types/lineage';

interface BlogSummary {
    id: number;
    title: string;
    slug: string;
    category: string;
    excerpt: string;
    author_name: string;
    cover_url: string | null;
    published_at: string | null;
}

interface BlogIndexProps extends SharedPageProps {
    posts: {
        data: BlogSummary[];
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    categories: string[];
    filters: { q: string; category: string };
}

export default function BlogIndex({ posts, categories, filters }: BlogIndexProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const [q, setQ] = useState(filters.q);
    const [category, setCategory] = useState(filters.category);

    const submitFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/blog', { q, category }, { preserveState: true, replace: true });
    };

    return (
        <>
            <Head title="Family Blog — Obeya Family Roots" />
            <div className="flex min-h-screen flex-col bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
                <AnnouncementBanner />
                <header className="border-b border-warm-border bg-card/95 backdrop-blur dark:border-surface-border dark:bg-surface/95">
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
                        <Link href={auth.user ? '/dashboard' : '/'} className="inline-flex items-center gap-2.5">
                            <img
                                src="/images/obeya-logo.png"
                                alt="Obeya Family Roots"
                                className="h-10 w-10 rounded-lg border border-gold/40 bg-white object-contain p-0.5"
                            />
                            <span className="font-display text-lg font-semibold sm:text-xl">Obeya Family Roots</span>
                        </Link>
                        <div className="flex items-center gap-2">
                            <Link href="/about" className="hidden min-h-[40px] items-center px-3 text-sm font-medium text-ink-muted hover:text-ink sm:inline-flex dark:text-stone-300">
                                About
                            </Link>
                            <ThemeToggle />
                            {auth.user ? (
                                <Link href="/dashboard" className="inline-flex min-h-[42px] items-center rounded-lg bg-forest px-4 text-sm font-medium text-white dark:bg-gold dark:text-charcoal">
                                    My Trees
                                </Link>
                            ) : (
                                <Link href="/login" className="inline-flex min-h-[42px] items-center rounded-lg bg-forest px-4 text-sm font-medium text-white dark:bg-gold dark:text-charcoal">
                                    Sign in
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
                    <div className="max-w-2xl">
                        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Obeya Family Blog & Chronicles</h1>
                        <p className="mt-2 text-base text-ink-muted dark:text-stone-400">
                            Stories, reunions, cultural heritage notes, and milestones from Oklenyi, Okpokwu LGA, and relatives worldwide.
                        </p>
                    </div>

                    <form onSubmit={submitFilter} className="mt-6 flex flex-wrap gap-3 rounded-xl border border-warm-border bg-card p-4 dark:border-surface-border dark:bg-surface">
                        <div className="relative flex-1 min-w-[220px]">
                            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-ink-muted" />
                            <input
                                type="search"
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                placeholder="Search family articles…"
                                className="min-h-[42px] w-full rounded-lg border border-warm-border bg-parchment pr-3 pl-9 text-sm dark:border-surface-border dark:bg-charcoal"
                            />
                        </div>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="min-h-[42px] rounded-lg border border-warm-border bg-parchment px-3 text-sm dark:border-surface-border dark:bg-charcoal"
                        >
                            <option value="all">All categories</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                        <button type="submit" className="min-h-[42px] rounded-lg bg-forest px-5 text-sm font-medium text-white dark:bg-gold dark:text-charcoal">
                            Search
                        </button>
                    </form>

                    {posts.data.length === 0 ? (
                        <div className="mt-10 rounded-2xl border border-dashed border-warm-border bg-card/60 p-12 text-center dark:border-surface-border dark:bg-surface/60">
                            <BookOpen className="mx-auto h-10 w-10 text-ink-muted/60" />
                            <h2 className="mt-3 font-display text-xl font-semibold">No articles published yet</h2>
                            <p className="mt-1 text-sm text-ink-muted">Family news, stories, and reunion updates will appear here as they are published.</p>
                        </div>
                    ) : (
                        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {posts.data.map((post) => (
                                <Link
                                    key={post.id}
                                    href={`/blog/${post.slug}`}
                                    className="group flex flex-col overflow-hidden rounded-2xl border border-warm-border bg-card transition hover:border-gold/60 hover:shadow-md dark:border-surface-border dark:bg-surface"
                                >
                                    <div className="aspect-[16/9] overflow-hidden bg-gradient-to-br from-[#2B1046] via-forest to-charcoal">
                                        {post.cover_url ? (
                                            <img src={post.cover_url} alt={post.title} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
                                        ) : (
                                            <div className="flex h-full items-center justify-center p-6">
                                                <img src="/images/obeya-logo.png" alt="" className="h-20 w-20 rounded-xl bg-white/95 object-contain p-1.5 shadow" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-1 flex-col p-5">
                                        <span className="self-start rounded-full bg-gold/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#9A742B] dark:text-gold">
                                            {post.category}
                                        </span>
                                        <h2 className="mt-2.5 font-display text-xl font-semibold group-hover:text-forest dark:group-hover:text-gold">
                                            {post.title}
                                        </h2>
                                        <p className="mt-2 line-clamp-3 flex-1 text-sm text-ink-muted dark:text-stone-400">
                                            {post.excerpt}
                                        </p>
                                        <div className="mt-4 flex items-center justify-between border-t border-warm-border/70 pt-3 text-xs text-ink-muted dark:border-surface-border">
                                            <span className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" /> {post.author_name}</span>
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="h-3.5 w-3.5" />
                                                {post.published_at ? new Date(post.published_at).toLocaleDateString() : ''}
                                                <ArrowRight className="ml-1 h-3.5 w-3.5" />
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </main>
            </div>
        </>
    );
}
