import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Shirt, XCircle } from 'lucide-react';
import { useI18n } from '@/i18n';
import { kitOrdering, kits } from '@/config/club';
import { useMyMembers } from '@/hooks/useMembers';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { cn } from '@/lib/utils';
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

/** Commande de tenues : tout membre inscrit (dossier envoyé) peut commander. Ni prix ni numéro au choix. */
export default function KitOrders() {
  const { t, pick, fmtDate } = useI18n();
  const qc = useQueryClient();
  const { data: members, isLoading: loadingMembers } = useMyMembers();
  const eligible = (members ?? []).filter((m) => ['pending', 'validated', 'incomplete'].includes(m.status));

  const [memberId, setMemberId] = useState('');
  const [kit, setKit] = useState('');
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [toCancel, setToCancel] = useState<KitOrder | null>(null);

  // Pré-sélection : premier joueur, et tenue selon son sexe
  useEffect(() => {
    if (!memberId && eligible.length) setMemberId(eligible[0].id);
  }, [eligible, memberId]);
  useEffect(() => {
    const m = eligible.find((x) => x.id === memberId);
    if (m?.sex) setKit(m.sex === 'F' ? 'women' : 'men');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberId]);

  const orders = useQuery({
    queryKey: ['my-kit-orders'],
    queryFn: async () => {
      const { data, error } = await supabase.from('kit_orders').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as KitOrder[];
    },
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!memberId || !kit || !size) return setShowErrors(true);
    setBusy(true);
    const { error } = await supabase.from('kit_orders').insert({ member_id: memberId, kit, size, quantity, note: note.trim() || null });
    setBusy(false);
    if (error) return void toast.error(t(errorKey(error)));
    toast.success(t('kitOrders.ordered'));
    setSize('');
    setQuantity(1);
    setNote('');
    setShowErrors(false);
    qc.invalidateQueries({ queryKey: ['my-kit-orders'] });
  }

  async function cancel(o: KitOrder) {
    const { error } = await supabase.from('kit_orders').update({ status: 'cancelled' }).eq('id', o.id);
    if (error) return void toast.error(t(errorKey(error)));
    toast.success(t('kitOrders.cancelled'));
    qc.invalidateQueries({ queryKey: ['my-kit-orders'] });
  }

  const memberName = (id: string) => {
    const m = members?.find((x) => x.id === id);
    return m ? `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.member_code : '';
  };
  const req = (v: string) => (showErrors && !v ? t('validation.required') : undefined);

  return (
    <PageShell eyebrow={t('kitOrders.nav')} title={t('kitOrders.title')} subtitle={t('kitOrders.subtitle')}>
      {loadingMembers ? (
        <Skeleton className="h-80 rounded-5xl" />
      ) : !eligible.length ? (
        <p className="rounded-5xl border bg-card p-10 text-center text-lg font-semibold shadow-xl">{t('kitOrders.noEligible')}</p>
      ) : (
        <form onSubmit={submit} noValidate className="rounded-5xl border bg-card p-6 shadow-xl md:p-8">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label={t('kitOrders.player')} htmlFor="k-player" required error={req(memberId)}>
              <NativeSelect value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                {eligible.map((m) => (
                  <option key={m.id} value={m.id}>{`${m.first_name ?? ''} ${m.last_name ?? ''}`.trim()} · {m.member_code}</option>
                ))}
              </NativeSelect>
            </Field>
            <div className="grid grid-cols-[1fr_7rem] gap-4">
              <Field label={t('kitOrders.size')} htmlFor="k-size" required error={req(size)}>
                <NativeSelect value={size} onChange={(e) => setSize(e.target.value)}>
                  <option value="">—</option>
                  {kitOrdering.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
                </NativeSelect>
              </Field>
              <Field label={t('kitOrders.quantity')} htmlFor="k-qty" required>
                <NativeSelect value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>
                  {Array.from({ length: kitOrdering.maxQuantity }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                </NativeSelect>
              </Field>
            </div>
          </div>

          <fieldset className="mt-6">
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
            {req(kit) && <p className="mt-1 text-sm text-destructive" role="alert">{req(kit)}</p>}
          </fieldset>

          <Field label={t('kitOrders.note')} htmlFor="k-note" className="mt-5">
            <Input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder={t('kitOrders.notePlaceholder')} />
          </Field>

          <Button type="submit" size="lg" variant="vivid" className="mt-6 w-full sm:w-auto" loading={busy}>
            <Shirt /> {t('kitOrders.order')}
          </Button>
        </form>
      )}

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
                      {k ? pick(k.label) : o.kit} · {t('kitOrders.size')} {o.size} · ×{o.quantity}
                    </p>
                    <p className="text-xs text-muted-foreground">{memberName(o.member_id)} · {fmtDate(o.created_at)}{o.note ? ` · ${o.note}` : ''}</p>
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
