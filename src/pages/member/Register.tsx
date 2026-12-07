/**
 * INSCRIPTION MULTI-ÉTAPES
 *   1. Informations (validation en temps réel, catégorie proposée, tuteur si mineur)
 *   2. Documents (glisser-déposer, compression, aperçu)
 *   3. Récapitulatif + consentements (règlement, loi 09-08) → « En attente de validation »
 * Le dossier est enregistré en base dès la fin de l'étape 1 (brouillon) : on peut
 * reprendre plus tard depuis « Mon espace ». Le navigateur ne stocke rien.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, Baby, Check, CheckCircle2, PartyPopper, Pencil, RefreshCw, Save, Send, Sparkles, User } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { positions, season, uploadRules, type Sex } from '@/config/club';
import { useAuth } from '@/hooks/useAuth';
import { supabase, invokeQuietly } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { ageAt, categoriesForSex, categoryLabel, isMinor, suggestCategory } from '@/lib/age';
import { memberInfoSchema, type MemberInfo } from '@/lib/validation';
import { fetchActiveDocuments } from '@/lib/documents';
import { normalizeMoroccanPhone, cn } from '@/lib/utils';
import { requiredDocs, type Member, type MemberDocument, type RegistrationType } from '@/types/db';
import { PageShell } from '@/components/layout/PageShell';
import { PageLoader } from '@/components/layout/PageLoader';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { DocumentUploader } from '@/components/DocumentUploader';
import { DownloadFormsButton } from '@/sections/home/Documents';

const RELATIONS = ['father', 'mother', 'tutor', 'other'] as const;
const EMPTY: MemberInfo = {
  last_name: '', first_name: '', sex: undefined as unknown as Sex, birth_date: '', category: '', height_cm: '' as unknown as number, position: '',
  email: '', phone: '', address: '', city: 'Nador', guardian_name: '', guardian_relation: '', guardian_phone: '', guardian_cin: '',
};

/** Convertit les valeurs du formulaire en colonnes de la table members. */
function toRow(v: Partial<MemberInfo>) {
  const s = (x?: string | null) => (x && String(x).trim() ? String(x).trim() : null);
  const h = Number(v.height_cm);
  return {
    last_name: s(v.last_name),
    first_name: s(v.first_name),
    sex: v.sex || null,
    birth_date: s(v.birth_date),
    category: s(v.category),
    height_cm: Number.isFinite(h) && h >= 80 && h <= 230 ? Math.round(h) : null,
    position: s(v.position),
    email: s(v.email)?.toLowerCase() ?? null,
    phone: s(v.phone) ? normalizeMoroccanPhone(v.phone!) : null,
    address: s(v.address),
    city: s(v.city),
    guardian_name: s(v.guardian_name),
    guardian_relation: s(v.guardian_relation),
    guardian_phone: s(v.guardian_phone) ? normalizeMoroccanPhone(v.guardian_phone!) : null,
    guardian_cin: s(v.guardian_cin)?.toUpperCase() ?? null,
  };
}

