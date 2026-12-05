/**
 * Session, profil et rôles de l'utilisateur connecté.
 * Les rôles servent UNIQUEMENT à adapter l'interface : la sécurité réelle est
 * appliquée par les règles RLS côté serveur.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { AppRole, Profile } from '@/types/db';

interface AuthCtx {
  session: Session | null;
  user: User | null;
  loading: boolean;
  profile: Profile | null;
  roles: AppRole[];
  coachCategories: string[];
  isAdmin: boolean;
  isCoach: boolean;
  isStaff: boolean;
  signOut: () => Promise<void>;
  recovery: boolean;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [recovery, setRecovery] = useState(false);
  const qc = useQueryClient();

  useEffect(() => {
    if (!supabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') qc.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  const uid = session?.user.id;
  const { data: me } = useQuery({
    queryKey: ['me', uid],
    enabled: !!uid,
    queryFn: async () => {
      const [p, r, c] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid!).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', uid!),
        supabase.from('coach_categories').select('category').eq('coach_id', uid!),
      ]);
      return {
        profile: (p.data as Profile | null) ?? null,
        roles: ((r.data as { role: AppRole }[] | null) ?? []).map((x) => x.role),
        coachCategories: ((c.data as { category: string }[] | null) ?? []).map((x) => x.category),
      };
    },
  });

  const value = useMemo<AuthCtx>(() => {
    const roles = me?.roles ?? [];
    const isAdmin = roles.includes('admin');
    const isCoach = roles.includes('coach');
    return {
      session,
      user: session?.user ?? null,
      loading: loading || (!!uid && !me),
      profile: me?.profile ?? null,
      roles,
      coachCategories: me?.coachCategories ?? [],
      isAdmin,
      isCoach,
      isStaff: isAdmin || isCoach,
      recovery,
      signOut: async () => {
        await supabase.auth.signOut();
      },
    };
  }, [session, loading, me, uid, recovery]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth hors AuthProvider');
  return c;
}
