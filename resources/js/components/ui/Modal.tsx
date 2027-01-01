import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    children: React.ReactNode;
}

const widthClasses: Record<NonNullable<ModalProps['maxWidth']>, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-2xl',
    '2xl': 'max-w-4xl',
};

export function Modal({ open, onClose, title, description, maxWidth = 'lg', children }: ModalProps) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        if (!open) return;

        previousFocusRef.current = document.activeElement as HTMLElement | null;
        const container = dialogRef.current;

        // Focus first input/select/textarea inside the modal, or fall back to first focusable element
        const firstInput = container?.querySelector<HTMLElement>(
            'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])'
        );
        const focusable = container?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (firstInput) {
            firstInput.focus();
        } else if (focusable && focusable.length > 0) {
            focusable[0].focus();
        } else {
            container?.focus();
        }

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                onCloseRef.current();
                return;
            }

            if (e.key === 'Tab' && container) {
                const items = Array.from(
                    container.querySelectorAll<HTMLElement>(
                        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                    )
                );
                if (items.length === 0) return;

                const first = items[0];
                const last = items[items.length - 1];

                if (e.shiftKey) {
                    if (document.activeElement === first || !container.contains(document.activeElement)) {
                        e.preventDefault();
                        last.focus();
                    }
                } else {
                    if (document.activeElement === last || !container.contains(document.activeElement)) {
                        e.preventDefault();
                        first.focus();
                    }
                }
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            previousFocusRef.current?.focus();
        };
    }, [open]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            role="presentation"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
                tabIndex={-1}
                className={`relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border border-warm-border bg-card shadow-xl dark:border-surface-border dark:bg-surface ${widthClasses[maxWidth]}`}
            >
                <div className="flex items-start justify-between gap-4 border-b border-warm-border px-6 py-4 dark:border-surface-border">
                    <div>
                        <h2 id="modal-title" className="font-display text-xl font-semibold text-ink dark:text-stone-100">
                            {title}
                        </h2>
                        {description && (
                            <p className="mt-1 text-sm text-ink-muted dark:text-stone-400">{description}</p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition hover:bg-parchment hover:text-ink dark:text-stone-400 dark:hover:bg-charcoal dark:hover:text-stone-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className="overflow-y-auto px-6 py-5">{children}</div>
            </div>
        </div>
    );
}
