import { Moon, RefreshCw, Sun } from 'lucide-react';
import type { LocationPoint } from '../types/api';

export type ScreenTab = 'best-window' | 'dashboard' | 'forecast' | 'map';

interface NavbarProps {
  activeTab: ScreenTab;
  onTabChange: (tab: ScreenTab) => void;
  location: LocationPoint;
  loading: boolean;
  onRefresh: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{ id: ScreenTab; label: string }> = [
  { id: 'best-window', label: 'Time Planner' },
  { id: 'dashboard', label: 'Current Air' },
  { id: 'forecast', label: '24h Forecast' },
  { id: 'map', label: 'Local Area Map' },
];

export function Navbar({
  activeTab,
  onTabChange,
  location,
  loading,
  onRefresh,
  theme,
  onToggleTheme,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 pt-3.5 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8 lg:pb-0">
        <div className="flex items-center justify-between pb-2.5 lg:pb-3.5">
          <div className="flex items-center gap-3">
            <div className="h-7 w-1.5 rounded-sm bg-[var(--accent)]" aria-hidden="true" />
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h1 className="text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
                Clear Air Window
              </h1>
              <span className="text-xs text-[var(--text-secondary)]">
                {location.country || 'India'}
                {location.admin1 ? ` › ${location.admin1}` : ''} ›{' '}
                <strong className="font-medium text-[var(--text-primary)]">{location.name}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-8 items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
              aria-label="Refresh readings"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <nav aria-label="Primary views" className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 sm:w-auto sm:gap-4">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`whitespace-nowrap border-b-2 px-1 pb-2.5 pt-1 text-xs font-medium transition-colors sm:px-2 sm:text-sm ${
                    isActive
                      ? 'border-[var(--accent)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="mb-2.5 hidden items-center gap-2 lg:inline-flex">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
              aria-label="Refresh readings"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
