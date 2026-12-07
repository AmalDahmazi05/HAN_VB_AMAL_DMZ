import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCheck, Globe2, Pencil, Pin, Plus, Trash2, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useAuth } from '@/hooks/useAuth';
import { useMemberAnnouncements } from '@/hooks/useAnnouncements';
import { supabase, publicUrl, BUCKETS } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { categoryLabel } from '@/lib/age';
import { cn } from '@/lib/utils';
import type { Announcement } from '@/types/db';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm';
import { AnnouncementEditor } from './AnnouncementEditor';

/** Fil des annonces : non-lues, épinglées, gestion par le staff. */
export function AnnouncementFeed({ manage }: { manage?: boolean }) {
  const { t, pick, fmtDate, locale } = useI18n();
  const { user, isAdmin, isStaff } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useMemberAnnouncements();
  const [editing, setEditing] = useState<Announcement | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Announcement | null>(null);
  const canEdit = (a: Announcement) => isAdmin || (isStaff && a.author_id === user?.id);
  const items = data?.items ?? [];
  const unread = items.filter((a) => !data?.read.has(a.id));

  const markRead = async (ids: string[]) => {
    if (!ids.length || !user) return;
    await supabase.from('announcement_reads').upsert(ids.map((id) => ({ announcement_id: id, user_id: user.id })), { ignoreDuplicates: true });
    qc.invalidateQueries({ queryKey: ['announcements', 'member'] });
  };

  const softDelete = async () => {
    if (!toDelete) return;
    const { error } = await supabase.from('announcements').update({ deleted_at: new Date().toISOString() }).eq('id', toDelete.id);
    if (error) {
      toast.error(t(errorKey(error)));
      return;
    }
    qc.invalidateQueries({ queryKey: ['announcements'] });
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">{unread.length > 0 ? t('news.unreadCount', { count: unread.length }) : ' '}</p>
        <div className="flex gap-2">
          {unread.length > 0 && <Button variant="outline" size="sm" onClick={() => markRead(unread.map((a) => a.id))}><CheckCheck /> {t('news.markAllRead')}</Button>}
          {(manage || isStaff) && <Button size="sm" onClick={() => setEditing('new')}><Plus /> {t('news.new')}</Button>}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-5xl" />)}</div>
      ) : !items.length ? (
        <p className="rounded-5xl border bg-card p-10 text-center text-muted-foreground">{t('news.empty')}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {items.map((a) => {
            const isUnread = !data?.read.has(a.id);
            const title = pick({ fr: a.title_fr, ar: a.title_ar });
            const body = pick({ fr: a.body_fr, ar: a.body_ar });
            return (
              <li key={a.id} className={cn(a.pinned && 'md:col-span-2')}>
                <article
                  onMouseEnter={() => isUnread && markRead([a.id])}
                  onFocus={() => isUnread && markRead([a.id])}
                  tabIndex={0}
                  className={cn('relative h-full overflow-hidden rounded-5xl border bg-card shadow-sm transition hover:shadow-glow', a.important && 'ring-2 ring-red-500/40', isUnread && 'border-accent')}
                >
                  {a.image_path && (
                    // Affiche / photo entière (pas de recadrage) ; clic = taille réelle dans un nouvel onglet
                    <a href={publicUrl(BUCKETS.announcements, a.image_path)} target="_blank" rel="noopener noreferrer" className="block bg-muted" aria-label={`${title} (${t('common.newTab')})`}>
                      <img src={publicUrl(BUCKETS.announcements, a.image_path)} alt="" loading="lazy" className="mx-auto max-h-[36rem] w-full object-contain" />
                    </a>
                  )}
                  <div className="p-6">
                    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {isUnread && <span className="inline-flex items-center gap-1 rounded-full bg-hn-vivid px-2 py-0.5 font-bold text-hn-ink"><span className="h-1.5 w-1.5 rounded-full bg-hn-ink" />{t('news.unread')}</span>}
                      <time dateTime={a.published_at}>{fmtDate(a.published_at)}</time>
                      {a.important && <Badge variant="important">{t('news.important')}</Badge>}
                      {a.pinned && <Badge variant="secondary"><Pin className="h-3 w-3" /> {t('home.news.pinned')}</Badge>}
                      <Badge variant="outline">
                        {a.visibility === 'public' ? <Globe2 className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                        {a.category ? categoryLabel(a.category, locale) : t('news.wholeClub')}
                      </Badge>
                    </div>
                    <h2 className="text-xl font-bold">{title}</h2>
                    <p className="mt-2 whitespace-pre-line text-muted-foreground">{body}</p>
                    {canEdit(a) && (manage || isStaff) && (
                      <div className="mt-4 flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => setEditing(a)}><Pencil /> {t('common.edit')}</Button>
                        {isAdmin && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setToDelete(a)}><Trash2 /> {t('common.delete')}</Button>}
                      </div>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <AnnouncementEditor item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title={t('news.deleteConfirm')} destructive confirmLabel={t('common.delete')} onConfirm={softDelete} />
    </div>
  );
}
