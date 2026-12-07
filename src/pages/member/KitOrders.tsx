import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, Shirt, XCircle } from 'lucide-react';
import { useI18n } from '@/i18n';
import { kitOrdering, kits, sizeLabel } from '@/config/club';
import { useAuth } from '@/hooks/useAuth';
import { useMyMembers } from '@/hooks/useMembers';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { cn, isValidMoroccanPhone, normalizeMoroccanPhone } from '@/lib/utils';
import type { KitOrder, KitOrderStatus } from '@/types/db';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm';
import { ResponsiveImage } from '@/components/brand/ResponsiveImage';

/** Couleur du badge selon le statut de la commande. */
export const KIT_BADGE: Record<KitOrderStatus, 'pending' | 'validated' | 'incomplete' | 'draft' | 'refused'> = {
  pending: 'pending',
  confirmed: 'incomplete',
  ready: 'validated',
  delivered: 'draft',
  cancelled: 'refused',
};

const OTHER = 'other';

/**
 * Commande de tenues, ouverte à tous (même sans compte ni inscription) :
 * nom + téléphone suffisent. Un membre connecté peut rattacher la commande à l'un de ses joueurs
 * et retrouve ses commandes en bas de page. Ni prix, ni numéro au choix.
 */
export default function KitOrders() {
  const { t, pick, fmtDate, locale } = useI18n();
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const { data: members } = useMyMembers();
  const myMembers = (members ?? []).filter((m) => m.first_name || m.last_name);

  const initialKit = kits.some((k) => k.key === params.get('modele')) ? params.get('modele')! : '';
  const [memberId, setMemberId] = useState(OTHER);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [external, setExternal] = useState<boolean | null>(null);
  const [kit, setKit] = useState(initialKit);
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<KitOrder | null>(null);

  // Membre connecté : coordonnées pré-remplies, premier joueur présélectionné
  useEffect(() => {
    if (user && !email) setEmail(user.email ?? '');
    if (profile?.full_name && !name) setName(profile.full_name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profile]);
  useEffect(() => {
    if (myMembers.length && memberId === OTHER && !initialKit) setMemberId(myMembers[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myMembers.length]);
  useEffect(() => {
    const m = myMembers.find((x) => x.id === memberId);
    if (!m) return;
    if (m.sex && !initialKit) setKit(m.sex === 'F' ? 'women' : 'men');
    setName(`${m.first_name ?? ''} ${m.last_name ?? ''}`.trim());
    if (m.phone) setPhone(m.phone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberId]);

  const orders = useQuery({
    queryKey: ['my-kit-orders', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('kit_orders').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as KitOrder[];
    },
  });

  const errs = {
    name: !name.trim() || name.trim().length < 2 ? t('validation.required') : undefined,
    phone: !phone.trim() ? t('validation.required') : !isValidMoroccanPhone(phone) ? t('validation.phone') : undefined,
    email: email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) ? t('validation.email') : undefined,
    kit: !kit ? t('validation.required') : undefined,
    size: !size ? t('validation.required') : undefined,
    external: memberId === OTHER && external === null ? t('validation.required') : undefined,
  };
  const show = (k: keyof typeof errs) => (showErrors ? errs[k] : undefined);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (Object.values(errs).some(Boolean)) {
      setShowErrors(true);
      return toast.error(t('validation.fixErrors'));
    }
    setBusy(true);
    const tel = normalizeMoroccanPhone(phone);
    // Pas de .select() : un visiteur n'a pas le droit de relire les commandes
    const { error } = await supabase.from('kit_orders').insert({
      member_id: memberId === OTHER ? null : memberId,
      buyer_name: name.trim(),
      buyer_phone: tel,
      buyer_email: email.trim() || null,
      buyer_external: memberId === OTHER ? external : false,
      kit,
      size,
      quantity,
      note: note.trim() || null,
    });
    setBusy(false);
    if (error) return void toast.error(t(errorKey(error)));
    setSentTo(tel);
    setSize('');
    setQuantity(1);
    setNote('');
    setShowErrors(false);
    qc.invalidateQueries({ queryKey: ['my-kit-orders'] });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function cancel(o: KitOrder) {
    const { error } = await supabase.from('kit_orders').update({ status: 'cancelled' }).eq('id', o.id);
    if (error) return void toast.error(t(errorKey(error)));
    toast.success(t('kitOrders.cancelled'));
    qc.invalidateQueries({ queryKey: ['my-kit-orders'] });
  }

  return (
    <PageShell eyebrow={t('home.kits.eyebrow')} title={t('kitOrders.title')} subtitle={t('kitOrders.subtitle')}>
      {sentTo ? (
        <div role="status" className="rounded-5xl border bg-card p-10 text-center shadow-xl">
          <CheckCircle2 className="mx-auto h-14 w-14 text-accent" />
          <p className="mx-auto mt-4 max-w-lg text-lg font-semibold">
            {/* Isolation bidi : le numéro reste lisible dans le texte arabe */}
            {t('kitOrders.thanks', { phone: `\u2066${sentTo}\u2069` })}
          </p>
          <Button className="mt-6" variant="outline" onClick={() => setSentTo(null)}><Shirt /> {t('kitOrders.again')}</Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="rounded-5xl border bg-card p-6 shadow-xl md:p-8">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold">{t('kitOrders.model')} <span className="text-destructive">*</span></legend>
            <div className="grid grid-cols-2 gap-4">
              {kits.map((k) => (
                <label
                  key={k.key}
                  className={cn(
                    'cursor-pointer rounded-4xl border-2 p-3 text-center transition focus-within:ring-2 focus-within:ring-ring',
                    kit === k.key ? 'border-hn-vivid shadow-glow' : 'border-transparent bg-muted/50 hover:border-border',
                  )}
                >
                  <input type="radio" name="kit" value={k.key} checked={kit === k.key} onChange={() => setKit(k.key)} className="sr-only" />
                  <div className={cn('rounded-3xl p-2', k.tone === 'white' ? 'grad-white-green' : 'grad-black-green')}>
                    <ResponsiveImage name={k.image} alt="" sizes="200px" maxWidth={480} fallback="png" imgClassName="!h-40 mx-auto w-auto object-contain" />
                  </div>
                  <span className="mt-2 block font-bold">{pick(k.label)}</span>
                  <span className="text-xs text-muted-foreground">{pick(k.desc)}</span>
                </label>
              ))}
            </div>
            {show('kit') && <p className="mt-1 text-sm text-destructive" role="alert">{show('kit')}</p>}
          </fieldset>

          <div className="mt-6 grid grid-cols-[1fr_7rem] gap-4 md:max-w-md">
            <Field label={t('kitOrders.size')} htmlFor="k-size" required error={show('size')}>
              <NativeSelect value={size} onChange={(e) => setSize(e.target.value)}>
                <option value="">—</option>
                {kitOrdering.sizes.map((s) => <option key={s} value={s}>{sizeLabel(s, locale)}</option>)}
              </NativeSelect>
            </Field>
            <Field label={t('kitOrders.quantity')} htmlFor="k-qty" required>
              <NativeSelect value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>
                {Array.from({ length: kitOrdering.maxQuantity }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </NativeSelect>
            </Field>
          </div>

          <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t('kitOrders.contact')}</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {myMembers.length > 0 && (
              <Field label={t('kitOrders.player')} htmlFor="k-player" className="md:col-span-2">
                <NativeSelect value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                  {myMembers.map((m) => (
                    <option key={m.id} value={m.id}>{`${m.first_name ?? ''} ${m.last_name ?? ''}`.trim()} · {m.member_code}</option>
                  ))}
                  <option value={OTHER}>{t('kitOrders.otherPerson')}</option>
                </NativeSelect>
              </Field>
            )}
            {memberId === OTHER && (
              <fieldset className="md:col-span-2">
                <legend className="mb-2 text-sm font-semibold">{t('kitOrders.buyerType')} <span className="text-destructive">*</span></legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {([[false, 'member'], [true, 'external']] as const).map(([v, k]) => (
                    <label
                      key={k}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-3xl border-2 p-4 font-semibold transition focus-within:ring-2 focus-within:ring-ring',
                        external === v ? 'border-accent bg-accent/10' : 'border-border hover:border-accent/50',
                        show('external') && 'border-destructive',
                      )}
                    >
                      <input type="radio" name="buyer_external" checked={external === v} onChange={() => setExternal(v)} className="sr-only" />
                      <span aria-hidden className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', external === v ? 'border-accent' : 'border-muted-foreground/40')}>
                        {external === v && <span className="h-2.5 w-2.5 rounded-full bg-accent" />}
                      </span>
                      {t(`kitOrders.buyerTypes.${k}`)}
                    </label>
                  ))}
                </div>
                {show('external') && <p className="mt-1 text-sm text-destructive" role="alert">{show('external')}</p>}
              </fieldset>
            )}
            <Field label={t('kitOrders.name')} htmlFor="k-name" required error={show('name')}>
              <Input autoComplete="name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label={t('kitOrders.phone')} htmlFor="k-phone" required error={show('phone')}>
              <Input type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="06 12 34 56 78" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <Field label={t('kitOrders.email')} htmlFor="k-email" error={show('email')}>
              <Input type="email" autoComplete="email" dir="ltr" value={email} maxLength={160} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label={t('kitOrders.note')} htmlFor="k-note">
              <Input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder={t('kitOrders.notePlaceholder')} />
            </Field>
          </div>

          <Button type="submit" size="lg" variant="vivid" className="mt-6 w-full sm:w-auto" loading={busy}>
            <Shirt /> {t('kitOrders.order')}
          </Button>
        </form>
      )}

      {user && (
        <section className="mt-10" aria-labelledby="my-orders">
          <h2 id="my-orders" className="mb-4 text-lg font-bold">{t('kitOrders.myOrders')}</h2>
          {orders.isLoading ? (
            <Skeleton className="h-24 rounded-4xl" />
          ) : !orders.data?.length ? (
            <p className="text-muted-foreground">{t('kitOrders.noOrders')}</p>
          ) : (
            <ul className="space-y-3">
              {orders.data.map((o) => {
                const k = kits.find((x) => x.key === o.kit);
                return (
                  <li key={o.id} className="flex flex-wrap items-center gap-3 rounded-4xl border bg-card p-4">
                    <Shirt className="h-5 w-5 text-accent" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        {k ? pick(k.label) : o.kit} · {t('kitOrders.size')} {sizeLabel(o.size, locale)} · ×{o.quantity}
                      </p>
                      <p className="text-xs text-muted-foreground">{o.buyer_name} · {fmtDate(o.created_at)}{o.note ? ` · ${o.note}` : ''}</p>
                    </div>
                    <Badge variant={KIT_BADGE[o.status]}>{t(`kitOrders.status.${o.status}`)}</Badge>
                    {o.status === 'pending' && (
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setToCancel(o)}>
                        <XCircle /> {t('kitOrders.cancel')}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
      {!user && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link to="/connexion" className="font-semibold text-primary hover:underline dark:text-accent">{t('nav.memberArea')}</Link>
        </p>
      )}

      <ConfirmDialog
        open={!!toCancel}
        onOpenChange={(o) => !o && setToCancel(null)}
        title={t('kitOrders.cancelConfirm')}
        destructive
        confirmLabel={t('kitOrders.cancel')}
        onConfirm={async () => {
          if (toCancel) await cancel(toCancel);
        }}
      />
    </PageShell>
  );
}
