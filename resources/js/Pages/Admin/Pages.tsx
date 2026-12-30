import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ExternalLink, Save, Home, BookOpen } from 'lucide-react';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types/lineage';

interface HomeContent {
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

interface AboutContent {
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

interface PageMeta {
    updated_at: string | null;
    updated_by: string | null;
}

interface AdminPagesProps extends SharedPageProps {
    homeContent: HomeContent;
    aboutContent: AboutContent;
    homeMeta: PageMeta;
    aboutMeta: PageMeta;
}

export default function AdminPages({ homeContent, aboutContent, homeMeta, aboutMeta }: AdminPagesProps) {
    const [activeEditor, setActiveEditor] = useState<'home' | 'about'>('home');

    const homeForm = useForm<HomeContent>(homeContent);
    const aboutForm = useForm<AboutContent>(aboutContent);

    const saveHome = (e: React.FormEvent) => {
        e.preventDefault();
        homeForm.patch('/admin/pages/home', { preserveScroll: true });
    };

    const saveAbout = (e: React.FormEvent) => {
        e.preventDefault();
        aboutForm.patch('/admin/pages/about', { preserveScroll: true });
    };

    return (
        <>
            <Head title="Superadmin — Site Pages" />
            <AdminLayout activeTab="pages">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-semibold">Edit Site Pages</h1>
                        <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">
                            Update the public Homepage and About Page copy directly. Changes publish immediately.
                        </p>
                    </div>
                    <a
                        href={activeEditor === 'home' ? '/' : '/about'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-warm-border bg-card px-4 text-sm font-medium hover:bg-parchment dark:border-surface-border dark:bg-surface dark:hover:bg-charcoal"
                    >
                        <ExternalLink className="h-4 w-4" />
                        View {activeEditor === 'home' ? 'Homepage' : 'About Page'}
                    </a>
                </div>

                {/* Page Switcher Tabs */}
                <div className="mt-6 flex gap-2 border-b border-warm-border pb-3 dark:border-surface-border">
                    <button
                        type="button"
                        onClick={() => setActiveEditor('home')}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-medium transition ${
                            activeEditor === 'home'
                                ? 'bg-forest text-white dark:bg-gold dark:text-charcoal'
                                : 'border border-warm-border bg-card text-ink-muted hover:text-ink dark:border-surface-border dark:bg-surface'
                        }`}
                    >
                        <Home className="h-4 w-4" /> Homepage
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveEditor('about')}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-medium transition ${
                            activeEditor === 'about'
                                ? 'bg-forest text-white dark:bg-gold dark:text-charcoal'
                                : 'border border-warm-border bg-card text-ink-muted hover:text-ink dark:border-surface-border dark:bg-surface'
                        }`}
                    >
                        <BookOpen className="h-4 w-4" /> About Page (/about)
                    </button>
                </div>

                {activeEditor === 'home' ? (
                    <form onSubmit={saveHome} className="mt-6 space-y-6 rounded-2xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                        {homeMeta.updated_at && (
                            <p className="text-xs text-ink-muted">
                                Last updated {new Date(homeMeta.updated_at).toLocaleString()}
                                {homeMeta.updated_by ? ` by ${homeMeta.updated_by}` : ''}
                            </p>
                        )}

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Hero badge"
                                value={homeForm.data.hero_badge}
                                onChange={(v) => homeForm.setData('hero_badge', v)}
                                error={homeForm.errors.hero_badge}
                            />
                            <Field
                                label="Header location subtitle"
                                value={homeForm.data.location_subtitle}
                                onChange={(v) => homeForm.setData('location_subtitle', v)}
                                error={homeForm.errors.location_subtitle}
                            />
                        </div>

                        <Field
                            label="Hero headline"
                            value={homeForm.data.hero_title}
                            onChange={(v) => homeForm.setData('hero_title', v)}
                            error={homeForm.errors.hero_title}
                        />

                        <Field
                            label="Hero sub-heading"
                            value={homeForm.data.hero_subheading}
                            onChange={(v) => homeForm.setData('hero_subheading', v)}
                            error={homeForm.errors.hero_subheading}
                        />

                        <TextareaField
                            label="Hero introduction paragraph"
                            rows={4}
                            value={homeForm.data.hero_subtitle}
                            onChange={(v) => homeForm.setData('hero_subtitle', v)}
                            error={homeForm.errors.hero_subtitle}
                        />

                        <div className="grid gap-4 sm:grid-cols-3">
                            <Field
                                label="Hero Capsule 1"
                                value={homeForm.data.pill_1}
                                onChange={(v) => homeForm.setData('pill_1', v)}
                                error={homeForm.errors.pill_1}
                            />
                            <Field
                                label="Hero Capsule 2"
                                value={homeForm.data.pill_2}
                                onChange={(v) => homeForm.setData('pill_2', v)}
                                error={homeForm.errors.pill_2}
                            />
                            <Field
                                label="Hero Capsule 3"
                                value={homeForm.data.pill_3}
                                onChange={(v) => homeForm.setData('pill_3', v)}
                                error={homeForm.errors.pill_3}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Primary button label"
                                value={homeForm.data.primary_cta}
                                onChange={(v) => homeForm.setData('primary_cta', v)}
                                error={homeForm.errors.primary_cta}
                            />
                            <Field
                                label="Sign in button label"
                                value={homeForm.data.secondary_cta}
                                onChange={(v) => homeForm.setData('secondary_cta', v)}
                                error={homeForm.errors.secondary_cta}
                            />
                        </div>

                        <div className="grid gap-5 border-t border-warm-border pt-5 sm:grid-cols-3 dark:border-surface-border">
                            <div className="space-y-3">
                                <Field
                                    label="Feature Card 1 Title"
                                    value={homeForm.data.feature_1_title}
                                    onChange={(v) => homeForm.setData('feature_1_title', v)}
                                    error={homeForm.errors.feature_1_title}
                                />
                                <TextareaField
                                    label="Feature Card 1 Body"
                                    rows={3}
                                    value={homeForm.data.feature_1_body}
                                    onChange={(v) => homeForm.setData('feature_1_body', v)}
                                    error={homeForm.errors.feature_1_body}
                                />
                            </div>
                            <div className="space-y-3">
                                <Field
                                    label="Feature Card 2 Title"
                                    value={homeForm.data.feature_2_title}
                                    onChange={(v) => homeForm.setData('feature_2_title', v)}
                                    error={homeForm.errors.feature_2_title}
                                />
                                <TextareaField
                                    label="Feature Card 2 Body"
                                    rows={3}
                                    value={homeForm.data.feature_2_body}
                                    onChange={(v) => homeForm.setData('feature_2_body', v)}
                                    error={homeForm.errors.feature_2_body}
                                />
                            </div>
                            <div className="space-y-3">
                                <Field
                                    label="Feature Card 3 Title"
                                    value={homeForm.data.feature_3_title}
                                    onChange={(v) => homeForm.setData('feature_3_title', v)}
                                    error={homeForm.errors.feature_3_title}
                                />
                                <TextareaField
                                    label="Feature Card 3 Body"
                                    rows={3}
                                    value={homeForm.data.feature_3_body}
                                    onChange={(v) => homeForm.setData('feature_3_body', v)}
                                    error={homeForm.errors.feature_3_body}
                                />
                            </div>
                        </div>

                        <Field
                            label="Footer text"
                            value={homeForm.data.footer_text}
                            onChange={(v) => homeForm.setData('footer_text', v)}
                            error={homeForm.errors.footer_text}
                        />

                        <div className="flex justify-end pt-2">
                            <button
                                type="submit"
                                disabled={homeForm.processing}
                                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal"
                            >
                                <Save className="h-4 w-4" />
                                {homeForm.processing ? 'Saving…' : 'Save Homepage'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={saveAbout} className="mt-6 space-y-6 rounded-2xl border border-warm-border bg-card p-6 dark:border-surface-border dark:bg-surface">
                        {aboutMeta.updated_at && (
                            <p className="text-xs text-ink-muted">
                                Last updated {new Date(aboutMeta.updated_at).toLocaleString()}
                                {aboutMeta.updated_by ? ` by ${aboutMeta.updated_by}` : ''}
                            </p>
                        )}

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Banner badge"
                                value={aboutForm.data.badge}
                                onChange={(v) => aboutForm.setData('badge', v)}
                                error={aboutForm.errors.badge}
                            />
                            <Field
                                label="Page headline"
                                value={aboutForm.data.headline}
                                onChange={(v) => aboutForm.setData('headline', v)}
                                error={aboutForm.errors.headline}
                            />
                        </div>

                        <TextareaField
                            label="Introductory summary"
                            rows={3}
                            value={aboutForm.data.intro}
                            onChange={(v) => aboutForm.setData('intro', v)}
                            error={aboutForm.errors.intro}
                        />

                        <div className="space-y-4 border-t border-warm-border pt-5 dark:border-surface-border">
                            <Field
                                label="Section 1 Title"
                                value={aboutForm.data.section_1_title}
                                onChange={(v) => aboutForm.setData('section_1_title', v)}
                                error={aboutForm.errors.section_1_title}
                            />
                            <TextareaField
                                label="Section 1 Body"
                                rows={4}
                                value={aboutForm.data.section_1_body}
                                onChange={(v) => aboutForm.setData('section_1_body', v)}
                                error={aboutForm.errors.section_1_body}
                            />
                        </div>

                        <div className="space-y-4 border-t border-warm-border pt-5 dark:border-surface-border">
                            <Field
                                label="Section 2 Title"
                                value={aboutForm.data.section_2_title}
                                onChange={(v) => aboutForm.setData('section_2_title', v)}
                                error={aboutForm.errors.section_2_title}
                            />
                            <TextareaField
                                label="Section 2 Body"
                                rows={4}
                                value={aboutForm.data.section_2_body}
                                onChange={(v) => aboutForm.setData('section_2_body', v)}
                                error={aboutForm.errors.section_2_body}
                            />
                        </div>

                        <div className="space-y-4 border-t border-warm-border pt-5 dark:border-surface-border">
                            <Field
                                label="Section 3 Title"
                                value={aboutForm.data.section_3_title}
                                onChange={(v) => aboutForm.setData('section_3_title', v)}
                                error={aboutForm.errors.section_3_title}
                            />
                            <TextareaField
                                label="Section 3 Body"
                                rows={4}
                                value={aboutForm.data.section_3_body}
                                onChange={(v) => aboutForm.setData('section_3_body', v)}
                                error={aboutForm.errors.section_3_body}
                            />
                        </div>

                        <TextareaField
                            label="Bottom contact / stewardship note"
                            rows={2}
                            value={aboutForm.data.contact_note}
                            onChange={(v) => aboutForm.setData('contact_note', v)}
                            error={aboutForm.errors.contact_note}
                        />

                        <div className="flex justify-end pt-2">
                            <button
                                type="submit"
                                disabled={aboutForm.processing}
                                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 dark:bg-gold dark:text-charcoal"
                            >
                                <Save className="h-4 w-4" />
                                {aboutForm.processing ? 'Saving…' : 'Save About Page'}
                            </button>
                        </div>
                    </form>
                )}
            </AdminLayout>
        </>
    );
}

function Field({
    label,
    value,
    onChange,
    error,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    error?: string;
}) {
    return (
        <div>
            <label className="block text-sm font-medium">{label}</label>
            <input
                type="text"
                required
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-warm-border bg-parchment px-3.5 text-sm dark:border-surface-border dark:bg-charcoal"
            />
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}

function TextareaField({
    label,
    rows,
    value,
    onChange,
    error,
}: {
    label: string;
    rows: number;
    value: string;
    onChange: (v: string) => void;
    error?: string;
}) {
    return (
        <div>
            <label className="block text-sm font-medium">{label}</label>
            <textarea
                rows={rows}
                required
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-warm-border bg-parchment px-3.5 py-2.5 text-sm dark:border-surface-border dark:bg-charcoal"
            />
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}
