import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  Clock,
  Home,
  Map as MapIcon,
  Menu,
  MessageCircle,
  Moon,
  RefreshCw,
  Settings,
  Snowflake,
  Sun,
  User,
  X,
} from 'lucide-react';
import aqiLogoUrl from '../../assets/aqi-logo.svg';
import { useAppContext } from '../../contexts/AppContext';
import { ThemeToggle } from './ThemeToggle';

const NAV_LINKS = [
  { to: '/', label: 'Overview', shortLabel: 'Home', end: true, Icon: Home },
  { to: '/best-time', label: 'Best Time', shortLabel: 'Best Time', end: false, Icon: Clock },
  { to: '/forecast', label: 'Forecast', shortLabel: 'Forecast', end: false, Icon: CalendarClock },
  { to: '/explore', label: 'Explore Map', shortLabel: 'Map', end: false, Icon: MapIcon },
  { to: '/history', label: 'Historical Trends', shortLabel: 'History', end: false, Icon: Clock },
  { to: '/assistant', label: 'Ask AI', shortLabel: 'Ask AI', end: false, Icon: MessageCircle },
];

const MOBILE_TAB_LINKS = NAV_LINKS.filter((l) => l.to !== '/history');

export function Navbar() {
  const {
    theme,
    setTheme,
    loading,
    refresh,
    selectedLocation,
    userProfile,
    setLoginModalOpen,
    visibleAlertEvaluations,
  } = useAppContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggeredCount = visibleAlertEvaluations.filter((e) => e.triggered).length;

  const trimClass = theme === 'festive' ? 'festive-header-trim' : '';
  const nextTheme = theme === 'light' ? 'dark' : theme === 'dark' ? 'festive' : 'light';

  return (
    <header
      className={`sticky top-0 z-30 border-b border-[var(--border-subtle)] shadow-sm backdrop-blur-md ${
        theme === 'festive'
          ? 'bg-gradient-to-r from-[#fff1f2]/95 via-white/95 to-[#ecfdf5]/95'
          : 'bg-[var(--bg-surface)]/95'
      } ${trimClass}`}
    >
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
        {/* Left: Logo + App Name (+ compact city pill on phone) */}
        <div className="min-w-0 flex items-center gap-2.5">
          <NavLink
            to="/"
            className="flex min-w-0 items-center gap-2 text-[var(--text-primary)] sm:gap-2.5"
          >
            <img
              src={aqiLogoUrl}
              alt=""
              aria-hidden="true"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-[10px] shadow-sm"
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight sm:text-base">
                Clear Air Window
              </span>
              <span className="block truncate text-[11px] font-medium text-[var(--text-muted)] md:hidden">
                {selectedLocation.name}
              </span>
            </span>
          </NavLink>
        </div>

        {/* Center: Desktop Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
                }`
              }
            >
              {link.to === '/assistant' && <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />}
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Controls */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <span className="hidden text-xs font-medium text-[var(--text-muted)] md:inline">
            {selectedLocation.name}
          </span>

          <div className="hidden sm:block">
            <ThemeToggle theme={theme} onChange={setTheme} />
          </div>

          <button
            type="button"
            onClick={() => setTheme(nextTheme)}
            aria-label={`Switch theme (current: ${theme === 'festive' ? 'Winter & Christmas' : theme})`}
            title="Switch Light / Dark / Winter & Christmas theme"
            className={`inline-flex h-9 items-center gap-1 rounded-[10px] border px-2 text-[11px] font-semibold transition sm:hidden ${
              theme === 'festive'
                ? 'border-[#dc2626] bg-[#fee2e2] text-[#991b1b]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)]'
            }`}
          >
            {theme === 'light' && <Sun className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />}
            {theme === 'dark' && <Moon className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />}
            {theme === 'festive' && <Snowflake className="h-3.5 w-3.5 text-[#c81e1e]" aria-hidden="true" />}
            <span className="max-[359px]:hidden">{theme === 'festive' ? 'Xmas' : theme === 'dark' ? 'Dark' : 'Light'}</span>
          </button>

          <NavLink
            to="/settings"
            aria-label="Alerts and settings"
            title="Alerts & Settings"
            className={({ isActive }) =>
              `relative inline-flex h-9 w-9 items-center justify-center rounded-[10px] border transition sm:h-8 sm:w-8 ${
                isActive
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`
            }
          >
            <Bell className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            {triggeredCount > 0 && (
              <span
                className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#16A34A] px-1 text-[10px] font-bold text-white"
                aria-label={`${triggeredCount} active alert`}
              >
                {triggeredCount}
              </span>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            aria-label={userProfile ? `Account profile for ${userProfile.first_name}` : 'Sign in or set profile'}
            className="hidden h-8 items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-soft)] sm:inline-flex"
          >
            <User className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>{userProfile ? userProfile.first_name : 'Sign In'}</span>
          </button>

          <NavLink
            to="/settings"
            aria-label="Settings"
            title="Settings"
            className="hidden h-8 w-8 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-flex"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          </NavLink>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            aria-label="Refresh air quality data"
            className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50 sm:h-8 sm:w-auto sm:px-2.5"
          >
            <RefreshCw
              className={`h-4 w-4 sm:h-3.5 sm:w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden md:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-lg lg:hidden">
          <nav aria-label="Mobile" className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `inline-flex min-h-[44px] items-center rounded-[10px] px-3 py-2 text-sm font-medium ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/settings"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `inline-flex min-h-[44px] items-center rounded-[10px] px-3 py-2 text-sm font-medium ${
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)]'
                }`
              }
            >
              Settings &amp; Alerts
            </NavLink>
          </nav>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3 sm:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setLoginModalOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3 text-xs font-semibold text-[var(--text-primary)]"
            >
              <User className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>{userProfile ? `${userProfile.first_name}'s Account` : 'Sign In'}</span>
            </button>
            <ThemeToggle theme={theme} onChange={setTheme} showLabelsAlways />
          </div>
        </div>
      )}
    </header>
  );
}

/** Fixed thumb-friendly bottom navigation bar for phones and narrow viewports. */
export function MobileBottomNav() {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="mobile-bottom-nav-safe fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2 pt-1.5 shadow-[0_-6px_20px_rgba(16,29,43,0.08)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {MOBILE_TAB_LINKS.map((item) => {
          const Icon = item.Icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition ${
                  isActive
                    ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)] after:absolute after:inset-x-3 after:top-0 after:border-t-[3px] after:border-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span className="truncate leading-none">{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
