import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AlertTriangle, ArrowLeft, Lock, Pencil, Send } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { positions } from '@/config/club';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { ageAt, categoriesForSex, categoryLabel, isMinor } from '@/lib/age';
import { memberInfoSchema, type MemberInfo } from '@/lib/validation';
import { fetchActiveDocuments } from '@/lib/documents';
import { normalizeMoroccanPhone } from '@/lib/utils';
import { requiredDocs, DOC_ORDER, type Member, type MemberDocument } from '@/types/db';
import { PageShell } from '@/components/layout/PageShell';
import { PageLoader } from '@/components/layout/PageLoader';
import { StatusBadge } from '@/components/StatusBadge';
import { MemberCard } from '@/components/MemberCard';
import { MemberAvatar } from '@/components/MemberAvatar';
import { DocumentUploader } from '@/components/DocumentUploader';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

/** Fiche d'un dossier côté membre : statut + motif, documents, infos, carte. */
export default function MemberFile() {
  const { id } = useParams();
  const { t, locale, pick, fmtDate } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);

  const q = useQuery({
    queryKey: ['member', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('members').select('*').eq('id', id!).maybeSingle();
      if (error) throw error;
      return data as Member | null;
    },
  });
  const docsQ = useQuery({ queryKey: ['docs', id], enabled: !!id, queryFn: () => fetchActiveDocuments(id!) });
  const m = q.data;

  const locked = m?.status === 'validated' || m?.status === 'refused';
  const form = useForm<MemberInfo>({ resolver: zodResolver(memberInfoSchema) as never, mode: 'onTouched' });
  useEffect(() => {
    if (m) form.reset({
      last_name: m.last_name ?? '', first_name: m.first_name ?? '', sex: m.sex ?? 'M', birth_date: m.birth_date ?? '', category: m.category ?? '',
      height_cm: m.height_cm ?? ('' as unknown as number), position: m.position ?? '', email: m.email ?? '', phone: m.phone ?? '', address: m.address ?? '',
      city: m.city ?? '', guardian_name: m.guardian_name ?? '', guardian_relation: m.guardian_relation ?? '', guardian_phone: m.guardian_phone ?? '', guardian_cin: m.guardian_cin ?? '',
    });
  }, [m, form]);

  if (q.isLoading) return <PageLoader />;
  if (!m) return <Navigate to="/espace" replace />;
  if (m.status === 'draft') return <Navigate to={`/inscription/${m.id}`} replace />;

  const minor = m.birth_date ? isMinor(m.birth_date) : false;
  const docs = docsQ.data ?? [];
  const docMap = Object.fromEntries(docs.map((d) => [d.doc_type, d])) as Partial<Record<MemberDocument['doc_type'], MemberDocument>>;
  const needed = requiredDocs({ has_cin: m.has_cin, minor, registration_type: m.registration_type });
  const shownDocs = DOC_ORDER.filter((d) => needed.includes(d) || docMap[d]);
  const err = (k?: string) => (k ? t(k as TKey) : undefined);

  const save = form.handleSubmit(async (v) => {
    const patch: Record<string, unknown> = {
      height_cm: Number(v.height_cm), position: v.position || null, email: v.email.trim().toLowerCase(), phone: normalizeMoroccanPhone(v.phone),
      address: v.address.trim(), city: v.city.trim(), guardian_name: v.guardian_name || null, guardian_relation: v.guardian_relation || null,
      guardian_phone: v.guardian_phone ? normalizeMoroccanPhone(v.guardian_phone) : null, guardian_cin: v.guardian_cin?.toUpperCase() || null,
    };
    if (!locked) Object.assign(patch, { last_name: v.last_name.trim(), first_name: v.first_name.trim(), sex: v.sex, birth_date: v.birth_date, category: v.category });
    const { error } = await supabase.from('members').update(patch).eq('id', m.id);
    if (error) return toast.error(t(errorKey(error)));
    toast.success(t('common.saved'));
    setEditing(false);
    qc.invalidateQueries({ queryKey: ['member', m.id] });
    qc.invalidateQueries({ queryKey: ['my-members'] });
  });

  const resubmit = async () => {
    const { error } = await supabase.from('members').update({ status: 'pending' }).eq('id', m.id);
    if (error) return toast.error(t(errorKey(error)));
    toast.success(t('status.pending'));
    qc.invalidateQueries({ queryKey: ['member', m.id] });
    qc.invalidateQueries({ queryKey: ['my-members'] });
  };

  const fullName = [m.first_name, m.last_name].filter(Boolean).join(' ');
  return (
    <PageShell eyebrow={`${t('profile.file')} · ${m.member_code}`} title={fullName || m.member_code} subtitle={`${categoryLabel(m.category, locale, m.sex)}${m.birth_date ? ' · ' + t('common.age', { count: ageAt(m.birth_date) }) : ''}`}
      actions={<Button asChild variant="outline-white"><Link to="/espace"><ArrowLeft className="flip-rtl" /> {t('profile.title')}</Link></Button>}
    >
      <div className="rounded-5xl border bg-card p-5 shadow-xl sm:p-8">
        <div className="flex flex-wrap items-center gap-4">
          <MemberAvatar memberId={m.id} className="h-20 w-20 ring-4 ring-accent/30" alt={fullName} />
          <div className="flex-1">
            <StatusBadge status={m.status} className="text-sm" />
            {m.submitted_at && <p className="mt-1 text-xs text-muted-foreground">{t('admin.detail.submittedAt')} {fmtDate(m.submitted_at)}</p>}
          </div>
        </div>
        {(m.status === 'incomplete' || m.status === 'refused') && m.status_reason && (
          <div role="alert" className="mt-5 flex gap-3 rounded-3xl bg-orange-100 p-4 text-orange-950 dark:bg-orange-400/15 dark:text-orange-100">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div>
              <p><strong>{t('profile.statusReason')} :</strong> {m.status_reason}</p>
              {m.status === 'incomplete' && (
                <Button size="sm" className="mt-3" onClick={resubmit}><Send className="flip-rtl" /> {t('register.send')}</Button>
              )}
            </div>
          </div>
        )}

        <Tabs defaultValue="docs" className="mt-8" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
          <TabsList className="w-full justify-start overflow-x-auto no-scrollbar sm:w-auto">
            <TabsTrigger value="docs">{t('profile.documents')}</TabsTrigger>
            <TabsTrigger value="infos">{t('profile.infos')}</TabsTrigger>
            <TabsTrigger value="card">{t('profile.card')}</TabsTrigger>
          </TabsList>

          <TabsContent value="docs">
            <div className="grid gap-4 md:grid-cols-2">
              {user && shownDocs.map((d) => (
                <DocumentUploader
                  key={d}
                  accountId={m.account_id ?? user.id}
                  memberId={m.id}
                  docType={d}
                  current={docMap[d]}
                  required={needed.includes(d)}
                  disabled={m.status === 'refused'}
                  onUploaded={() => {
                    if (m.status === 'incomplete') toast.success(t('profile.docReplaced'));
                    qc.invalidateQueries({ queryKey: ['docs', m.id] });
                    qc.invalidateQueries({ queryKey: ['member', m.id] });
                    qc.invalidateQueries({ queryKey: ['my-members'] });
                    qc.invalidateQueries({ queryKey: ['photo', m.id] });
                  }}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="infos">
            {locked && <p className="mb-4 flex items-center gap-2 rounded-2xl bg-muted p-3 text-sm"><Lock className="h-4 w-4" /> {t('profile.infosLocked')}</p>}
            <form onSubmit={save} noValidate className="grid gap-5 sm:grid-cols-2">
              <fieldset disabled={!editing} className="contents">
                <Field label={t('register.lastName')} htmlFor="ln" required error={err(form.formState.errors.last_name?.message)}><Input disabled={locked || !editing} {...form.register('last_name')} /></Field>
                <Field label={t('register.firstName')} htmlFor="fn" required error={err(form.formState.errors.first_name?.message)}><Input disabled={locked || !editing} {...form.register('first_name')} /></Field>
                <Field label={t('register.birthDate')} htmlFor="bd" required error={err(form.formState.errors.birth_date?.message)}><Input type="date" disabled={locked || !editing} {...form.register('birth_date')} /></Field>
                <Field label={t('register.category')} htmlFor="cat" required>
                  <NativeSelect disabled={locked || !editing} {...form.register('category')}>
                    {categoriesForSex(m.sex ?? undefined).map((c) => <option key={c.code} value={c.code}>{categoryLabel(c.code, locale, m.sex)}</option>)}
                  </NativeSelect>
                </Field>
                <Field label={t('register.height')} htmlFor="h" required error={err(form.formState.errors.height_cm?.message)}><Input type="number" {...form.register('height_cm')} /></Field>
                <Field label={t('register.position')} htmlFor="pos">
                  <NativeSelect {...form.register('position')}><option value="">—</option>{positions.map((p) => <option key={p.code} value={p.code}>{pick(p.label)}</option>)}</NativeSelect>
                </Field>
                <Field label={t('register.email')} htmlFor="em" required error={err(form.formState.errors.email?.message)}><Input type="email" dir="ltr" {...form.register('email')} /></Field>
                <Field label={t('register.phone')} htmlFor="ph" required error={err(form.formState.errors.phone?.message)}><Input type="tel" dir="ltr" {...form.register('phone')} /></Field>
                <Field label={t('register.address')} htmlFor="ad" required error={err(form.formState.errors.address?.message)}><Input {...form.register('address')} /></Field>
                <Field label={t('register.city')} htmlFor="ci" required error={err(form.formState.errors.city?.message)}><Input {...form.register('city')} /></Field>
                {minor && (
                  <>
                    <Field label={t('register.guardianName')} htmlFor="gn" required error={err(form.formState.errors.guardian_name?.message)}><Input {...form.register('guardian_name')} /></Field>
                    <Field label={t('register.guardianRelation')} htmlFor="gr" required>
                      <NativeSelect {...form.register('guardian_relation')}><option value="">—</option>{(['father', 'mother', 'tutor', 'other'] as const).map((r) => <option key={r} value={r}>{t(`register.relations.${r}`)}</option>)}</NativeSelect>
                    </Field>
                    <Field label={t('register.guardianPhone')} htmlFor="gp" required error={err(form.formState.errors.guardian_phone?.message)}><Input type="tel" dir="ltr" {...form.register('guardian_phone')} /></Field>
                    <Field label={t('register.guardianCin')} htmlFor="gc" required error={err(form.formState.errors.guardian_cin?.message)}><Input dir="ltr" {...form.register('guardian_cin')} /></Field>
                  </>
                )}
              </fieldset>
              <div className="flex gap-3 sm:col-span-2">
                {editing ? (
                  <>
                    <Button type="submit" loading={form.formState.isSubmitting}>{t('common.save')}</Button>
                    <Button type="button" variant="ghost" onClick={() => { setEditing(false); form.reset(); }}>{t('common.cancel')}</Button>
                  </>
                ) : (
                  m.status !== 'refused' && <Button type="button" variant="outline" onClick={() => setEditing(true)}><Pencil /> {t('profile.editInfos')}</Button>
                )}
              </div>
            </form>
          </TabsContent>

          <TabsContent value="card">
            {m.status === 'validated' ? <MemberCard member={m} /> : <p className="rounded-2xl bg-muted p-4 text-sm">{t('profile.cardOnlyValidated')}</p>}
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}
