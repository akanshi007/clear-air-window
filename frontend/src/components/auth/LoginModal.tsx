import { useEffect, useId, useRef, useState } from 'react';
import { LogOut, Mail, Phone, Sparkles, User, X } from 'lucide-react';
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

  const firstId = useId();
  const lastId = useId();
  const mobileId = useId();
  const emailId = useId();

  const [firstName, setFirstName] = useState(userProfile?.first_name ?? '');
  const [lastName, setLastName] = useState(userProfile?.last_name ?? '');
  const [mobile, setMobile] = useState(userProfile?.mobile ?? '');
  const [email, setEmail] = useState(userProfile?.email ?? '');
  const [provider, setProvider] = useState<'form' | 'google'>(
    userProfile?.auth_provider ?? 'form'
  );
  const [googleQuickMode, setGoogleQuickMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFirstName(userProfile?.first_name ?? '');
    setLastName(userProfile?.last_name ?? '');
    setMobile(userProfile?.mobile ?? '');
    setEmail(userProfile?.email ?? '');
    setProvider(userProfile?.auth_provider ?? 'form');
  }, [userProfile, loginModalOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (loginModalOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
      setGoogleQuickMode(false);
      setError(null);
    }
  }, [loginModalOpen]);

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
          setFirstName(decoded.first_name);
          setLastName(decoded.last_name ?? '');
          setEmail(decoded.email);
          setProvider('google');
          void saveUserProfile({
            first_name: decoded.first_name,
            last_name: decoded.last_name ?? '',
            email: decoded.email,
            mobile: mobile.trim() || undefined,
            auth_provider: 'google',
          }).then(() => setLoginModalOpen(false));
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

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

    setSaving(true);
    try {
      await saveUserProfile({
        first_name: cleanFirst,
        last_name: lastName.trim(),
        mobile: mobile.trim() || undefined,
        email: cleanEmail,
        auth_provider: googleQuickMode || provider === 'google' ? 'google' : 'form',
      });
      setLoginModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile right now.');
    } finally {
      setSaving(false);
    }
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
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Personal Alerts &amp; Profile
            </p>
            <h2 id="login-modal-title" className="mt-1 text-xl font-bold text-[var(--text-primary)]">
              {userProfile ? `Welcome back, ${userProfile.first_name}!` : 'Sign in to Clear Air Window'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Save your name, mobile number, and email for instant SMS &amp; email right-time alerts.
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

        {/* Google ID Option */}
        <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3.5">
          {GOOGLE_CLIENT_ID ? (
            <div className="flex flex-col items-center gap-1.5">
              <div ref={googleBtnRef} />
              <p className="text-[11px] text-[var(--text-muted)]">
                Add your mobile number below if you also want SMS alerts.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setGoogleQuickMode(true);
                  setProvider('google');
                }}
                className="flex h-10 w-full items-center justify-center gap-2.5 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] shadow-sm transition hover:bg-[var(--bg-surface-soft)]"
              >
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
                {googleQuickMode ? 'Google ID Ready — Complete Details Below' : 'Continue with Google ID'}
              </button>
              <p className="text-center text-[11px] text-[var(--text-muted)]">
                {googleQuickMode
                  ? 'Enter your Google ID email & name below (saved locally; add VITE_GOOGLE_CLIENT_ID for live Google OAuth).'
                  : 'Use your Google ID email or fill in your profile details below.'}
              </p>
            </div>
          )}
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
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
              {googleQuickMode ? 'Google ID Email *' : 'Email Address *'}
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
                placeholder={googleQuickMode ? 'yourname@gmail.com' : 'you@example.com'}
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
      </div>
    </dialog>
  );
}
