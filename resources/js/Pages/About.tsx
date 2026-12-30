import { Head, Link, usePage } from '@inertiajs/react';
import { Crown, ArrowLeft, MapPin, ShieldCheck, BookOpen } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { AnnouncementBanner } from '@/components/ui/AnnouncementBanner';
import type { SharedPageProps } from '@/types/lineage';

interface AboutPageContent {
    badge: string;
    headline: string;
    intro: string;
    section_1_title: string;
    section_1_body: string;
    section_2_title: string;
    section_2_body: string;
    section_3_title: string;
    section_3_body: string;
    contact_note: string;
}

interface AboutProps extends SharedPageProps {
    pageContent: AboutPageContent;
}

export default function About({ pageContent }: AboutProps) {
    const { auth } = usePage<SharedPageProps>().props;

    return (
        <>
            <Head title={`${pageContent.headline} — Obeya Family Roots`} />
            <div className="flex min-h-screen flex-col bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
                <AnnouncementBanner />
                <header className="border-b border-warm-border bg-card/95 backdrop-blur dark:border-surface-border dark:bg-surface/95">
                    <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
                        <Link href={auth.user ? '/dashboard' : '/'} className="inline-flex items-center gap-2.5">
                            <img
                                src="/images/obeya-logo.png"
                                alt="Obeya Family Roots"
                                className="h-10 w-10 rounded-lg border border-gold/40 bg-white object-contain p-0.5"
                            />
                            <span className="font-display text-lg font-semibold sm:text-xl">Obeya Family Roots</span>
                        </Link>
                        <div className="flex items-center gap-2">
                            <Link href="/blog" className="hidden min-h-[40px] items-center px-3 text-sm font-medium text-ink-muted hover:text-ink sm:inline-flex dark:text-stone-300">
                                Blog
                            </Link>
                            <ThemeToggle />
                            {auth.user ? (
                                <Link
                                    href="/dashboard"
                                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-forest px-4 text-sm font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                                >
                                    <ArrowLeft className="h-4 w-4" /> My Trees
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/login"
                                        className="inline-flex min-h-[42px] items-center rounded-lg px-3 text-sm font-medium hover:bg-parchment dark:hover:bg-charcoal"
                                    >
                                        Sign in
                                    </Link>
                                    <Link
                                        href="/register"
                                        className="inline-flex min-h-[42px] items-center rounded-lg bg-forest px-4 text-sm font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                                    >
                                        Create account
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Hero Banner */}
                <section className="relative overflow-hidden py-14 text-white">
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-cover bg-center"
                        style={{ backgroundImage: "url('/images/obeya-hero.jpg')" }}
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-r from-[#2B1046]/90 via-[#1D352A]/85 to-[#141312]/90"
                    />
                    <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
                        <p className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/15 px-3.5 py-1 text-xs font-semibold tracking-wider text-amber-200 uppercase">
                            <Crown className="h-3.5 w-3.5 text-gold" />
                            {pageContent.badge}
                        </p>
                        <h1 className="mt-4 font-display text-3xl font-semibold sm:text-5xl">
                            {pageContent.headline}
                        </h1>
                        <p className="mx-auto mt-4 max-w-2xl whitespace-pre-line text-base leading-relaxed text-stone-100/95 sm:text-lg">
                            {pageContent.intro}
                        </p>
                    </div>
                </section>

                {/* Content Sections */}
                <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-12 sm:px-6">
                    <article className="rounded-2xl border border-warm-border bg-card p-6 sm:p-8 dark:border-surface-border dark:bg-surface">
                        <div className="flex items-center gap-2.5 text-[#4A1D7A] dark:text-gold">
                            <MapPin className="h-5 w-5" />
                            <h2 className="font-display text-2xl font-semibold text-ink dark:text-stone-100">
                                {pageContent.section_1_title}
                            </h2>
                        </div>
                        <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-ink-muted dark:text-stone-300">
                            {pageContent.section_1_body}
                        </p>
                    </article>

                    <article className="rounded-2xl border border-warm-border bg-card p-6 sm:p-8 dark:border-surface-border dark:bg-surface">
                        <div className="flex items-center gap-2.5 text-gold">
                            <BookOpen className="h-5 w-5" />
                            <h2 className="font-display text-2xl font-semibold text-ink dark:text-stone-100">
                                {pageContent.section_2_title}
                            </h2>
                        </div>
                        <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-ink-muted dark:text-stone-300">
                            {pageContent.section_2_body}
                        </p>
                    </article>

                    <article className="rounded-2xl border border-warm-border bg-card p-6 sm:p-8 dark:border-surface-border dark:bg-surface">
                        <div className="flex items-center gap-2.5 text-forest dark:text-emerald-400">
                            <ShieldCheck className="h-5 w-5" />
                            <h2 className="font-display text-2xl font-semibold text-ink dark:text-stone-100">
                                {pageContent.section_3_title}
                            </h2>
                        </div>
                        <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-ink-muted dark:text-stone-300">
                            {pageContent.section_3_body}
                        </p>
                    </article>

                    <div className="rounded-2xl border border-gold/40 bg-gold/10 p-6 text-center">
                        <p className="whitespace-pre-line text-sm font-medium text-ink dark:text-stone-100">
                            {pageContent.contact_note}
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-3">
                            <Link
                                href={auth.user ? '/dashboard' : '/register'}
                                className="inline-flex min-h-[44px] items-center rounded-xl bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                            >
                                {auth.user ? 'Open Family Tree' : 'Create an account'}
                            </Link>
                            <Link
                                href="/"
                                className="inline-flex min-h-[44px] items-center rounded-xl border border-warm-border bg-card px-5 text-sm font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface"
                            >
                                Back to Homepage
                            </Link>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}
