import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { AnnouncementBanner } from '@/components/ui/AnnouncementBanner';
import type { SharedPageProps } from '@/types/lineage';

interface BlogShowProps extends SharedPageProps {
    post: {
        id: number;
        title: string;
        slug: string;
        category: string;
        excerpt: string | null;
        body: string;
        author_name: string;
        cover_url: string | null;
        published_at: string | null;
    };
}

export default function BlogShow({ post }: BlogShowProps) {
    const { auth } = usePage<SharedPageProps>().props;

    return (
        <>
            <Head title={`${post.title} — Obeya Family Blog`} />
            <div className="flex min-h-screen flex-col bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
                <AnnouncementBanner />
                <header className="border-b border-warm-border bg-card/95 backdrop-blur dark:border-surface-border dark:bg-surface/95">
                    <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
                        <Link href="/blog" className="inline-flex min-h-[42px] items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink dark:text-stone-300">
                            <ArrowLeft className="h-4 w-4" /> All Blog Articles
                        </Link>
                        <div className="flex items-center gap-2">
                            <ThemeToggle />
                            <Link
                                href={auth.user ? '/dashboard' : '/login'}
                                className="inline-flex min-h-[42px] items-center rounded-lg bg-forest px-4 text-sm font-medium text-white dark:bg-gold dark:text-charcoal"
                            >
                                {auth.user ? 'My Trees' : 'Sign in'}
                            </Link>
                        </div>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
                    <article className="overflow-hidden rounded-2xl border border-warm-border bg-card shadow-sm dark:border-surface-border dark:bg-surface">
                        {post.cover_url && (
                            <img src={post.cover_url} alt={post.title} className="max-h-96 w-full object-cover" />
                        )}
                        <div className="p-6 sm:p-10">
                            <span className="inline-block rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-[#9A742B] dark:text-gold">
                                {post.category}
                            </span>
                            <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{post.title}</h1>
                            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted dark:text-stone-400">
                                <span className="inline-flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> {post.author_name}</span>
                                {post.published_at && (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="h-3.5 w-3.5" />
                                        {new Date(post.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                                    </span>
                                )}
                            </div>
                            <div className="mt-8 whitespace-pre-line text-base leading-relaxed text-ink dark:text-stone-200">
                                {post.body}
                            </div>
                        </div>
                    </article>
                </main>
            </div>
        </>
    );
}
