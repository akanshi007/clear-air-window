import { useState } from 'react';
import { Bookmark, CheckCircle2, LogOut, Mail, Phone, Trash2, UserCheck } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { savePreferences } from '../services/apiClient';
import type { SavedLocation } from '../types/api';
import { AwsAlertsPanel } from '../components/AwsAlertsPanel';
import { ThemeToggle } from '../components/layout/ThemeToggle';

export function SettingsPage() {
  const {
    theme,
    setTheme,
    selectedLocation,
    setSelectedLocation,
    savedLocations,
    saveLocation,
    removeLocation,
    duration,
    setDuration,
    userProfile,
    accountUserId,
    setLoginModalOpen,
    signOutProfile,
  } = useAppContext();

  const [saveTag, setSaveTag] = useState<SavedLocation['tag']>('Home');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleDurationSave(nextDuration: 1 | 2 | 3) {
    setDuration(nextDuration);
    if (!accountUserId) {
      setSavedMsg(`Updated default duration locally to ${nextDuration} hour(s).`);
      return;
    }
    try {
      await savePreferences({
        user_id: accountUserId,
        activity_duration: nextDuration,
        preferred_location: selectedLocation,
        saved_locations: savedLocations,
      });
      setSavedMsg(`Default activity duration saved as ${nextDuration} hour(s).`);
    } catch {
      setSavedMsg(`Updated default duration locally to ${nextDuration} hour(s).`);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Preferences &amp; Alerts
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
          Manage your appearance theme, default outing duration, saved locations, and in-app activity alerts.
        </p>
      </div>

      {/* Account & Notification Contact */}
      <section className="space-y-4 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--card-shadow)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Account &amp; Notification Profile
              </h2>
              {userProfile && (
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                  Personal Account
                </span>
              )}
            </div>
            {userProfile ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                  <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  {userProfile.first_name} {userProfile.last_name}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  {userProfile.email}
                </span>
                {userProfile.mobile && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {userProfile.mobile}
                  </span>
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Sign in with your name, mobile number, and email to personalize AI replies and in-app activity alerts.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {userProfile && (
              <button
                type="button"
                onClick={() => void signOutProfile()}
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--high-border)] bg-[var(--high-bg)] px-3 text-xs font-semibold text-[var(--high-text)]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {userProfile ? 'Edit Profile' : 'Sign In'}
            </button>
          </div>
        </div>
      </section>

      {/* Appearance & Duration */}
      <section className="space-y-5 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--card-shadow)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Visual Theme</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Switch between Light, Dark, or Winter · Christmas festive mode.
            </p>
          </div>
          <ThemeToggle theme={theme} onChange={setTheme} showLabelsAlways />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Default Activity Duration
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Used by the Best Time Window Recommendation Engine.
            </p>
          </div>

          <div
            className="grid w-full grid-cols-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-0.5 sm:inline-flex sm:w-auto"
            role="group"
            aria-label="Default activity duration"
          >
            {([1, 2, 3] as const).map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => void handleDurationSave(hrs)}
                className={`min-h-[38px] rounded-[8px] px-3.5 py-1.5 text-xs font-semibold transition sm:min-h-0 ${
                  duration === hrs
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {hrs} {hrs === 1 ? 'hour' : 'hours'}
              </button>
            ))}
          </div>
        </div>

        {savedMsg && (
          <p className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)]" role="status">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {savedMsg}
          </p>
        )}
      </section>

      {/* Saved Locations */}
      <section className="space-y-4 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--card-shadow)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Saved Locations</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Save {selectedLocation.name} as Home, College, Office, or Favourite (synced via /api/preferences).
            </p>
          </div>

          <div className="inline-flex h-11 w-full items-center overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] sm:h-9 sm:w-auto">
            <select
              aria-label="Save location category"
              value={saveTag}
              onChange={(e) => setSaveTag(e.target.value as SavedLocation['tag'])}
              className="h-full bg-transparent px-3 text-base text-[var(--text-primary)] focus:outline-none sm:text-xs"
            >
              <option value="Home">Home</option>
              <option value="College">College</option>
              <option value="Office">Office</option>
              <option value="Favourite">Favourite</option>
            </select>
            <button
              type="button"
              onClick={() => saveLocation(selectedLocation, saveTag)}
              className="inline-flex h-full flex-1 items-center justify-center gap-1.5 bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] sm:flex-none"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              Save {selectedLocation.name}
            </button>
          </div>
        </div>

        <ul className="divide-y divide-[var(--border-subtle)]">
          {savedLocations.map((loc) => (
            <li key={loc.id} className="flex items-center justify-between py-3 text-sm">
              <button
                type="button"
                onClick={() => setSelectedLocation(loc)}
                className="text-left hover:text-[var(--accent)]"
              >
                <span className="font-semibold text-[var(--text-primary)]">{loc.name}</span>
                <span className="ml-2 rounded-full bg-[var(--bg-surface-alt)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
                  {loc.tag}
                </span>
              </button>

              {savedLocations.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeLocation(loc.id)}
                  aria-label={`Delete saved location ${loc.name}`}
                  className="rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--high-text)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Amazon SNS & DynamoDB Alerts */}
      <AwsAlertsPanel location={selectedLocation} defaultThreshold={150} />
    </div>
  );
}
