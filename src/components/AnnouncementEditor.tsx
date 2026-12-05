import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ImagePlus, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { categories } from '@/config/club';
import { useAuth } from '@/hooks/useAuth';
import { supabase, invokeQuietly, publicUrl, BUCKETS } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { prepareFile } from '@/lib/documents';
import { categoryLabel } from '@/lib/age';
import type { Announcement } from '@/types/db';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

/** Création / modification d'une annonce bilingue (admin ou entraîneur). */
export function AnnouncementEditor({ item, onClose }: { item: Announcement | null; onClose: () => void }) {
  const { t, locale } = useI18n();
  const { user, isAdmin, coachCategories } = useAuth();
  const qc = useQueryClient();
  const cats = isAdmin ? categories.map((c) => c.code as string) : coachCategories;
  const [f, setF] = useState({
    title_fr: item?.title_fr ?? '', title_ar: item?.title_ar ?? '', body_fr: item?.body_fr ?? '', body_ar: item?.body_ar ?? '',
    category: item?.category ?? '', visibility: item?.visibility ?? ('members' as 'public' | 'members'),
    important: item?.important ?? false, pinned: item?.pinned ?? false, notify_email: false, image_path: item?.image_path ?? null as string | null,
  });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const invalid = !(f.title_fr.trim() || f.title_ar.trim()) || !(f.body_fr.trim() || f.body_ar.trim());

  const upload = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error(t('validation.fileType'));
    setUploading(true);
    try {
      const prepared = await prepareFile(file);
      const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from(BUCKETS.announcements).upload(path, prepared, { contentType: prepared.type, upsert: false });
      if (error) throw error;
      set('image_path', path);
    } catch (e) {
      toast.error(t(errorKey(e)));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    const row = {
      title_fr: f.title_fr.trim() || null, title_ar: f.title_ar.trim() || null, body_fr: f.body_fr.trim() || null, body_ar: f.body_ar.trim() || null,
      // Une annonce publique concerne tout le club ; une annonce ciblée reste réservée aux membres
      category: f.visibility === 'public' ? null : f.category || null,
      visibility: f.category ? 'members' : f.visibility,
      important: f.important, pinned: f.pinned, image_path: f.image_path, notify_email: f.notify_email,
    };
    const res = item
      ? await supabase.from('announcements').update(row).eq('id', item.id).select('id').single()
      : await supabase.from('announcements').insert({ ...row, author_id: user!.id }).select('id').single();
    setBusy(false);
    if (res.error) return toast.error(t(errorKey(res.error)));
    if (f.notify_email) invokeQuietly('notify', { type: 'announcement', announcement_id: (res.data as { id: string }).id });
    toast.success(t('news.published'));
    qc.invalidateQueries({ queryKey: ['announcements'] });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent wide>
        <DialogHeader><DialogTitle>{item ? t('news.edit') : t('news.new')}</DialogTitle></DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t('news.titleFr')} htmlFor="a-tfr"><Input lang="fr" dir="ltr" value={f.title_fr} onChange={(e) => set('title_fr', e.target.value)} /></Field>
          <Field label={t('news.titleAr')} htmlFor="a-tar"><Input lang="ar" dir="rtl" value={f.title_ar} onChange={(e) => set('title_ar', e.target.value)} /></Field>
          <Field label={t('news.bodyFr')} htmlFor="a-bfr"><Textarea lang="fr" dir="ltr" rows={6} value={f.body_fr} onChange={(e) => set('body_fr', e.target.value)} /></Field>
          <Field label={t('news.bodyAr')} htmlFor="a-bar"><Textarea lang="ar" dir="rtl" rows={6} value={f.body_ar} onChange={(e) => set('body_ar', e.target.value)} /></Field>
          <Field label={t('news.target')} htmlFor="a-cat">
            <NativeSelect value={f.category} onChange={(e) => set('category', e.target.value)}>
              <option value="">{t('news.wholeClub')}</option>
              {cats.map((c) => <option key={c} value={c}>{categoryLabel(c, locale)}</option>)}
            </NativeSelect>
          </Field>
          <Field label={t('news.visibility')} htmlFor="a-vis">
            <NativeSelect value={f.category ? 'members' : f.visibility} disabled={!!f.category} onChange={(e) => set('visibility', e.target.value as 'public' | 'members')}>
              <option value="members">{t('news.membersOnly')}</option>
              <option value="public">{t('news.public')}</option>
            </NativeSelect>
          </Field>
          <div className="space-y-2 md:col-span-2">
            <span className="text-sm font-semibold">{t('news.image')}</span>
            {f.image_path ? (
              <div className="relative w-fit">
                <img src={publicUrl(BUCKETS.announcements, f.image_path)} alt="" className="h-32 rounded-2xl object-cover" />
                <button type="button" onClick={() => set('image_path', null)} aria-label={t('register.remove')} className="absolute -end-2 -top-2 grid h-8 w-8 place-items-center rounded-full bg-destructive text-white"><X className="h-4 w-4" /></button>
              </div>
            ) : (
              <label className="flex w-fit cursor-pointer items-center gap-2 rounded-full border-2 border-dashed px-4 py-2 text-sm font-semibold">
                <ImagePlus className="h-4 w-4" /> {uploading ? t('register.uploading') : t('common.upload')}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
              </label>
            )}
          </div>
          <div className="grid gap-3 rounded-3xl bg-secondary/60 p-4 md:col-span-2 md:grid-cols-3">
            {([['important', t('news.important')], ['pinned', t('news.pinned')], ['notify_email', t('news.notifyEmail')]] as const).map(([k, label]) => (
              <div key={k} className="flex items-center gap-3">
                <Switch id={`a-${k}`} checked={f[k]} onCheckedChange={(c) => set(k, c)} />
                <Label htmlFor={`a-${k}`} className="font-medium">{label}</Label>
              </div>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button onClick={submit} loading={busy} disabled={invalid || uploading}>{t('news.publish')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