function fromRow(m: Member): MemberInfo {
  return {
    last_name: m.last_name ?? '', first_name: m.first_name ?? '', sex: (m.sex ?? undefined) as Sex, birth_date: m.birth_date ?? '',
    category: m.category ?? '', height_cm: (m.height_cm ?? '') as number, position: m.position ?? '', email: m.email ?? '', phone: m.phone ?? '',
    address: m.address ?? '', city: m.city ?? '', guardian_name: m.guardian_name ?? '', guardian_relation: m.guardian_relation ?? '',
    guardian_phone: m.guardian_phone ?? '', guardian_cin: m.guardian_cin ?? '',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
function Stepper({ step }: { step: number }) {
  const { t, tl } = useI18n();
  const steps = tl('register.steps');
  return (
    <nav aria-label={t('register.stepOf', { current: step, total: 3 })} className="mb-8">
      <p className="mb-3 text-sm font-semibold text-muted-foreground">{t('register.stepOf', { current: step, total: 3 })}</p>
      <Progress value={(step / 3) * 100} aria-label={t('register.stepOf', { current: step, total: 3 })} />
      <ol className="mt-4 flex items-center gap-2 sm:grid sm:grid-cols-3">
        {steps.map((s, i) => {
          const n = i + 1;
          const state = n < step ? 'done' : n === step ? 'current' : 'todo';
          return (
            <li key={s} aria-current={state === 'current' ? 'step' : undefined} className={cn('flex min-w-0 items-center gap-2', state === 'current' && 'flex-1')}>
              <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-lg transition', state === 'done' && 'bg-accent text-white', state === 'current' && 'bg-primary text-primary-foreground ring-4 ring-accent/30', state === 'todo' && 'bg-muted text-muted-foreground')}>
                {state === 'done' ? <Check className="h-4 w-4" /> : n}
              </span>
              {/* Sur mobile, seul le nom de l'étape en cours est affiché (les autres ne tiennent pas) */}
              <span className={cn('truncate text-sm font-semibold', state === 'todo' && 'text-muted-foreground', state !== 'current' && 'max-sm:sr-only')}>{s}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function Register() {
  const { t, pick, locale, fmtDate } = useI18n();
  const { user } = useAuth();
  const { memberId } = useParams();
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const step = Math.min(3, Math.max(1, Number(params.get('etape') || 1)));
  const setStep = (n: number) => {
    setParams({ etape: String(n) }, { replace: false });
    window.scrollTo({ top: 0 });
  };
  const [forWhom, setForWhom] = useState<'me' | 'child'>('me');
  const [regType, setRegType] = useState<RegistrationType>('new');
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);

  // Dossier existant (brouillon ou incomplet)
  const memberQ = useQuery({
    queryKey: ['member', memberId],
    enabled: !!memberId,
    queryFn: async () => {
      const { data, error } = await supabase.from('members').select('*').eq('id', memberId!).maybeSingle();
      if (error) throw error;
      return data as Member | null;
    },
  });
  const docsQ = useQuery({ queryKey: ['docs', memberId], enabled: !!memberId, queryFn: () => fetchActiveDocuments(memberId!) });
  const member = memberQ.data ?? null;

  const form = useForm<MemberInfo>({ resolver: zodResolver(memberInfoSchema) as never, mode: 'onTouched', defaultValues: { ...EMPTY, email: user?.email ?? '' } });
  const { register, control, setValue, formState: { errors }, reset, getValues, trigger } = form;

  useEffect(() => {
    if (member) {
      reset(fromRow(member));
      setRegType(member.registration_type ?? 'new');
    }
  }, [member, reset]);

  const [sex, birth, category] = useWatch({ control, name: ['sex', 'birth_date', 'category'] });
  const age = birth && !Number.isNaN(new Date(birth).getTime()) ? ageAt(birth) : null;
  const minor = birth ? isMinor(birth) : false;
  const suggested = useMemo(() => (birth && sex ? suggestCategory(birth, sex) : null), [birth, sex]);

  // Catégorie proposée automatiquement selon l'âge et le sexe (modifiable)
  useEffect(() => {
    if (suggested && suggested.code !== category) setValue('category', suggested.code, { shouldValidate: !!category });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggested?.code]);

  const err = (k?: string) => (k ? t(k as TKey) : undefined);

  if (!season.registrationOpen && !memberId) {
    return (
      <PageShell title={t('register.title')}>
        <div className="rounded-5xl border bg-card p-10 text-center">{t('register.closed')}</div>
      </PageShell>
    );
  }
  if (memberId && memberQ.isLoading) return <PageLoader />;
  if (memberId && !member) return <Navigate to="/espace" replace />;
  if (member && !['draft', 'incomplete'].includes(member.status) && !submitted) return <Navigate to={`/espace/dossier/${member.id}`} replace />;

  /** Enregistre l'étape 1 (création du brouillon si besoin). Renvoie l'id. */
  const saveInfo = async (validate: boolean): Promise<string | null> => {
    if (validate && !(await trigger())) {
      toast.error(t('validation.fixErrors'));
      const first = document.querySelector('[aria-invalid="true"]') as HTMLElement | null;
      first?.focus();
      return null;
    }
    setSaving(true);
    try {
      const row = { ...toRow(getValues()), registration_type: regType };
      if (member) {
        const { error } = await supabase.from('members').update(row).eq('id', member.id);
        if (error) throw error;
        await qc.invalidateQueries({ queryKey: ['member', member.id] });
        return member.id;
      }
      const { data, error } = await supabase.from('members').insert({ ...row, account_id: user!.id, season: season.label }).select('id').single();
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ['my-members'] });
      return (data as { id: string }).id;
    } catch (e) {
      toast.error(t(errorKey(e)));
      return null;
    } finally {
      setSaving(false);
    }
  };

  const saveDraft = async () => {
    const id = await saveInfo(false);
    if (id) {
      toast.success(t('register.draftSaved'));
      if (!memberId) nav(`/inscription/${id}?etape=${step}`, { replace: true });
    }
  };

  const nextFromInfo = async () => {
    const id = await saveInfo(true);
    if (id) nav(`/inscription/${id}?etape=2`, { replace: !memberId ? true : false });
  };

  const docs = docsQ.data ?? [];
  const docMap = Object.fromEntries(docs.map((d) => [d.doc_type, d])) as Partial<Record<MemberDocument['doc_type'], MemberDocument>>;
  const hasCin = member?.has_cin ?? true;
  const renewal = member?.registration_type === 'renewal';
  const needed = requiredDocs({ has_cin: hasCin, minor, registration_type: member?.registration_type });
  const missing = needed.filter((d) => !docMap[d]);

  const setHasCin = async (v: boolean) => {
    if (!member) return;
    const { error } = await supabase.from('members').update({ has_cin: v }).eq('id', member.id);
    if (error) return toast.error(t(errorKey(error)));
    qc.invalidateQueries({ queryKey: ['member', member.id] });
  };

  // ─── Succès ──────────────────────────────────────────────────────────────
  if (submitted) {
    return (
      <PageShell title={t('register.successTitle')}>
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto max-w-xl rounded-5xl border bg-card p-10 text-center shadow-xl">
          <PartyPopper className="mx-auto h-16 w-16 text-accent" />
          <p className="mt-6 text-lg font-medium">{t('register.successText', { code: submitted })}</p>
          <p className="mt-3 inline-block rounded-full bg-secondary px-4 py-2 font-display text-2xl tracking-wider" dir="ltr">{submitted}</p>
          <div className="mt-8 flex justify-center">
            <Button asChild size="lg"><Link to="/espace">{t('register.goProfile')}</Link></Button>
          </div>
        </motion.div>
      </PageShell>
    );
  }

  const v = getValues();

  return (
    <PageShell eyebrow={`HANVB · ${season.label}`} title={t('register.title')} subtitle={t('register.subtitle', { season: season.label })}>
      <div className="mx-auto max-w-4xl rounded-5xl border bg-card p-5 shadow-xl sm:p-8 md:p-12">
        <Stepper step={step} />

        {member?.status === 'incomplete' && member.status_reason && (
          <div role="alert" className="mb-6 flex gap-3 rounded-3xl bg-orange-100 p-4 text-orange-900 dark:bg-orange-400/15 dark:text-orange-100">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <p><strong>{t('status.incomplete')} — {t('common.reason')} :</strong> {member.status_reason}</p>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* ═══ ÉTAPE 1 ═══ */}
          {step === 1 && (
            <motion.form key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} noValidate onSubmit={(e) => { e.preventDefault(); nextFromInfo(); }} className="space-y-10">
              <fieldset>
                <legend className="mb-3 text-lg font-bold">{t('register.regType')}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {([['new', Sparkles], ['renewal', RefreshCw]] as const).map(([k, Icon]) => (
                    <label key={k} className={cn('flex cursor-pointer items-start gap-3 rounded-3xl border-2 p-4 transition', regType === k ? 'border-accent bg-accent/10' : 'border-border hover:border-accent/50')}>
                      <input type="radio" name="registration_type" value={k} checked={regType === k} onChange={() => setRegType(k)} className="sr-only" />
                      <Icon className="mt-0.5 h-6 w-6 shrink-0 text-accent" aria-hidden />
                      <span>
                        <span className="block font-semibold">{t(`register.regTypes.${k}`)}</span>
                        <span className="block text-sm text-muted-foreground">{t(`register.regTypeHints.${k}`)}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {!member && (
                <fieldset>
                  <legend className="mb-3 text-lg font-bold">{t('register.whoFor')}</legend>
                  <div className="grid grid-cols-2 gap-3">
                    {([['me', User, t('register.forMe')], ['child', Baby, t('register.forChild')]] as const).map(([k, Icon, label]) => (
                      <label key={k} className={cn('flex cursor-pointer items-center gap-3 rounded-3xl border-2 p-4 font-semibold transition', forWhom === k ? 'border-accent bg-accent/10' : 'border-border hover:border-accent/50')}>
                        <input type="radio" name="forWhom" value={k} checked={forWhom === k} onChange={() => setForWhom(k)} className="sr-only" />
                        <Icon className="h-6 w-6 text-accent" aria-hidden />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <fieldset className="grid gap-5 sm:grid-cols-2">
                <legend className="mb-4 font-display text-3xl">{t('register.identity')}</legend>
                <Field label={t('register.lastName')} htmlFor="last_name" required error={err(errors.last_name?.message)}>
                  <Input autoComplete={forWhom === 'me' ? 'family-name' : 'off'} {...register('last_name')} />
                </Field>
                <Field label={t('register.firstName')} htmlFor="first_name" required error={err(errors.first_name?.message)}>
                  <Input autoComplete={forWhom === 'me' ? 'given-name' : 'off'} {...register('first_name')} />
                </Field>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold">{t('sex.label')} <span className="text-destructive" aria-hidden>*</span></legend>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-invalid={!!errors.sex}>
                    {(['M', 'F'] as const).map((s) => (
                      <label key={s} className={cn('flex h-12 cursor-pointer items-center justify-center rounded-2xl border-2 font-semibold transition', sex === s ? 'border-accent bg-accent/10' : 'border-input hover:border-accent/50')}>
                        <input type="radio" value={s} {...register('sex')} className="sr-only" />
                        {t(`sex.${s}`)}
                      </label>
                    ))}
                  </div>
                  {errors.sex && <p role="alert" className="text-xs font-medium text-destructive">{err(errors.sex.message)}</p>}
                </fieldset>
                <Field label={t('register.birthDate')} htmlFor="birth_date" required error={err(errors.birth_date?.message)} hint={age != null && age >= 0 ? t('register.ageComputed', { age }) : undefined}>
                  <Input type="date" max={new Date().toISOString().slice(0, 10)} {...register('birth_date')} />
                </Field>
                <Field
                  label={t('register.category')}
                  htmlFor="category"
                  required
                  className="sm:col-span-2"
                  error={err(errors.category?.message)}
                  hint={suggested ? `${t('register.categorySuggested')} : ${categoryLabel(suggested.code, locale, sex)}` : birth && sex ? t('register.categoryNone') : undefined}
                >
                  <NativeSelect {...register('category')}>
                    <option value="">—</option>
                    {categoriesForSex(sex).map((c) => (
                      <option key={c.code} value={c.code}>{categoryLabel(c.code, locale, sex)}{c.code === suggested?.code ? ' ✓' : ''}</option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label={t('register.height')} htmlFor="height_cm" required error={err(errors.height_cm?.message)}>
                  <Input type="number" inputMode="numeric" min={80} max={230} {...register('height_cm')} />
                </Field>
                <Field label={t('register.position')} htmlFor="position">
                  <NativeSelect {...register('position')}>
                    <option value="">—</option>
                    {positions.map((p) => <option key={p.code} value={p.code}>{pick(p.label)}</option>)}
                  </NativeSelect>
                </Field>
              </fieldset>

              <fieldset className="grid gap-5 sm:grid-cols-2">
                <legend className="mb-4 font-display text-3xl">{t('register.contactBlock')}</legend>
                <Field label={t('register.email')} htmlFor="email" required error={err(errors.email?.message)}>
                  <Input type="email" autoComplete="email" dir="ltr" {...register('email')} />
                </Field>
                <Field label={t('register.phone')} htmlFor="phone" required error={err(errors.phone?.message)}>
                  <Input type="tel" autoComplete="tel" dir="ltr" placeholder="+212 6 12 34 56 78" {...register('phone')} />
                </Field>
                <Field label={t('register.address')} htmlFor="address" required error={err(errors.address?.message)} className="sm:col-span-2">
                  <Input autoComplete="street-address" {...register('address')} />
                </Field>
                <Field label={t('register.city')} htmlFor="city" required error={err(errors.city?.message)}>
                  <Input autoComplete="address-level2" {...register('city')} />
                </Field>
              </fieldset>

              <AnimatePresence>
                {minor && (
                  <motion.fieldset initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="grid gap-5 overflow-hidden rounded-4xl bg-secondary/60 p-5 sm:grid-cols-2 sm:p-7">
                    <legend className="sr-only">{t('register.guardian')}</legend>
                    <div className="sm:col-span-2">
                      <p className="font-display text-3xl">{t('register.guardian')}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{t('register.guardianNotice')}</p>
                    </div>
                    <Field label={t('register.guardianName')} htmlFor="guardian_name" required error={err(errors.guardian_name?.message)}>
                      <Input autoComplete="name" {...register('guardian_name')} />
                    </Field>
                    <Field label={t('register.guardianRelation')} htmlFor="guardian_relation" required error={err(errors.guardian_relation?.message)}>
                      <NativeSelect {...register('guardian_relation')}>
                        <option value="">—</option>
                        {RELATIONS.map((r) => <option key={r} value={r}>{t(`register.relations.${r}`)}</option>)}
                      </NativeSelect>
                    </Field>
                    <Field label={t('register.guardianPhone')} htmlFor="guardian_phone" required error={err(errors.guardian_phone?.message)}>
                      <Input type="tel" dir="ltr" placeholder="+212 6…" {...register('guardian_phone')} />
                    </Field>
                    <Field label={t('register.guardianCin')} htmlFor="guardian_cin" required error={err(errors.guardian_cin?.message)}>
                      <Input dir="ltr" placeholder="S123456" className="uppercase" {...register('guardian_cin')} />
                    </Field>
                  </motion.fieldset>
                )}
              </AnimatePresence>

              <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-between">
                <Button type="button" variant="ghost" onClick={saveDraft} loading={saving}>
                  <Save /> {t('register.saveDraft')}
                </Button>
                <Button type="submit" size="lg" loading={saving}>
                  {t('common.next')} <ArrowRight className="flip-rtl" />
                </Button>
              </div>
            </motion.form>
          )}

          {/* ═══ ÉTAPE 2 ═══ */}
          {step === 2 && member && user && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <div>
                <h2 className="font-display text-3xl">{t('register.docsTitle')}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t('register.docsIntro')}</p>
              </div>
              <div className="rounded-4xl bg-secondary/60 p-5">
                <p className="mb-3 text-sm font-medium">{t('register.formsInstruction')}</p>
                <DownloadFormsButton variant="default" className="w-full sm:w-auto" />
              </div>

              {renewal ? (
                <p role="note" className="flex items-start gap-3 rounded-3xl border-2 border-dashed border-accent/50 p-4 font-medium">
                  <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                  {t('register.renewalDocsNote')}
                </p>
              ) : (
                <label className="flex cursor-pointer items-start gap-3 rounded-3xl border-2 border-dashed p-4">
                  <Checkbox checked={!hasCin} onCheckedChange={(c) => setHasCin(!c)} className="mt-0.5" />
                  <span className="font-medium">{t('register.noCin')}</span>
                </label>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {needed.map((d) => (
                  <DocumentUploader key={d} accountId={user.id} memberId={member.id} docType={d} current={docMap[d]} required onUploaded={() => qc.invalidateQueries({ queryKey: ['docs', member.id] })} />
                ))}
              </div>
              {minor === false && <p className="sr-only">{t('docTypes.parental_authorization')} : {t('common.optional')}</p>}

              {missing.length > 0 && (
                <p role="status" className="rounded-2xl bg-muted p-3 text-sm">
                  {t('register.missingDocs', { list: missing.map((d) => t(`docTypes.${d}` as TKey)).join(', ') })}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-between">
                <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                  <ArrowLeft className="flip-rtl" /> {t('common.previous')}
                </Button>
                <Button size="lg" disabled={missing.length > 0} onClick={() => setStep(3)}>
                  {t('common.next')} <ArrowRight className="flip-rtl" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* ═══ ÉTAPE 3 ═══ */}
          {step === 3 && member && (
            <Recap
              key="s3"
              member={member}
              values={v}
              minor={minor}
              hasCin={hasCin}
              docs={docMap}
              needed={needed}
              onEdit={setStep}
              fmtDate={fmtDate}
              onSubmitted={async (code) => {
                await qc.invalidateQueries({ queryKey: ['my-members'] });
                invokeQuietly('notify', { type: 'registration_submitted', member_id: member.id, locale });
                setSubmitted(code);
              }}
            />
          )}
          {step > 1 && !member && <Navigate to="/inscription" replace />}
        </AnimatePresence>
      </div>
      <p className="mx-auto mt-6 max-w-4xl text-center text-xs text-muted-foreground">
        {t('register.dataNotice')} · {uploadRules.maxBytes / 1024 / 1024} Mo max.
      </p>
    </PageShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function Recap({
  member, values, minor, hasCin, docs, needed, onEdit, onSubmitted, fmtDate,
}: {
  member: Member;
  values: MemberInfo;
  minor: boolean;
  hasCin: boolean;
  docs: Partial<Record<MemberDocument['doc_type'], MemberDocument>>;
  needed: MemberDocument['doc_type'][];
  onEdit: (s: number) => void;
  onSubmitted: (code: string) => void;
  fmtDate: (d: string) => string;
}) {
  const { t, pick, locale } = useI18n();
  const [rules, setRules] = useState(false);
  const [data, setData] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const m = { ...member, ...toRow(values) };
  const pos = positions.find((p) => p.code === m.position);

  const rows: [string, string | null | undefined][] = [
    [t('register.regType'), t(`register.regTypes.${m.registration_type ?? 'new'}`)],
    [t('register.lastName'), m.last_name],
    [t('register.firstName'), m.first_name],
    [t('sex.label'), m.sex ? t(`sex.${m.sex}`) : null],
    [t('register.birthDate'), m.birth_date ? `${fmtDate(m.birth_date)} (${t('common.age', { count: ageAt(m.birth_date) })})` : null],
    [t('register.category'), categoryLabel(m.category, locale, m.sex)],
    [t('register.height'), m.height_cm ? `${m.height_cm} cm` : null],
    [t('register.position'), pos ? pick(pos.label) : null],
    [t('register.email'), m.email],
    [t('register.phone'), m.phone],
    [t('register.address'), [m.address, m.city].filter(Boolean).join(', ')],
  ];
  const guardianRows: [string, string | null | undefined][] = minor
    ? [
        [t('register.guardianName'), m.guardian_name],
        [t('register.guardianRelation'), m.guardian_relation ? t(`register.relations.${m.guardian_relation}` as TKey) : null],
        [t('register.guardianPhone'), m.guardian_phone],
        [t('register.guardianCin'), m.guardian_cin],
      ]
    : [];

  const submit = async () => {
    setTried(true);
    if (!rules || !data) return;
    setBusy(true);
    const { error } = await supabase.from('members').update({ ...toRow(values), has_cin: hasCin, consent_rules: true, consent_data: true, status: 'pending' }).eq('id', member.id);
    setBusy(false);
    if (error) return toast.error(t(errorKey(error)));
    onSubmitted(member.member_code);
  };

  const Section = ({ title, step, items }: { title: string; step: number; items: [string, string | null | undefined][] }) => (
    <section className="rounded-4xl border p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold">{title}</h3>
        <Button variant="link" size="sm" onClick={() => onEdit(step)}><Pencil className="h-3.5 w-3.5" /> {t('register.editFromStep')}</Button>
      </div>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {items.map(([k, val]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-dashed py-1.5 sm:block sm:border-0">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-semibold" dir="auto">{val || '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
      <h2 className="font-display text-3xl">{t('register.recapTitle')}</h2>
      <p className="text-sm text-muted-foreground">{t('profile.memberId')} : <span dir="ltr" className="font-bold text-foreground">{member.member_code}</span></p>
      <Section title={t('register.identity')} step={1} items={rows} />
      {minor && <Section title={t('register.guardian')} step={1} items={guardianRows} />}
      <section className="rounded-4xl border p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold">{t('register.docsTitle')}</h3>
          <Button variant="link" size="sm" onClick={() => onEdit(2)}><Pencil className="h-3.5 w-3.5" /> {t('register.editFromStep')}</Button>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {needed.map((d) => (
            <li key={d} className="flex items-center gap-2 text-sm">
              {docs[d] ? <CheckCircle2 className="h-5 w-5 text-accent" /> : <AlertTriangle className="h-5 w-5 text-destructive" />}
              {t(`docTypes.${d}` as TKey)}
            </li>
          ))}
        </ul>
        {!hasCin && <p className="mt-2 text-xs text-muted-foreground">{t('register.noCin')}</p>}
      </section>

      <div className="space-y-3 rounded-4xl bg-secondary/60 p-5">
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox checked={rules} onCheckedChange={(c) => setRules(!!c)} aria-invalid={tried && !rules} className="mt-0.5" />
          <span className="text-sm font-medium">{t('register.consentRules')}</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox checked={data} onCheckedChange={(c) => setData(!!c)} aria-invalid={tried && !data} className="mt-0.5" />
          <span className="text-sm">{t('register.consentData')}</span>
        </label>
        {tried && (!rules || !data) && <p role="alert" className="text-sm font-medium text-destructive">{t('validation.consent')}</p>}
        <p className="text-xs text-muted-foreground">{t('register.dataNotice')} <Link to="/confidentialite" className="underline">{t('home.footer.privacy')}</Link></p>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-between">
        <Button variant="ghost" onClick={() => onEdit(2)}>
          <ArrowLeft className="flip-rtl" /> {t('common.previous')}
        </Button>
        <Button size="lg" variant="vivid" onClick={submit} loading={busy}>
          {!busy && <Send className="flip-rtl" />} {busy ? t('register.sending') : t('register.send')}
        </Button>
      </div>
    </motion.div>
  );
}
