import { Head, Link } from '@inertiajs/react';
import { Crown, Lock, Globe, Images, ArrowRight, MapPin, Users, Sparkles } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { AnnouncementBanner } from '@/components/ui/AnnouncementBanner';

interface HomePageContent {
    hero_badge: string;
    hero_title: string;
    hero_subheading: string;
    hero_subtitle: string;
    location_subtitle: string;
    pill_1: string;
    pill_2: string;
    pill_3: string;
    primary_cta: string;
    secondary_cta: string;
    feature_1_title: string;
    feature_1_body: string;
    feature_2_title: string;
    feature_2_body: string;
    feature_3_title: string;
    feature_3_body: string;
    footer_text: string;
}

interface GenerationLinkCard {
    gen: string;
    name: string;
    note: string;
    href: string;
}

interface WelcomeProps {
    pageContent: HomePageContent;
    generationLinks: GenerationLinkCard[];
}

const CARD_ACCENTS = [
    {
        bar: 'from-[#4A1D7A] via-gold to-[#6B2D9E]',
        pill: 'bg-[#4A1D7A]/12 text-[#4A1D7A] dark:bg-[#7A3EB8]/25 dark:text-purple-200',
        ring: 'hover:border-gold/70',
    },
    {
        bar: 'from-gold via-[#D4A24C] to-forest',
        pill: 'bg-gold/15 text-[#8A6520] dark:bg-gold/20 dark:text-gold',
        ring: 'hover:border-gold/70',
    },
    {
        bar: 'from-forest via-[#3B6B52] to-gold',
        pill: 'bg-forest/12 text-forest dark:bg-emerald-900/40 dark:text-emerald-300',
        ring: 'hover:border-forest/60 dark:hover:border-gold/70',
    },
];

