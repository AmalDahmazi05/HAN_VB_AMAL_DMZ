import { useQuery } from '@tanstack/react-query';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import { useAuth } from './useAuth';
import type { Announcement } from '@/types/db';

/** Annonces visibles par l'utilisateur (filtrées par RLS) + ids lus. */
export function useMemberAnnouncements() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['announcements', 'member', user?.id],
    // Visiteur sans compte : annonces publiques seulement (RLS), sans suivi de lecture
    enabled: supabaseConfigured,
    queryFn: async () => {
      if (!user) {
        const { data, error } = await supabase.from('announcements').select('*').is('deleted_at', null).lte('published_at', new Date().toISOString()).order('pinned', { ascending: false }).order('published_at', { ascending: false }).limit(200);
        if (error) throw error;
        const items = (data ?? []) as Announcement[];
        return { items, read: new Set(items.map((x) => x.id)) };
      }
      const [a, r] = await Promise.all([
        supabase.from('announcements').select('*').is('deleted_at', null).lte('published_at', new Date().toISOString()).order('pinned', { ascending: false }).order('published_at', { ascending: false }).limit(200),
        supabase.from('announcement_reads').select('announcement_id').eq('user_id', user!.id),
      ]);
      if (a.error) throw a.error;
      return { items: (a.data ?? []) as Announcement[], read: new Set(((r.data ?? []) as { announcement_id: string }[]).map((x) => x.announcement_id)) };
    },
  });
}

/** Pastille de non-lus (en-tête). */
export function useUnreadCount(): number {
  const { data } = useMemberAnnouncements();
  if (!data) return 0;
  return data.items.filter((a) => !data.read.has(a.id)).length;
}

/** Annonces publiques pour l'accueil. */
export function usePublicAnnouncements(limit = 3) {
  return useQuery({
    queryKey: ['announcements', 'public', limit],
    enabled: supabaseConfigured,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .eq('visibility', 'public')
        .is('deleted_at', null)
        .lte('published_at', new Date().toISOString())
        .order('pinned', { ascending: false })
        .order('published_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as Announcement[];
    },
  });
}
