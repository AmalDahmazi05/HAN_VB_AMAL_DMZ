// Clients Supabase côté serveur.
//  - admin : clé service_role (contourne RLS) — uniquement après vérification de l'appelant.
//  - asUser : client avec le JWT de l'appelant (RLS appliquées) pour vérifier ses droits.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

const url = Deno.env.get('SUPABASE_URL')!;
const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

export const admin: SupabaseClient = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });

export function asUser(req: Request): SupabaseClient {
  return createClient(url, anon, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Renvoie l'utilisateur authentifié (ou null) à partir du JWT de la requête. */
export async function callerId(req: Request): Promise<string | null> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}

export async function hasRole(userId: string, roles: string[]): Promise<boolean> {
  const { data } = await admin.from('user_roles').select('role').eq('user_id', userId).in('role', roles);
  return (data?.length ?? 0) > 0;
}
