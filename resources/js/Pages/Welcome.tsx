import { Head, Link } from '@inertiajs/react';
import { Crown, Lock, Globe, BookOpen, Images, ArrowRight, MapPin } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export default function Welcome() {
    return (
        <>
            <Head title="Obeya Family Roots — Royal Genealogy & Heritage" />
            <div className="flex min-h-screen flex-col bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
                <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
                    <div className="inline-flex items-center gap-3">
                        <img
                            src="/images/obeya-logo.png"
                            alt="Obeya Family Roots crest"
                            className="h-11 w-11 rounded-xl border border-gold/40 bg-white object-contain p-0.5 shadow-sm sm:h-12 sm:w-12"
                        />
                        <div>
                            <span className="block font-display text-lg font-semibold tracking-tight sm:text-2xl">
                                Obeya Family Roots
                            </span>
                            <span className="hidden text-xs text-ink-muted sm:block dark:text-stone-400">
                                Oklenyi · Okpoga District · Okpokwu LGA, Benue State
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3">
                        <ThemeToggle />
                        <Link
                            href="/login"
                            className="inline-flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium text-ink transition hover:bg-warm-border/40 sm:px-4 dark:text-stone-200 dark:hover:bg-surface"
                        >
                            Sign in
                        </Link>
                        <Link
                            href="/register"
                            className="inline-flex min-h-[44px] items-center rounded-lg bg-forest px-3.5 text-sm font-medium text-white transition hover:bg-forest-hover sm:px-4 dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover"
                        >
                            Create account
                        </Link>
                    </div>
                </header>

                <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 md:py-16">
                    <div className="grid items-center gap-10 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                            <p className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-card px-3.5 py-1 text-xs font-medium tracking-wide text-forest uppercase dark:border-gold/40 dark:bg-surface dark:text-gold">
                                <Crown className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                                The Obeya Royal Family Archive
                            </p>
                            <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl dark:text-stone-100">
                                Preserving the royal lineage of the Obeya family across generations.
                            </h1>
                            <p className="mt-5 text-base leading-relaxed text-ink-muted sm:text-lg dark:text-stone-300">
                                Rooted in <strong>Oklenyi, Okpoga District, Okpokwu LGA, Benue State, Nigeria</strong>,
                                Obeya Family Roots traces our heritage from our founding progenitor <strong>Ugada</strong>,
                                through <strong>Abah Ugada</strong>, <strong>Obeya Abah</strong>, <strong>Sunday Obeya</strong>,
                                and <strong>Jonnie Sunday Obeya</strong> — uniting relatives at home and across the diaspora.
                            </p>
                            <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-ink-muted dark:text-stone-400">
                                <MapPin className="h-4 w-4 text-gold" aria-hidden="true" />
                                Oklenyi, Okpoga District · Okpokwu LGA · Benue State, Nigeria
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

                        <div className="flex justify-center lg:col-span-5">
                            <div className="rounded-3xl border border-gold/30 bg-white p-6 shadow-md sm:p-8 dark:border-gold/30 dark:bg-stone-100">
                                <img
                                    src="/images/obeya-logo.png"
                                    alt="Obeya Family Roots Royal Crest"
                                    className="mx-auto w-64 max-w-full object-contain sm:w-80"
                                />
                            </div>
                        </div>
                    </div>

                    <section aria-label="Core capabilities" className="mt-16 grid gap-6 border-t border-warm-border pt-12 sm:grid-cols-3 dark:border-surface-border">
                        <div className="rounded-xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                            <Crown className="h-6 w-6 text-gold" aria-hidden="true" />
                            <h2 className="mt-4 font-display text-lg font-semibold">Interactive Royal Tree</h2>
                            <p className="mt-2 text-sm text-ink-muted dark:text-stone-400">
                                Explore every branch from Ugada downward, edit names and dates collaboratively, and upload portraits for every relative.
                            </p>
                        </div>
                        <div className="rounded-xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                            <Images className="h-6 w-6 text-forest dark:text-gold" aria-hidden="true" />
                            <h2 className="mt-4 font-display text-lg font-semibold">Family Vault & Stories</h2>
                            <p className="mt-2 text-sm text-ink-muted dark:text-stone-400">
                                Preserve family photographs, royal heritage records, and memories from Okpokwu, Abuja, Lagos, and relatives abroad.
                            </p>
                        </div>
                        <div className="rounded-xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                            <Globe className="h-6 w-6 text-forest dark:text-gold" aria-hidden="true" />
                            <h2 className="mt-4 font-display text-lg font-semibold">Migration Map & Privacy</h2>
                            <p className="mt-2 text-sm text-ink-muted dark:text-stone-400">
                                Trace family journeys from Oklenyi across Nigeria and the world inside a private, invitation-only archive.
                            </p>
                        </div>
                    </section>
                </main>

                <footer className="border-t border-warm-border px-6 py-5 text-center text-xs text-ink-muted dark:border-surface-border dark:text-stone-500">
                    <span className="inline-flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        Obeya Family Roots — Private archive of the Obeya Royal Family (Oklenyi, Okpoga District, Okpokwu LGA, Benue State).
                    </span>
                </footer>
            </div>
        </>
    );
}
