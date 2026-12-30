import { Head, Link } from '@inertiajs/react';
import { Trees, Lock, Globe, BookOpen, Images, ArrowRight } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export default function Welcome() {
    return (
        <>
            <Head title="Private Family Archive & Genealogy" />
            <div className="flex min-h-screen flex-col bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
                <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
                    <div className="inline-flex items-center gap-2.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest text-white dark:bg-gold dark:text-charcoal">
                            <Trees className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="font-display text-2xl font-semibold tracking-tight">Lineage</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <ThemeToggle />
                        <Link
                            href="/login"
                            className="inline-flex min-h-[44px] items-center rounded-lg px-4 text-sm font-medium text-ink transition hover:bg-warm-border/40 dark:text-stone-200 dark:hover:bg-surface"
                        >
                            Sign in
                        </Link>
                        <Link
                            href="/register"
                            className="inline-flex min-h-[44px] items-center rounded-lg bg-forest px-4 text-sm font-medium text-white transition hover:bg-forest-hover dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover"
                        >
                            Create account
                        </Link>
                    </div>
                </header>

                <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-12 md:py-20">
                    <div className="max-w-2xl">
                        <p className="inline-flex items-center gap-2 rounded-full border border-warm-border bg-card px-3.5 py-1 text-xs font-medium tracking-wide text-forest uppercase dark:border-surface-border dark:bg-surface dark:text-gold">
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            Private by default
                        </p>
                        <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl dark:text-stone-100">
                            A quiet, enduring home for your family’s history.
                        </h1>
                        <p className="mt-5 text-lg leading-relaxed text-ink-muted dark:text-stone-300">
                            Build private multi-generation family trees, preserve photographs and heirloom documents,
                            and trace how your relatives moved across the world — shared only with the people you invite.
                        </p>
                        <div className="mt-8 flex flex-wrap items-center gap-4">
                            <Link
                                href="/register"
                                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-forest px-6 text-base font-medium text-white transition hover:bg-forest-hover dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover"
                            >
                                Create account
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <Link
                                href="/login"
                                className="inline-flex min-h-[48px] items-center rounded-xl border border-warm-border bg-card px-6 text-base font-medium text-ink transition hover:bg-parchment dark:border-surface-border dark:bg-surface dark:text-stone-100 dark:hover:bg-charcoal"
                            >
                                Sign in
                            </Link>
                        </div>
                    </div>

                    <section aria-label="Core capabilities" className="mt-16 grid gap-6 border-t border-warm-border pt-12 sm:grid-cols-3 dark:border-surface-border">
                        <div className="rounded-xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                            <Trees className="h-6 w-6 text-forest dark:text-gold" aria-hidden="true" />
                            <h2 className="mt-4 font-display text-lg font-semibold">Interactive Family Tree</h2>
                            <p className="mt-2 text-sm text-ink-muted dark:text-stone-400">
                                Explore generations on desktop or phone, focus an ancestor’s branch, and keep dates honest when records are partial.
                            </p>
                        </div>
                        <div className="rounded-xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                            <Images className="h-6 w-6 text-forest dark:text-gold" aria-hidden="true" />
                            <h2 className="mt-4 font-display text-lg font-semibold">Heirloom Vault & Stories</h2>
                            <p className="mt-2 text-sm text-ink-muted dark:text-stone-400">
                                Tag photographs and PDFs to multiple relatives, record attributed memories, and store files privately.
                            </p>
                        </div>
                        <div className="rounded-xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                            <Globe className="h-6 w-6 text-forest dark:text-gold" aria-hidden="true" />
                            <h2 className="mt-4 font-display text-lg font-semibold">Migration Map & Timeline</h2>
                            <p className="mt-2 text-sm text-ink-muted dark:text-stone-400">
                                Follow documented journeys across countries alongside a chronological timeline and portable backups.
                            </p>
                        </div>
                    </section>
                </main>

                <footer className="border-t border-warm-border px-6 py-5 text-center text-xs text-ink-muted dark:border-surface-border dark:text-stone-500">
                    <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        Lineage — Family details stay private to invited members.
                    </span>
                </footer>
            </div>
        </>
    );
}
