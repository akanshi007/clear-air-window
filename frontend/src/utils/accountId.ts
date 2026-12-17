import type { UserProfile } from '../types/api';

/**
 * Produces a stable, URL- and backend-validation-safe user_id ([a-z0-9_], max 64 chars)
 * for a signed-in user profile, or null when signed out.
 */
export function deriveAccountUserId(profile: UserProfile | null): string | null {
  if (!profile?.email) return null;
  const email = profile.email.trim().toLowerCase();
  if (!email) return null;
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    hash = (hash * 31 + email.charCodeAt(i)) >>> 0;
  }
  const slug =
    email
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'user';
  return `acct_${slug}_${hash.toString(36)}`.slice(0, 64);
}
