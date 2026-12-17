import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Bell, Menu, MessageCircle, RefreshCw, Settings, User, Wind, X } from 'lucide-react';
import { useAppContext } from '../../contexts/AppContext';
import { ThemeToggle } from './ThemeToggle';

const NAV_LINKS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/forecast', label: 'Forecast', end: false },
  { to: '/best-time', label: 'Best Time', end: false },
  { to: '/explore', label: 'Explore Map', end: false },
  { to: '/history', label: 'Historical Trends', end: false },
  { to: '/assistant', label: 'Ask AI', end: false },
];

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

  return (
    <header
      className={`sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md ${trimClass}`}
    >
      {theme === 'festive' && (
        <div
          aria-hidden="true"
          className="flex items-center justify-around overflow-hidden bg-gradient-to-r from-[#14532d] via-[#7f1d1d] to-[#14532d] px-3 py-1"
        >
          {Array.from({ length: 18 }).map((_, i) => {
            const colors = ['#ef4444', '#22c55e', '#facc15', '#38bdf8'];
            const c = colors[i % colors.length];
            return (
              <span
                key={i}
                className="festive-bulb inline-block h-2 w-2 rounded-full"
                style={{
                  backgroundColor: c,
                  boxShadow: `0 0 8px ${c}`,
                  animationDelay: `${(i % 4) * 0.35}s`,
                }}
              />
            );
          })}
        </div>
      )}
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Logo + App Name */}
        <div className="flex items-center gap-2.5">
          <NavLink
            to="/"
            className="flex items-center gap-2.5 text-[var(--text-primary)]"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#101D2B] text-[#A8E6CF]">
              <Wind className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight">Clear Air Window</span>
          </NavLink>

          {theme === 'festive' && (
            <span className="hidden rounded-full bg-gradient-to-r from-[#dc2626] via-[#15803d] to-[#b91c1c] px-3 py-1 text-[11px] font-bold text-white shadow-sm sm:inline-block">
              🎄 Merry Christmas · Winter ❄️
            </span>
          )}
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
        <div className="flex items-center gap-2">
          <span className="hidden text-xs font-medium text-[var(--text-muted)] md:inline">
            {selectedLocation.name}
          </span>

          <div className="hidden sm:block">
            <ThemeToggle theme={theme} onChange={setTheme} />
          </div>

          <NavLink
            to="/settings"
            aria-label="Alerts and settings"
            title="Alerts & Settings"
            className={({ isActive }) =>
              `relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] border transition ${
                isActive
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`
            }
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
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
            className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden md:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden">
          <nav aria-label="Mobile" className="grid grid-cols-2 gap-1.5">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-[10px] px-3 py-2 text-sm font-medium ${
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
                `rounded-[10px] px-3 py-2 text-sm font-medium ${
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
              className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3 text-xs font-semibold text-[var(--text-primary)]"
            >
              <User className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>{userProfile ? `${userProfile.first_name}'s Account` : 'Sign In / Google ID'}</span>
            </button>
            <ThemeToggle theme={theme} onChange={setTheme} />
          </div>
        </div>
      )}
    </header>
  );
}
