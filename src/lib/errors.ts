/** Traduit les erreurs techniques (Supabase / réseau) en messages bilingues. Jamais de détail technique ni de donnée personnelle affichée. */
import type { TKey } from '@/i18n';

export function errorKey(err: unknown): TKey {
  const e = err as { message?: string; code?: string; status?: number; name?: string } | null;
  const msg = (e?.message || '').toLowerCase();
  const code = e?.code || '';
  if (msg.includes('invalid login credentials')) return 'auth.errors.invalid';
  if (msg.includes('email not confirmed')) return 'auth.errors.notConfirmed';
  if (msg.includes('already registered') || msg.includes('already been registered') || code === 'user_already_exists') return 'auth.errors.exists';
  if (msg.includes('password') && (msg.includes('weak') || msg.includes('should be'))) return 'auth.errors.weak';
  if (msg.includes('rate limit') || e?.status === 429) return 'auth.errors.rateLimit';
  if (msg.includes('expired') || msg.includes('invalid') && msg.includes('token')) return 'auth.errors.linkExpired';
  if (msg.includes('consent required')) return 'validation.consent';
  if (msg.includes('incomplete')) return 'validation.fixErrors';
  if (code === '42501' || msg.includes('row-level security') || msg.includes('permission denied') || msg.includes('forbidden')) return 'common.errorForbidden';
  if (msg.includes('failed to fetch') || msg.includes('network') || e?.name === 'TypeError') return 'common.errorNetwork';
  return 'common.errorGeneric';
}
