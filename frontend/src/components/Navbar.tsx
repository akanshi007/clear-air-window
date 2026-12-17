import { MessageCircle, Moon, RefreshCw, Snowflake, Sun, TreePine } from 'lucide-react';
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

const THEME_OPTIONS: Array<{ id: AppTheme; label: string; title: string }> = [
  { id: 'light', label: 'Light', title: 'Plain light theme' },
  { id: 'winter', label: 'Winter', title: 'Cool icy winter theme' },
  { id: 'christmas', label: 'Christmas', title: 'Festive Dec 25 Christmas theme' },
  { id: 'dark', label: 'Dark', title: 'Dark theme' },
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
  function renderThemeIcon(id: AppTheme) {
    switch (id) {
      case 'light':
        return <Sun className="h-3.5 w-3.5" aria-hidden="true" />;
      case 'winter':
        return <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />;
      case 'christmas':
        return <TreePine className="h-3.5 w-3.5" aria-hidden="true" />;
      case 'dark':
        return <Moon className="h-3.5 w-3.5" aria-hidden="true" />;
    }
  }

  function renderControls() {
    return (
      <div className="flex items-center gap-1.5">
        <div
          className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-0.5"
          role="group"
          aria-label="Theme selection"
        >
          {THEME_OPTIONS.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onThemeChange(opt.id)}
                aria-pressed={active}
                title={opt.title}
                aria-label={opt.title}
                className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {renderThemeIcon(opt.id)}
                <span className="hidden md:inline">{opt.label}</span>
              </button>
            );
          })}
        </div>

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

  const trimClass =
    theme === 'christmas'
      ? 'christmas-header-trim'
      : theme === 'winter'
        ? 'winter-header-trim'
        : '';

  return (
    <header className={`sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] ${trimClass}`}>
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 pt-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:py-0">
        <div className="flex items-center justify-between gap-2 py-1 lg:py-3.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
              Clear Air Window
            </h1>
            <span className="text-xs text-[var(--text-secondary)]">{location.name}</span>
            {theme === 'christmas' && (
              <span className="rounded-full bg-[#fef2f2] px-2 py-0.5 text-[11px] font-medium text-[#b91c1c] ring-1 ring-[#fecaca]">
                Christmas · Dec 25
              </span>
            )}
            {theme === 'winter' && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)] ring-1 ring-[var(--accent-border)]">
                Winter Frost
              </span>
            )}
          </div>

          <div className="lg:hidden">{renderControls()}</div>
        </div>

        <div className="flex items-center justify-between gap-3">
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

          <div className="hidden lg:inline-flex">{renderControls()}</div>
        </div>
      </div>
    </header>
  );
}