export default function Welcome({ pageContent, generationLinks }: WelcomeProps) {
    return (
        <>
            <Head title="Obeya Family Roots — Royal Genealogy & Heritage" />
            <div className="flex min-h-screen flex-col bg-parchment text-ink dark:bg-charcoal dark:text-stone-100">
                <AnnouncementBanner />

                {/* Full-bleed Royal Hero Section */}
                <section className="relative overflow-hidden text-white">
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                        style={{ backgroundImage: "url('/images/obeya-hero.jpg')" }}
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-br from-[#2B1046]/88 via-[#1D352A]/82 to-[#141312]/90"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-parchment to-transparent dark:from-charcoal"
                    />

                    {/* Top Navigation */}
                    <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
                        <div className="inline-flex items-center gap-3">
                            <img
                                src="/images/obeya-logo.png"
                                alt="Obeya Family Roots crest"
                                className="h-12 w-12 rounded-xl border border-gold/60 bg-white object-contain p-0.5 shadow-md"
                            />
                            <div>
                                <span className="block font-display text-lg font-semibold tracking-tight text-white sm:text-2xl">
                                    Obeya Family Roots
                                </span>
                                <span className="hidden text-xs text-amber-200/90 sm:block">
                                    {pageContent.location_subtitle}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3">
                            <Link
                                href="/about"
                                className="hidden min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-amber-100 transition hover:bg-white/15 sm:inline-flex"
                            >
                                About
                            </Link>
                            <Link
                                href="/blog"
                                className="hidden min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-amber-100 transition hover:bg-white/15 sm:inline-flex"
                            >
                                Blog
                            </Link>
                            <ThemeToggle className="border-white/25 bg-white/10 text-white hover:bg-white/20 dark:border-white/25 dark:bg-white/10 dark:text-white" />
                            <Link
                                href="/login"
                                className="inline-flex min-h-[44px] items-center rounded-lg border border-white/25 bg-white/10 px-3.5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20 sm:px-4"
                            >
                                {pageContent.secondary_cta}
                            </Link>
                            <Link
                                href="/register"
                                className="inline-flex min-h-[44px] items-center rounded-lg bg-gold px-3.5 text-sm font-semibold text-charcoal shadow-md transition hover:bg-[#cca558] sm:px-4"
                            >
                                Create account
                            </Link>
                        </div>
                    </header>

                    {/* Hero Content */}
                    <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 pt-8 pb-24 sm:px-6 md:pt-14 md:pb-28 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                            <p className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/15 px-4 py-1.5 text-xs font-semibold tracking-wider text-amber-200 uppercase backdrop-blur">
                                <Crown className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                                {pageContent.hero_badge}
                            </p>
                            <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                                {pageContent.hero_title}
                            </h1>
                            {pageContent.hero_subheading && (
                                <p className="mt-3 font-display text-xl font-medium tracking-wide text-amber-200/95 sm:text-2xl">
                                    {pageContent.hero_subheading}
                                </p>
                            )}
                            <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-relaxed text-stone-100/90 sm:text-lg">
                                {pageContent.hero_subtitle}
                            </p>

                            <div className="mt-5 flex flex-wrap gap-2 text-xs text-amber-100/90">
                                {pageContent.pill_1 && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 backdrop-blur">
                                        <MapPin className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                                        {pageContent.pill_1}
                                    </span>
                                )}
                                {pageContent.pill_2 && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 backdrop-blur">
                                        <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                                        {pageContent.pill_2}
                                    </span>
                                )}
                                {pageContent.pill_3 && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 backdrop-blur">
                                        <Users className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                                        {pageContent.pill_3}
                                    </span>
                                )}
                            </div>

                            <div className="mt-8 flex flex-wrap items-center gap-4">
                                <Link
                                    href="/register"
                                    className="inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-gold px-6 text-base font-semibold text-charcoal shadow-lg transition hover:bg-[#cca558]"
                                >
                                    {pageContent.primary_cta}
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                                <Link
                                    href="/about"
                                    className="inline-flex min-h-[50px] items-center rounded-xl border border-white/35 bg-white/10 px-6 text-base font-medium text-white backdrop-blur transition hover:bg-white/20"
                                >
                                    About Our Family
                                </Link>
                            </div>
                        </div>

                        {/* Royal Crest Showcase Card */}
                        <div className="flex justify-center lg:col-span-5">
                            <div className="relative rounded-3xl border-2 border-gold/60 bg-white/95 p-6 shadow-2xl backdrop-blur sm:p-8">
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-[#4A1D7A] to-forest px-4 py-1 text-[11px] font-semibold tracking-wider text-amber-200 uppercase shadow">
                                    Royal Crest
                                </div>
                                <img
                                    src="/images/obeya-logo.png"
                                    alt="Obeya Family Roots Royal Crest"
                                    className="mx-auto w-60 max-w-full object-contain sm:w-72"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Sleek Interactive Founding Generations Strip (Gen 0, Gen 1, Gen 2) */}
                <section aria-label="Founding Royal Generations" className="relative z-10 mx-auto -mt-12 w-full max-w-6xl px-4 sm:px-6">
                    <div className="grid gap-5 sm:grid-cols-3">
                        {generationLinks.map((item, idx) => {
                            const accent = CARD_ACCENTS[idx % CARD_ACCENTS.length];
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gold/30 bg-card shadow-lg transition duration-200 hover:-translate-y-1 hover:shadow-xl dark:border-gold/25 dark:bg-surface ${accent.ring}`}
                                >
                                    <div className={`h-1.5 w-full bg-gradient-to-r ${accent.bar}`} />
                                    <div className="p-5 sm:p-6">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wider uppercase ${accent.pill}`}>
                                                {idx === 0 && <Crown className="h-3 w-3 text-gold" aria-hidden="true" />}
                                                {item.gen}
                                            </span>
                                            <span className="font-display text-2xl font-semibold text-gold/35 transition group-hover:text-gold/70">
                                                0{idx}
                                            </span>
                                        </div>
                                        <h2 className="mt-4 font-display text-2xl font-semibold text-ink transition group-hover:text-[#4A1D7A] dark:text-stone-100 dark:group-hover:text-gold">
                                            {item.name}
                                        </h2>
                                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                                            {item.note}
                                        </p>
                                        <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-forest transition group-hover:gap-2.5 dark:text-gold">
                                            Explore this generation
                                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </section>

                {/* Feature Cards */}
                <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6">
                    <div className="grid gap-6 sm:grid-cols-3">
                        <div className="rounded-2xl border border-warm-border bg-card p-6 shadow-sm transition hover:border-[#5B2391]/40 dark:border-surface-border dark:bg-surface">
                            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#4A1D7A]/12 text-[#4A1D7A] dark:bg-[#7A3EB8]/25 dark:text-purple-300">
                                <Crown className="h-6 w-6" aria-hidden="true" />
                            </span>
                            <h2 className="mt-4 font-display text-xl font-semibold">{pageContent.feature_1_title}</h2>
                            <p className="mt-2 text-sm leading-relaxed text-ink-muted dark:text-stone-400">
                                {pageContent.feature_1_body}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-warm-border bg-card p-6 shadow-sm transition hover:border-gold/60 dark:border-surface-border dark:bg-surface">
                            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gold/15 text-[#9A742B] dark:bg-gold/20 dark:text-gold">
                                <Images className="h-6 w-6" aria-hidden="true" />
                            </span>
                            <h2 className="mt-4 font-display text-xl font-semibold">{pageContent.feature_2_title}</h2>
                            <p className="mt-2 text-sm leading-relaxed text-ink-muted dark:text-stone-400">
                                {pageContent.feature_2_body}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-warm-border bg-card p-6 shadow-sm transition hover:border-forest/50 dark:border-surface-border dark:bg-surface">
                            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-forest/12 text-forest dark:bg-emerald-900/40 dark:text-emerald-300">
                                <Globe className="h-6 w-6" aria-hidden="true" />
                            </span>
                            <h2 className="mt-4 font-display text-xl font-semibold">{pageContent.feature_3_title}</h2>
                            <p className="mt-2 text-sm leading-relaxed text-ink-muted dark:text-stone-400">
                                {pageContent.feature_3_body}
                            </p>
                        </div>
                    </div>
                </main>

                <footer className="border-t border-warm-border bg-card/60 px-6 py-5 text-center text-xs text-ink-muted dark:border-surface-border dark:bg-surface/60 dark:text-stone-500">
                    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2">
                        <span className="inline-flex items-center gap-1.5">
                            <Lock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                            {pageContent.footer_text}
                        </span>
                        <Link href="/about" className="font-medium text-forest hover:underline dark:text-gold">
                            About the Obeya Royal Family
                        </Link>
                        <Link href="/blog" className="font-medium text-forest hover:underline dark:text-gold">
                            Family Blog
                        </Link>
                    </div>
                </footer>
            </div>
        </>
    );
}
