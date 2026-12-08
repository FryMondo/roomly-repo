/**
 * Validates a `returnTo` query parameter so it only navigates to safe internal paths
 * and never loops back to auth screens.
 */
export function sanitizeReturnTo(raw: string | null): string {
  if (!raw) return '/hotels';
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/hotels';
  if (raw.startsWith('/login') || raw.startsWith('/register')) return '/hotels';
  return raw;
}
