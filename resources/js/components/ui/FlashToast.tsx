import { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import type { SharedPageProps } from '@/types/lineage';

export function FlashToast() {
    const { flash } = usePage<SharedPageProps>().props;
    const [dismissed, setDismissed] = useState(false);

    const message = flash?.success || flash?.status || flash?.error || null;
    const isError = Boolean(flash?.error && !flash?.success);

    useEffect(() => {
        setDismissed(false);
        if (!message) return;
        const timer = setTimeout(() => setDismissed(true), 6000);
        return () => clearTimeout(timer);
    }, [message]);

    if (!message || dismissed) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            className={`fixed right-4 bottom-20 z-50 flex max-w-md items-center gap-3 rounded-xl border px-4 py-3 shadow-lg md:bottom-6 ${
                isError
                    ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/90 dark:text-red-100'
                    : 'border-forest/30 bg-card text-ink dark:border-gold/40 dark:bg-surface dark:text-stone-100'
            }`}
        >
            {isError ? (
                <AlertCircle className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-forest dark:text-gold" aria-hidden="true" />
            )}
            <p className="text-sm font-medium">{message}</p>
            <button
                type="button"
                onClick={() => setDismissed(true)}
                aria-label="Dismiss notification"
                className="ml-auto flex h-8 w-8 items-center justify-center rounded-md opacity-70 hover:opacity-100"
            >
                <X className="h-4 w-4" />
            </button>
        </div>
    );
}
