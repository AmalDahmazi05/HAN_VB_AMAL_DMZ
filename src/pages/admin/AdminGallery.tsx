import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import imageCompression from 'browser-image-compression';
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useAuth } from '@/hooks/useAuth';
import { supabase, publicUrl, BUCKETS } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import type { GalleryPhoto } from '@/types/db';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm';

/** Galerie de l'accueil : ajout (compression WebP), légendes FR/AR, ordre, retrait (archivage). */
export default function AdminGallery() {
  const { t } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [toRemove, setToRemove] = useState<GalleryPhoto | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ['gallery-admin'],
    queryFn: async () => {
      const { data, error } = await supabase.from('gallery_photos').select('*').is('deleted_at', null).order('sort_order').order('created_at', { ascending: false });
      if (error) throw error;
      return data as GalleryPhoto[];
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['gallery-admin'] });
    qc.invalidateQueries({ queryKey: ['gallery'] });
  };

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      let order = (data?.at(-1)?.sort_order ?? 0) + 1;
      for (const f of Array.from(files)) {
        if (!f.type.startsWith('image/')) continue;
        const img = await imageCompression(f, { maxWidthOrHeight: 2000, maxSizeMB: 0.8, fileType: 'image/webp', useWebWorker: true });
        const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.webp`;
        const up = await supabase.storage.from(BUCKETS.gallery).upload(path, img, { contentType: 'image/webp', cacheControl: '31536000' });
        if (up.error) throw up.error;
        const { error } = await supabase.from('gallery_photos').insert({ storage_path: path, sort_order: order++, created_by: user?.id });
        if (error) throw error;
      }
      toast.success(t('admin.gallery.uploaded'));
      refresh();
    } catch (e) {
      toast.error(t(errorKey(e)));
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  }

  async function update(p: GalleryPhoto, patch: Partial<GalleryPhoto>) {
    const { error } = await supabase.from('gallery_photos').update(patch).eq('id', p.id);
    if (error) toast.error(t(errorKey(error)));
    else refresh();
  }

  async function move(i: number, dir: -1 | 1) {
    const list = data ?? [];
    const a = list[i];
    const b = list[i + dir];
    if (!a || !b) return;
    // échange des positions (valeurs distinctes garanties)
    await Promise.all([update(a, { sort_order: i + dir }), update(b, { sort_order: i })]);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-4xl border bg-card p-4">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => upload(e.target.files)} id="gallery-input" />
        <Button loading={uploading} onClick={() => input.current?.click()}><ImagePlus /> {t('admin.gallery.add')}</Button>
        {!isLoading && !data?.length && <p className="text-sm text-muted-foreground">{t('admin.gallery.empty')}</p>}
      </div>
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-72 rounded-4xl" />)}</div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(data ?? []).map((p, i) => (
            <li key={p.id} className="overflow-hidden rounded-4xl border bg-card">
              <img src={publicUrl(BUCKETS.gallery, p.storage_path)} alt={p.caption_fr ?? ''} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              <div className="space-y-2 p-4">
                <Input defaultValue={p.caption_fr ?? ''} maxLength={200} placeholder={t('admin.gallery.captionFr')} aria-label={t('admin.gallery.captionFr')} onBlur={(e) => e.target.value !== (p.caption_fr ?? '') && update(p, { caption_fr: e.target.value || null })} />
                <Input dir="rtl" lang="ar" defaultValue={p.caption_ar ?? ''} maxLength={200} placeholder={t('admin.gallery.captionAr')} aria-label={t('admin.gallery.captionAr')} onBlur={(e) => e.target.value !== (p.caption_ar ?? '') && update(p, { caption_ar: e.target.value || null })} />
                <div className="flex gap-2">
                  <Button size="icon-sm" variant="outline" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('admin.gallery.moveUp')}><ArrowUp /></Button>
                  <Button size="icon-sm" variant="outline" disabled={i === (data?.length ?? 0) - 1} onClick={() => move(i, 1)} aria-label={t('admin.gallery.moveDown')}><ArrowDown /></Button>
                  <Button size="sm" variant="ghost" className="ms-auto text-destructive" onClick={() => setToRemove(p)}><Trash2 /> {t('common.delete')}</Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!toRemove}
        onOpenChange={(o) => !o && setToRemove(null)}
        title={t('admin.gallery.deleteConfirm')}
        destructive
        onConfirm={async () => {
          if (toRemove) await update(toRemove, { deleted_at: new Date().toISOString() } as Partial<GalleryPhoto>);
        }}
      />
    </div>
  );
}
