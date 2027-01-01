import { Head, Link } from '@inertiajs/react';
import { Clock, MessageCircle, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';

interface PendingApprovalProps {
    pendingName?: string | null;
    pendingEmail?: string | null;
    adminWhatsappNumber?: string | null;
}

export default function PendingApproval({
    pendingName,
    pendingEmail,
    adminWhatsappNumber,
}: PendingApprovalProps) {
    const waText = encodeURIComponent(
        `Hello Admin, I just registered on Obeya Family Roots${pendingName ? ` as ${pendingName}` : ''}${pendingEmail ? ` (${pendingEmail})` : ''}. Please approve my account.`
    );
    const waUrl = adminWhatsappNumber ? `https://wa.me/${adminWhatsappNumber}?text=${waText}` : null;

    return (
        <>
            <Head title="Pending Admin Approval" />
            <AuthLayout
                title="Pending Admin Approval"
                subtitle="Thank you for joining Obeya Family Roots."
            >
                <div className="space-y-5 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        <Clock className="h-7 w-7" aria-hidden="true" />
                    </div>

                    <div className="space-y-2">
                        <p className="text-base font-medium text-ink dark:text-stone-100">
                            {pendingName ? `Welcome, ${pendingName}!` : 'Your registration has been received.'}
                        </p>
                        <p className="text-sm leading-relaxed text-ink-muted dark:text-stone-400">
                            To protect the privacy of the Obeya Royal Family archive, every new account is reviewed and approved by a family administrator before access is granted.
                        </p>
                    </div>

                    <div className="rounded-xl border border-warm-border bg-parchment/80 p-4 text-left text-xs leading-relaxed text-ink-muted dark:border-surface-border dark:bg-charcoal/80 dark:text-stone-300">
                        <p className="flex items-center gap-2 font-semibold text-forest dark:text-gold">
                            <ShieldCheck className="h-4 w-4 shrink-0" /> What happens next?
                        </p>
                        <ul className="mt-2 list-disc space-y-1 pl-5">
                            <li>Our administrators have been notified of your request.</li>
                            <li>Once approved, you will receive a notification via Email (and SMS/WhatsApp if provided).</li>
                            <li>You will then be able to sign in and explore the Obeya Royal Family Tree.</li>
                        </ul>
                    </div>

                    {waUrl && (
                        <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1ebe5d]"
                        >
                            <MessageCircle className="h-4 w-4" /> Notify Admin on WhatsApp
                        </a>
                    )}

                    <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                        <Link
                            href="/"
                            className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-lg border border-warm-border px-4 text-sm font-medium text-ink hover:bg-parchment dark:border-surface-border dark:text-stone-200 dark:hover:bg-charcoal"
                        >
                            Back to Homepage
                        </Link>
                        <Link
                            href="/login"
                            className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-lg bg-forest px-4 text-sm font-medium text-white hover:bg-forest-hover dark:bg-gold dark:text-charcoal"
                        >
                            Go to Sign In
                        </Link>
                    </div>
                </div>
            </AuthLayout>
        </>
    );
}
