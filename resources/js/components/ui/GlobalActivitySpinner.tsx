import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';

export function GlobalActivitySpinner() {
    const [active, setActive] = useState(false);
    const [label, setLabel] = useState('Loading…');
    const pendingCountRef = useRef(0);
    const showTimerRef = useRef<number | null>(null);

    useEffect(() => {
        const stop = () => {
            pendingCountRef.current = Math.max(0, pendingCountRef.current - 1);
            if (pendingCountRef.current === 0) {
                if (showTimerRef.current !== null) {
                    window.clearTimeout(showTimerRef.current);
                    showTimerRef.current = null;
                }
                setActive(false);
            }
        };

        const offStart = router.on('start', (event) => {
            pendingCountRef.current += 1;
            const method = (event.detail?.visit?.method || 'get').toLowerCase();
            setLabel(method === 'get' ? 'Loading…' : 'Saving…');

            if (showTimerRef.current === null && !active) {
                showTimerRef.current = window.setTimeout(() => {
                    if (pendingCountRef.current > 0) {
                        setActive(true);
                    }
                    showTimerRef.current = null;
                }, 120);
            }
        });

        const offFinish = router.on('finish', stop);

        return () => {
            offStart();
            offFinish();
            if (showTimerRef.current !== null) {
                window.clearTimeout(showTimerRef.current);
            }
        };
    }, []);

    if (!active) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed right-4 bottom-4 z-[90] flex items-center gap-2.5 rounded-full border border-gold/50 bg-charcoal/92 px-4 py-2.5 text-sm font-medium text-white shadow-xl backdrop-blur dark:bg-surface/95"
        >
            <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
            <span>{label}</span>
        </div>
    );
}
