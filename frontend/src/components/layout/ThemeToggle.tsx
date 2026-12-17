import { Moon, Snowflake, Sun } from 'lucide-react';
import type { AppTheme } from '../../utils/aqiLabels';

interface ThemeToggleProps {
  theme: AppTheme;
  onChange: (theme: AppTheme) => void;
  showLabelsAlways?: boolean;
}

const OPTIONS: Array<{ id: AppTheme; label: string; title: string }> = [
  { id: 'light', label: 'Light', title: 'Light theme' },
  { id: 'dark', label: 'Dark', title: 'Dark theme' },
  { id: 'festive', label: 'Winter · Xmas', title: 'Winter & Christmas theme' },
];

export function ThemeToggle({ theme, onChange, showLabelsAlways = false }: ThemeToggleProps) {
  function renderIcon(id: AppTheme) {
    switch (id) {
      case 'light':
        return <Sun className="h-3.5 w-3.5" aria-hidden="true" />;
      case 'dark':
        return <Moon className="h-3.5 w-3.5" aria-hidden="true" />;
      case 'festive':
        return <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />;
    }
  }

  return (
    <div
      className="inline-flex rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-0.5"
      role="group"
      aria-label="Theme mode"
    >
      {OPTIONS.map((opt) => {
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            title={opt.title}
            aria-label={opt.title}
            className={`inline-flex h-7 items-center gap-1 rounded-[8px] px-2 text-xs font-medium transition ${
              active
                ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {renderIcon(opt.id)}
            <span className={showLabelsAlways ? 'inline' : 'hidden xl:inline'}>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
