/**
 * Client Supabase unique. Les clés proviennent des variables d'environnement
 * (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) — jamais en dur dans le code.
 * La clé « anon » est publique par conception : la sécurité repose sur les RLS.
 */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Faux si les variables ne sont pas renseignées : le site public reste affiché. */
export const supabaseConfigured = Boolean(url && anonKey);

export const supabase = createClient(url || 'http://localhost:54321', anonKey || 'missing-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
});

export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');

export const BUCKETS = {
  documents: 'member-documents',
  gallery: 'gallery',
  announcements: 'announcements',
  exports: 'exports',
} as const;

/** Durée de validité des URL signées (secondes) : courte, par sécurité. */
export const SIGNED_URL_TTL = 120;

export function publicUrl(bucket: string, path: string) {
  // Fichier servi par le site lui-même (ex. photos fournies par le club)
  if (path.startsWith('/')) return path;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/** URL signée de courte durée pour un fichier privé. */
export async function signedUrl(path: string, opts?: { download?: string | boolean; ttl?: number }) {
  const { data, error } = await supabase.storage
    .from(BUCKETS.documents)
    .createSignedUrl(path, opts?.ttl ?? SIGNED_URL_TTL, opts?.download ? { download: opts.download } : undefined);
  if (error) throw error;
  return data.signedUrl;
}

/** Appelle une Edge Function ; ne bloque jamais l'interface si l'envoi d'e-mail échoue. */
export async function invokeQuietly(name: string, body: Record<string, unknown>) {
  try {
    const { error } = await supabase.functions.invoke(name, { body });
    if (error) console.warn(`[${name}] échec de l'appel`);
  } catch {
    console.warn(`[${name}] injoignable`);
  }
}
