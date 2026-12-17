import { useEffect, useId, useState, useRef } from 'react';
import {
  CheckCircle2,
  LogOut,
  Mail,
  Phone,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAppContext } from '../../contexts/AppContext';
import type { UserProfile } from '../../types/api';

const SAVED_ACCOUNTS_KEY = 'clear_air_window_google_accounts_v1';

function loadSavedAccounts(): UserProfile[] {
  try {
    const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as UserProfile[]) : [];
  } catch {
    return [];
  }
}

function saveAccountToList(profile: UserProfile): UserProfile[] {
  const existing = loadSavedAccounts().filter(
    (a) => a.email.toLowerCase() !== profile.email.toLowerCase()
  );
  const next = [profile, ...existing].slice(0, 6);
  try {
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

function removeAccountFromList(emailToRemove: string): UserProfile[] {
  const next = loadSavedAccounts().filter(
    (a) => a.email.toLowerCase() !== emailToRemove.toLowerCase()
  );
  try {
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function LoginModal() {
  const {
    loginModalOpen,
    setLoginModalOpen,
    userProfile,
    saveUserProfile,
    signOutProfile,
  } = useAppContext();

  const dialogRef = useRef<HTMLDialogElement>(null);

  const firstId = useId();
  const lastId = useId();
  const mobileId = useId();
  const emailId = useId();

  const [savedAccounts, setSavedAccounts] = useState<UserProfile[]>(() => loadSavedAccounts());

  const [firstName, setFirstName] = useState(userProfile?.first_name ?? '');
  const [lastName, setLastName] = useState(userProfile?.last_name ?? '');
  const [mobile, setMobile] = useState(userProfile?.mobile ?? '');
  const [email, setEmail] = useState(userProfile?.email ?? '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFirstName(userProfile?.first_name ?? '');
    setLastName(userProfile?.last_name ?? '');
    setMobile(userProfile?.mobile ?? '');
    setEmail(userProfile?.email ?? '');
  }, [userProfile, loginModalOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (loginModalOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      setSavedAccounts(loadSavedAccounts());
    } else if (dialog.open) {
      dialog.close();
      setError(null);
    }
  }, [loginModalOpen]);

  async function completeLogin(profile: UserProfile) {
    setError(null);
    setSaving(true);
    try {
      setSavedAccounts(saveAccountToList(profile));
      await saveUserProfile(profile);
      setLoginModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile right now.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveAccount(accEmail: string) {
    const next = removeAccountFromList(accEmail);
    setSavedAccounts(next);
    if (userProfile?.email.toLowerCase() === accEmail.toLowerCase()) {
      await signOutProfile();
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanFirst = firstName.trim();
    const cleanEmail = email.trim();
    if (!cleanFirst) {
      setError('Please enter your first name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    await completeLogin({
      first_name: cleanFirst,
      last_name: lastName.trim(),
      mobile: mobile.trim() || undefined,
      email: cleanEmail,
      auth_provider: 'form',
    });
  }

  async function handleSignOut() {
    setSaving(true);
    try {
      await signOutProfile();
      setLoginModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="login-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        setLoginModalOpen(false);
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          setLoginModalOpen(false);
        }
      }}
      className="m-auto max-h-[90dvh] w-[min(94vw,470px)] overflow-y-auto overscroll-contain rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0 text-[var(--text-primary)] shadow-2xl"
    >
      <div className="space-y-4 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Account &amp; Profile Sign-In
            </p>
            <h2 id="login-modal-title" className="mt-1 text-xl font-bold text-[var(--text-primary)]">
              {userProfile
                ? `Signed in as ${userProfile.first_name}`
                : 'Sign in to Clear Air Window'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Sign in to save preferences and personalize your outdoor activity alerts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLoginModalOpen(false)}
            aria-label="Close sign in dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Saved Accounts Switcher with Remove Account option */}
        {savedAccounts.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Saved Accounts on This Browser
            </p>
            <div className="space-y-1.5">
              {savedAccounts.map((acc) => {
                const isActive =
                  userProfile?.email.toLowerCase() === acc.email.toLowerCase();
                return (
                  <div
                    key={acc.email}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void completeLogin(acc)}
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-white">
                        {acc.first_name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {acc.first_name} {acc.last_name}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {acc.email}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {isActive && (
                        <CheckCircle2
                          className="h-4 w-4 text-[var(--accent)]"
                          aria-label="Active account"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => void handleRemoveAccount(acc.email)}
                        title={`Remove ${acc.email}`}
                        aria-label={`Remove account ${acc.email}`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--high-border)] bg-[var(--high-bg)] px-2.5 text-[11px] font-medium text-[var(--high-text)] hover:opacity-85 sm:min-h-[28px] sm:px-2"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Profile Form */}
        <form onSubmit={handleFormSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={firstId}
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                First Name *
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)] sm:top-2.5"
                  aria-hidden="true"
                />
                <input
                  id={firstId}
                  type="text"
                  required
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Aarav"
                  className="h-11 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:h-9 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={lastId}
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Last Name
              </label>
              <input
                id={lastId}
                type="text"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Sharma"
                className="h-11 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:h-9 sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={mobileId}
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Mobile Number (optional)
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)] sm:top-2.5"
                aria-hidden="true"
              />
              <input
                id={mobileId}
                type="tel"
                autoComplete="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98765 43210"
                className="h-11 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:h-9 sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={emailId}
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Email Address *
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)] sm:top-2.5"
                aria-hidden="true"
              />
              <input
                id={emailId}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:h-9 sm:text-sm"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-[var(--high-text)]" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {userProfile ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={saving}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[var(--high-border)] bg-[var(--high-bg)] px-3 text-xs font-semibold text-[var(--high-text)] hover:opacity-90 sm:h-9"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out
              </button>
            ) : (
              <span className="text-[11px] text-[var(--text-muted)]">
                Save profile &amp; personalize AI responses
              </span>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[12px] bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] shadow-sm hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {saving ? 'Saving...' : userProfile ? 'Update Profile' : 'Save & Sign In'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
