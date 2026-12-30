import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

interface ThemeToggleProps {
    showLabel?: boolean;
    className?: string;
}

export function ThemeToggle({ showLabel = false, className = '' }: ThemeToggleProps) {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg border border-warm-border bg-card px-3 text-sm font-medium text-ink transition hover:bg-parchment dark:border-surface-border dark:bg-surface dark:text-stone-100 dark:hover:bg-charcoal ${className}`}
        >
            {theme === 'dark' ? (
                <>
                    <Sun className="h-4 w-4 text-gold" aria-hidden="true" />
                    {showLabel && <span>Light theme</span>}
                </>
            ) : (
                <>
                    <Moon className="h-4 w-4 text-forest" aria-hidden="true" />
                    {showLabel && <span>Dark theme</span>}
                </>
            )}
        </button>
    );
}
