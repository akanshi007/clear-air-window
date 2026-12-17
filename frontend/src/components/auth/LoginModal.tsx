import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, LogOut, Mail, Phone, Sparkles, User, X } from 'lucide-react';
import { useAppContext } from '../../contexts/AppContext';
import type { UserProfile } from '../../types/api';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: { theme?: string; size?: string; width?: number; text?: string }
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || '';
const GOOGLE_ACCOUNTS_KEY = 'clear_air_window_google_accounts_v1';

function decodeGoogleJwt(token: string): Partial<UserProfile> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2 || !parts[1]) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    const payload = JSON.parse(json) as {
      given_name?: string;
      family_name?: string;
      name?: string;
      email?: string;
    };
    const first = payload.given_name || payload.name?.split(' ')[0] || '';
    const last = payload.family_name || payload.name?.split(' ').slice(1).join(' ') || '';
    if (!first || !payload.email) return null;
    return {
      first_name: first,
      last_name: last,
      email: payload.email,
      auth_provider: 'google',
    };
  } catch {
    return null;
  }
}

function deriveNameFromEmail(email: string): { first: string; last: string } {
  const local = (email.split('@')[0] || 'User').replace(/[0-9_+]+$/g, '') || email.split('@')[0] || 'User';
  const parts = local
    .split(/[._-]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (parts.length >= 2) {
    return { first: cap(parts[0]), last: cap(parts.slice(1).join(' ')) };
  }
  return { first: cap(parts[0] || 'User'), last: '' };
}

function loadRecentGoogleAccounts(): UserProfile[] {
  try {
    const raw = localStorage.getItem(GOOGLE_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as UserProfile[]) : [];
  } catch {
    return [];
  }
}

function saveRecentGoogleAccount(profile: UserProfile): UserProfile[] {
  const existing = loadRecentGoogleAccounts().filter(
    (a) => a.email.toLowerCase() !== profile.email.toLowerCase()
  );
  const next = [profile, ...existing].slice(0, 4);
  try {
    localStorage.setItem(GOOGLE_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

function GoogleLogoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5.04c1.94 0 3.51.68 4.74 1.81l3.48-3.48C18.14 1.44 15.3 0 12 0 7.31 0 3.26 2.69 1.27 6.6l4.05 3.14C6.28 6.91 8.9 5.04 12 5.04z"
      />
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.76 2.91c2.2-2.03 3.66-5.02 3.66-8.73z"
      />
      <path
        fill="#FBBC05"
        d="M5.32 14.26A7.12 7.12 0 0 1 4.95 12c0-.79.14-1.55.37-2.26L1.27 6.6A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.27 5.4l4.05-3.14z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.76-2.91c-1.08.72-2.45 1.16-4.17 1.16-3.1 0-5.72-1.87-6.68-4.58L1.27 17.4C3.26 21.31 7.31 24 12 24z"
      />
    </svg>
  );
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
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const googleEmailInputRef = useRef<HTMLInputElement>(null);

  const firstId = useId();
  const lastId = useId();
  const mobileId = useId();
  const emailId = useId();
  const googleEmailId = useId();
  const googleNameId = useId();
  const googleMobileId = useId();

  const [step, setStep] = useState<'main' | 'google'>('main');
  const [recentGoogleAccounts, setRecentGoogleAccounts] = useState<UserProfile[]>(() =>
    loadRecentGoogleAccounts()
  );

  const [firstName, setFirstName] = useState(userProfile?.first_name ?? '');
  const [lastName, setLastName] = useState(userProfile?.last_name ?? '');
  const [mobile, setMobile] = useState(userProfile?.mobile ?? '');
  const [email, setEmail] = useState(userProfile?.email ?? '');

  const [googleEmail, setGoogleEmail] = useState(
    userProfile?.auth_provider === 'google' ? userProfile.email : ''
  );
  const [googleDisplayName, setGoogleDisplayName] = useState(
    userProfile?.auth_provider === 'google'
      ? `${userProfile.first_name} ${userProfile.last_name}`.trim()
      : ''
  );
  const [googleMobile, setGoogleMobile] = useState(userProfile?.mobile ?? '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFirstName(userProfile?.first_name ?? '');
    setLastName(userProfile?.last_name ?? '');
    setMobile(userProfile?.mobile ?? '');
    setEmail(userProfile?.email ?? '');
    if (userProfile?.auth_provider === 'google') {
      setGoogleEmail(userProfile.email);
      setGoogleDisplayName(`${userProfile.first_name} ${userProfile.last_name}`.trim());
    }
    setGoogleMobile(userProfile?.mobile ?? '');
  }, [userProfile, loginModalOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (loginModalOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      setRecentGoogleAccounts(loadRecentGoogleAccounts());
    } else if (dialog.open) {
      dialog.close();
      setStep('main');
      setError(null);
    }
  }, [loginModalOpen]);

  useEffect(() => {
    if (step === 'google') {
      setTimeout(() => googleEmailInputRef.current?.focus(), 60);
    }
  }, [step]);

  // Optional live Google Identity Services button when VITE_GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!loginModalOpen || !GOOGLE_CLIENT_ID || !googleBtnRef.current) return;

    function initGis() {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (!response.credential) return;
          const decoded = decodeGoogleJwt(response.credential);
          if (!decoded?.first_name || !decoded?.email) {
            setError('Could not read Google account details.');
            return;
          }
          const nextProfile: UserProfile = {
            first_name: decoded.first_name,
            last_name: decoded.last_name ?? '',
            email: decoded.email,
            mobile: mobile.trim() || undefined,
            auth_provider: 'google',
          };
          setRecentGoogleAccounts(saveRecentGoogleAccount(nextProfile));
          void saveUserProfile(nextProfile).then(() => setLoginModalOpen(false));
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
        text: 'continue_with',
      });
    }

    if (window.google?.accounts?.id) {
      initGis();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGis;
    document.head.appendChild(script);
  }, [loginModalOpen, mobile, saveUserProfile, setLoginModalOpen]);

  async function completeLogin(profile: UserProfile) {
    setError(null);
    setSaving(true);
    try {
      await saveUserProfile(profile);
      if (profile.auth_provider === 'google') {
        setRecentGoogleAccounts(saveRecentGoogleAccount(profile));
      }
      setLoginModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile right now.');
    } finally {
      setSaving(false);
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

  async function handleGoogleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = googleEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter your valid Google ID email (e.g. yourname@gmail.com).');
      return;
    }

    const rawName = googleDisplayName.trim();
    let gFirst = '';
    let gLast = '';
    if (rawName) {
      const parts = rawName.split(/\s+/);
      gFirst = parts[0];
      gLast = parts.slice(1).join(' ');
    } else {
      const derived = deriveNameFromEmail(cleanEmail);
      gFirst = derived.first;
      gLast = derived.last;
    }

    await completeLogin({
      first_name: gFirst,
      last_name: gLast,
      mobile: googleMobile.trim() || undefined,
      email: cleanEmail,
      auth_provider: 'google',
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
      className="m-auto w-[min(94vw,460px)] rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0 text-[var(--text-primary)] shadow-2xl"
    >
      <div className="space-y-5 p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            {step === 'google' ? (
              <button
                type="button"
                onClick={() => {
                  setStep('main');
                  setError(null);
                }}
                className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to all sign-in options
              </button>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Personal Alerts &amp; Profile
              </p>
            )}
            <h2 id="login-modal-title" className="mt-1 text-xl font-bold text-[var(--text-primary)]">
              {step === 'google'
                ? 'Sign in with Google ID'
                : userProfile
                  ? `Welcome back, ${userProfile.first_name}!`
                  : 'Sign in to Clear Air Window'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {step === 'google'
                ? 'Choose a saved Google ID or enter your Gmail / Google Workspace ID to sign in immediately.'
                : 'Save your name, mobile number, and email for instant SMS & email right-time alerts.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLoginModalOpen(false)}
            aria-label="Close sign in dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {step === 'google' ? (
          <div className="space-y-4">
            {GOOGLE_CLIENT_ID && (
              <div className="flex flex-col items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3">
                <div ref={googleBtnRef} />
                <span className="text-[11px] text-[var(--text-muted)]">Official Google OAuth</span>
              </div>
            )}

            {recentGoogleAccounts.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Choose a Google Account
                </p>
                <div className="space-y-1.5">
                  {recentGoogleAccounts.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={saving}
                      onClick={() => void completeLogin({ ...acc, auth_provider: 'google' })}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3.5 py-2.5 text-left transition hover:border-[var(--accent)] hover:bg-[var(--bg-surface-soft)]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#4285F4] text-xs font-bold text-white">
                          {acc.first_name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            {acc.first_name} {acc.last_name}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)]">{acc.email}</p>
                        </div>
                      </div>
                      <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleGoogleSubmit} className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-4">
              <div>
                <label
                  htmlFor={googleEmailId}
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Google ID / Gmail Address *
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    ref={googleEmailInputRef}
                    id={googleEmailId}
                    type="email"
                    required
                    autoComplete="email"
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={googleNameId}
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Your Name (optional — auto-detected from email if blank)
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id={googleNameId}
                    type="text"
                    autoComplete="name"
                    value={googleDisplayName}
                    onChange={(e) => setGoogleDisplayName(e.target.value)}
                    placeholder="Hitesh Kumar"
                    className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={googleMobileId}
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Mobile Number (for SMS alerts, optional)
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id={googleMobileId}
                    type="tel"
                    autoComplete="tel"
                    value={googleMobile}
                    onChange={(e) => setGoogleMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-[var(--high-text)]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-[12px] bg-[#1a73e8] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1557b0] disabled:opacity-50"
              >
                <GoogleLogoIcon />
                {saving ? 'Signing in...' : 'Sign in with Google ID'}
              </button>

              {!GOOGLE_CLIENT_ID && (
                <p className="text-center text-[11px] text-[var(--text-muted)]">
                  Local Google ID session mode (add VITE_GOOGLE_CLIENT_ID for live Google OAuth).
                </p>
              )}
            </form>
          </div>
        ) : (
          <>
            {/* Prominent Google ID Trigger */}
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3.5">
              {GOOGLE_CLIENT_ID && (
                <div className="mb-2 flex flex-col items-center">
                  <div ref={googleBtnRef} />
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('google');
                }}
                className="flex h-10 w-full items-center justify-center gap-2.5 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] shadow-sm transition hover:bg-[var(--bg-surface-soft)]"
              >
                <GoogleLogoIcon />
                Continue with Google ID
              </button>

              {recentGoogleAccounts.length > 0 && (
                <p className="text-center text-[11px] text-[var(--text-muted)]">
                  Saved account: {recentGoogleAccounts[0]?.email} (one-tap ready)
                </p>
              )}
            </div>

            <div className="relative flex items-center justify-center">
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Or fill profile details
              </span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

            {/* Profile Form */}
            <form onSubmit={handleFormSubmit} className="space-y-3.5">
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
                      className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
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
                      className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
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
                    className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={mobileId}
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Mobile Number (for SMS alerts)
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id={mobileId}
                    type="tel"
                    autoComplete="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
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
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]"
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
                    className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-[var(--high-text)]" role="alert">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {userProfile ? (
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={saving}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--high-border)] bg-[var(--high-bg)] px-3 text-xs font-semibold text-[var(--high-text)] hover:opacity-90"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign Out
                  </button>
                ) : (
                  <span className="text-[11px] text-[var(--text-muted)]">Synced with your preferences</span>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[12px] bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] shadow-sm hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : userProfile ? 'Update Profile' : 'Save & Continue'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}
