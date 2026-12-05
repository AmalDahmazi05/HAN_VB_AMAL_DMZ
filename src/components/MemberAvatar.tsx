import { useQuery } from '@tanstack/react-query';
import { UserRound } from 'lucide-react';
import { supabase, signedUrl } from '@/lib/supabase';
import { cn } from '@/lib/utils';

/** Photo du joueur via URL signée courte (bucket privé). */
export function useMemberPhotoUrl(memberId: string | undefined) {
  return useQuery({
    queryKey: ['photo', memberId],
    enabled: !!memberId,
    staleTime: 90_000, // < durée de l'URL signée
    queryFn: async () => {
      const { data } = await supabase.from('member_documents').select('storage_path').eq('member_id', memberId!).eq('doc_type', 'photo').is('replaced_at', null).maybeSingle();
      if (!data) return null;
      return signedUrl((data as { storage_path: string }).storage_path);
    },
  });
}

export function MemberAvatar({ memberId, className, alt = '' }: { memberId?: string; className?: string; alt?: string }) {
  const { data } = useMemberPhotoUrl(memberId);
  return (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-secondary-foreground', className)}>
      {data ? <img src={data} alt={alt} className="h-full w-full object-cover" crossOrigin="anonymous" /> : <UserRound className="h-1/2 w-1/2" aria-hidden />}
    </span>
  );
}
