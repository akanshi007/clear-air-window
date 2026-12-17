import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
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
        oauth2?: {
          initTokenClient: (cfg: {
            client_id: string;
            scope: string;
            callback: (res: { access_token?: string; error?: string }) => void;
          }) => {
            requestAccessToken: (opts?: { prompt?: string }) => void;
          };
        };
      };
    };
  }
}

const ENV_GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || '';
const GOOGLE_CLIENT_ID_STORAGE_KEY = 'clear_air_window_google_client_id_v1';
const SAVED_ACCOUNTS_KEY = 'clear_air_window_google_accounts_v1';

function isValidGoogleClientId(id: string): boolean {
  const clean = id.trim();
  if (!clean) return false;
  if (/xxxx|example|placeholder/i.test(clean)) return false;
  return /^\d{6,}-[a-zA-Z0-9_-]{6,}\.apps\.googleusercontent\.com$/.test(clean);
}

function getEffectiveGoogleClientId(): string {
  if (isValidGoogleClientId(ENV_GOOGLE_CLIENT_ID)) return ENV_GOOGLE_CLIENT_ID;
  try {
    const stored = localStorage.getItem(GOOGLE_CLIENT_ID_STORAGE_KEY)?.trim() || '';
    if (isValidGoogleClientId(stored)) return stored;
    if (stored) {
      localStorage.removeItem(GOOGLE_CLIENT_ID_STORAGE_KEY);
    }
    return '';
  } catch {
    return '';
  }
}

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
  const local =
    (email.split('@')[0] || 'User').replace(/[0-9_+]+$/g, '') || email.split('@')[0] || 'User';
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
  const oauthClientIdInputId = useId();

  const [step, setStep] = useState<'main' | 'google'>('main');
  const [savedAccounts, setSavedAccounts] = useState<UserProfile[]>(() => loadSavedAccounts());

  const [firstName, setFirstName] = useState(userProfile?.first_name ?? '');
  const [lastName, setLastName] = useState(userProfile?.last_name ?? '');
  const [mobile, setMobile] = useState(userProfile?.mobile ?? '');
  const [email, setEmail] = useState(userProfile?.email ?? '');

  const [googleEmail, setGoogleEmail] = useState('');
  const [googleDisplayName, setGoogleDisplayName] = useState('');
  const [googleMobile, setGoogleMobile] = useState('');

  const [customClientId, setCustomClientId] = useState(() => getEffectiveGoogleClientId());
  const [showOauthConfig, setShowOauthConfig] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeClientId = isValidGoogleClientId(customClientId)
    ? customClientId.trim()
    : ENV_GOOGLE_CLIENT_ID && isValidGoogleClientId(ENV_GOOGLE_CLIENT_ID)
      ? ENV_GOOGLE_CLIENT_ID
      : '';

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
      setStep('main');
      setShowOauthConfig(false);
      setError(null);
    }
  }, [loginModalOpen]);

  useEffect(() => {
    if (step === 'google') {
      setTimeout(() => googleEmailInputRef.current?.focus(), 60);
    }
  }, [step]);

  function ensureGsiScriptLoaded(onReady: () => void) {
    if (window.google?.accounts) {
      onReady();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', onReady, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = onReady;
    script.onerror = () => setError('Could not load Google Sign-In script (check network connection).');
    document.head.appendChild(script);
  }

  // Render GIS button when an OAuth Client ID is available
  useEffect(() => {
    if (!loginModalOpen || !activeClientId || !googleBtnRef.current) return;

    ensureGsiScriptLoaded(() => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: activeClientId,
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
          setSavedAccounts(saveAccountToList(nextProfile));
          void saveUserProfile(nextProfile).then(() => setLoginModalOpen(false));
        },
      });
      googleBtnRef.current.innerHTML = '';
      const responsiveWidth = Math.min(340, Math.max(240, window.innerWidth - 96));
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: responsiveWidth,
        text: 'continue_with',
      });
    });
  }, [loginModalOpen, activeClientId, step, mobile, saveUserProfile, setLoginModalOpen]);

  function openPcGoogleAccountPicker() {
    setError(null);
    if (!activeClientId) {
      setShowOauthConfig(true);
      setStep('google');
      return;
    }

    ensureGsiScriptLoaded(() => {
      const oauth2 = window.google?.accounts?.oauth2;
      if (!oauth2) {
        setError('Google OAuth picker could not initialize. Enter your Google ID below.');
        setStep('google');
        return;
      }

      const tokenClient = oauth2.initTokenClient({
        client_id: activeClientId,
        scope: 'openid email profile',
        callback: (res) => {
          if (!res.access_token) {
            setError(res.error || 'Google sign-in was cancelled.');
            return;
          }
          void fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${res.access_token}` },
          })
            .then((r) => r.json())
            .then((info: { given_name?: string; family_name?: string; name?: string; email?: string }) => {
              if (!info.email) {
                setError('Google account email was not returned.');
                return;
              }
              const first = info.given_name || info.name?.split(' ')[0] || 'User';
              const last = info.family_name || info.name?.split(' ').slice(1).join(' ') || '';
              const nextProfile: UserProfile = {
                first_name: first,
                last_name: last,
                email: info.email,
                mobile: mobile.trim() || undefined,
                auth_provider: 'google',
              };
              setSavedAccounts(saveAccountToList(nextProfile));
              return saveUserProfile(nextProfile).then(() => setLoginModalOpen(false));
            })
            .catch(() => setError('Failed to retrieve Google account profile.'));
        },
      });
      tokenClient.requestAccessToken({ prompt: 'select_account' });
    });
  }

  function handleSaveClientId() {
    const cleaned = customClientId.trim();
    if (!cleaned) {
      try {
        localStorage.removeItem(GOOGLE_CLIENT_ID_STORAGE_KEY);
      } catch {
        // ignore
      }
      setShowOauthConfig(false);
      setError(null);
      return;
    }
    if (!isValidGoogleClientId(cleaned)) {
      setError(
        'Invalid Google OAuth Web Client ID. It must come from Google Cloud Console (e.g. 123456789012-abc...apps.googleusercontent.com) with http://localhost:5173 authorized.'
      );
      return;
    }
    try {
      localStorage.setItem(GOOGLE_CLIENT_ID_STORAGE_KEY, cleaned);
      setShowOauthConfig(false);
      setError(null);
    } catch {
      // ignore
    }
  }

  function handleClearClientId() {
    setCustomClientId('');
    try {
      localStorage.removeItem(GOOGLE_CLIENT_ID_STORAGE_KEY);
    } catch {
      // ignore
    }
    setShowOauthConfig(false);
    setError(null);
  }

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
      className="m-auto max-h-[90dvh] w-[min(94vw,470px)] overflow-y-auto overscroll-contain rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0 text-[var(--text-primary)] shadow-2xl"
    >
      <div className="space-y-4 p-4 sm:p-6">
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
                Back to sign-in options
              </button>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Account &amp; Alerts Sign-In
              </p>
            )}
            <h2 id="login-modal-title" className="mt-1 text-xl font-bold text-[var(--text-primary)]">
              {step === 'google'
                ? 'Choose a Google Account'
                : userProfile
                  ? `Signed in as ${userProfile.first_name}`
                  : 'Sign in to Clear Air Window'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {step === 'google'
                ? 'Open your browser’s Google account chooser, pick a saved account, or remove old accounts.'
                : 'Sign in to save preferences and receive personalized in-app activity alerts.'}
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

        {/* Saved Accounts Switcher with Remove Account option (visible whenever accounts exist) */}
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
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                          acc.auth_provider === 'google' ? 'bg-[#4285F4]' : 'bg-[var(--accent)]'
                        }`}
                      >
                        {acc.first_name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {acc.first_name} {acc.last_name}{' '}
                          <span className="font-normal text-[var(--text-muted)]">
                            · {acc.auth_provider === 'google' ? 'Google' : 'Account'}
                          </span>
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
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--high-border)] bg-[var(--high-bg)] px-2 text-[11px] font-medium text-[var(--high-text)] hover:opacity-85"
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

        {step === 'google' ? (
          <div className="space-y-3.5">
            {/* Direct Google / Gmail sign-in form (works immediately without OAuth Error 401) */}
            <form
              onSubmit={handleGoogleSubmit}
              className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-4"
            >
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Quick Sign In with Google / Gmail ID
              </p>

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
                    className="h-11 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:h-9 sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={googleNameId}
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Display Name (optional)
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)] sm:top-2.5"
                      aria-hidden="true"
                    />
                    <input
                      id={googleNameId}
                      type="text"
                      autoComplete="name"
                      value={googleDisplayName}
                      onChange={(e) => setGoogleDisplayName(e.target.value)}
                      placeholder="Hitesh Kumar"
                      className="h-11 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:h-9 sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={googleMobileId}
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
                      id={googleMobileId}
                      type="tel"
                      autoComplete="tel"
                      value={googleMobile}
                      onChange={(e) => setGoogleMobile(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="h-11 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:h-9 sm:text-sm"
                    />
                  </div>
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
            </form>

            {/* Live Google OAuth PC Browser Account Picker (strictly validated Client ID) */}
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3.5">
              {activeClientId ? (
                <>
                  <button
                    type="button"
                    onClick={openPcGoogleAccountPicker}
                    className="flex h-10 w-full items-center justify-center gap-2.5 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] shadow-sm hover:bg-[var(--bg-surface-soft)]"
                  >
                    <GoogleLogoIcon />
                    Pick Signed-In Google Account (Chrome OAuth)
                  </button>
                  <div className="flex justify-center pt-1">
                    <div ref={googleBtnRef} />
                  </div>
                </>
              ) : (
                <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Optional: Chrome PC Google OAuth Popup
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowOauthConfig((v) => !v)}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      {showOauthConfig ? 'Hide OAuth setup' : 'Developer OAuth Setup'}
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                    Google Chrome’s native popup requires a real Google Cloud OAuth Web Client ID for{' '}
                    <code>http://localhost:5173</code> (otherwise Google blocks it with{' '}
                    <code>Error 401: invalid_client</code>).
                  </p>
                </div>
              )}

              {(showOauthConfig || (activeClientId && showOauthConfig)) && (
                <div className="mt-2 space-y-2 border-t border-[var(--border-subtle)] pt-2.5">
                  <label
                    htmlFor={oauthClientIdInputId}
                    className="block text-[11px] font-medium text-[var(--text-secondary)]"
                  >
                    Google Cloud OAuth Web Client ID (must end with .apps.googleusercontent.com)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id={oauthClientIdInputId}
                      type="text"
                      value={customClientId}
                      onChange={(e) => setCustomClientId(e.target.value)}
                      placeholder="10829...-ab12...apps.googleusercontent.com"
                      className="h-8 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      onClick={handleSaveClientId}
                      className="h-8 rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-ink)]"
                    >
                      Save ID
                    </button>
                    {activeClientId && (
                      <button
                        type="button"
                        onClick={handleClearClientId}
                        className="h-8 rounded-lg border border-[var(--high-border)] bg-[var(--high-bg)] px-2.5 text-xs font-semibold text-[var(--high-text)]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              )}

              {activeClientId && !showOauthConfig && (
                <div className="flex items-center justify-center gap-3 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setShowOauthConfig(true)}
                    className="text-[var(--text-muted)] hover:underline"
                  >
                    Manage OAuth Client ID
                  </button>
                  <button
                    type="button"
                    onClick={handleClearClientId}
                    className="text-[var(--high-text)] hover:underline"
                  >
                    Disable OAuth Client ID
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Prominent Google Sign-In Button (auto-launches PC picker if OAuth Client ID is set, else opens Google ID step) */}
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3.5">
              <button
                type="button"
                onClick={() => {
                  if (activeClientId) {
                    openPcGoogleAccountPicker();
                  } else {
                    setError(null);
                    setStep('google');
                  }
                }}
                className="flex h-10 w-full items-center justify-center gap-2.5 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] shadow-sm transition hover:bg-[var(--bg-surface-soft)]"
              >
                <GoogleLogoIcon />
                {activeClientId ? 'Choose Google Account from This PC' : 'Continue with Google ID'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('google');
                }}
                className="block w-full text-center text-[11px] font-medium text-[var(--accent)] hover:underline"
              >
                {activeClientId
                  ? 'Manage saved Google IDs or connect manually'
                  : 'Connect Google OAuth Client ID for PC account popup or add @gmail.com'}
              </button>
            </div>

            <div className="relative flex items-center justify-center">
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Or create / update profile
              </span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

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
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--high-border)] bg-[var(--high-bg)] px-3 text-xs font-semibold text-[var(--high-text)] hover:opacity-90"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign Out
                  </button>
                ) : (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Required before setting alerts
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
          </>
        )}
      </div>
    </dialog>
  );
}
