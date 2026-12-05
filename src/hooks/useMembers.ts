import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import type { Member } from '@/types/db';

/** Dossiers rattachés au compte connecté (lui-même + enfants). */
export function useMyMembers() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['my-members', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('members').select('*').eq('account_id', user!.id).is('deleted_at', null).order('created_at');
      if (error) throw error;
      return (data ?? []) as Member[];
    },
  });
}
