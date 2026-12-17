import { MessageCircle, Moon, RefreshCw, Snowflake, Sun } from 'lucide-react';
import type { LocationPoint } from '../types/api';
import type { AppTheme } from '../utils/aqiLabels';

export type ScreenTab = 'best-window' | 'dashboard' | 'forecast' | 'map' | 'chat';

interface NavbarProps {
  activeTab: ScreenTab;
  onTabChange: (tab: ScreenTab) => void;
  location: LocationPoint;
  loading: boolean;
  onRefresh: () => void;
  theme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
}

const NAV_ITEMS: Array<{ id: ScreenTab; label: string }> = [
  { id: 'best-window', label: 'Best Time' },
  { id: 'dashboard', label: 'Air Now' },
  { id: 'forecast', label: 'Forecast' },
  { id: 'map', label: 'Map' },
  { id: 'chat', label: 'Ask AI' },
];

export function Navbar({
  activeTab,
  onTabChange,
  location,
  loading,
  onRefresh,
  theme,
  onThemeChange,
}: NavbarProps) {
  function renderThemeControls() {
    const isFestive = theme === 'christmas';
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onThemeChange(isFestive ? 'light' : 'christmas')}
          aria-pressed={isFestive}
          aria-label="Toggle Winter Christmas theme"
          title="Winter / Christmas Mode"
          className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition ${
            isFestive
              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Winter</span>
        </button>

        <button
          type="button"
          onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh air quality data"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 pt-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:py-0">
        <div className="flex items-center justify-between py-1 lg:py-3.5">
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
              Clear Air Window
            </h1>
            <span className="text-xs text-[var(--text-secondary)]">{location.name}</span>
          </div>

          <div className="lg:hidden">{renderThemeControls()}</div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <nav aria-label="Primary" className="flex w-full items-center gap-1 overflow-x-auto sm:w-auto sm:gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border-[var(--accent)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.id === 'chat' && <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:inline-flex">{renderThemeControls()}</div>
        </div>
      </div>
    </header>
  );
}
