import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { useI18n } from '@/i18n';
import { kitOrdering, kits } from '@/config/club';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { categoryLabel } from '@/lib/age';
import { downloadCSV, downloadXLSX, today, type Sheet } from '@/lib/export';
import type { KitOrder, KitOrderStatus, Member } from '@/types/db';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { KIT_BADGE } from '@/pages/member/KitOrders';
import { cn } from '@/lib/utils';

const STATUSES: KitOrderStatus[] = ['pending', 'confirmed', 'ready', 'delivered', 'cancelled'];
type Row = KitOrder & { member: Pick<Member, 'id' | 'member_code' | 'first_name' | 'last_name' | 'category' | 'sex' | 'phone'> | null };

/** Commandes de tenues : liste, changement de statut, récapitulatif par taille pour le fournisseur, exports. */
export default function AdminKits() {
  const { t, pick, locale, fmtDate } = useI18n();
  const qc = useQueryClient();
  const [status, setStatus] = useState<string>('');
  const [kit, setKit] = useState('');
  const [buyer, setBuyer] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-kit-orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kit_orders')
        .select('*, member:members(id, member_code, first_name, last_name, category, sex, phone)')
        .order('created_at', { ascending: false })
        .limit(2000);
      if (error) throw error;
      return data as unknown as Row[];
    },
  });

  const rows = useMemo(() => (data ?? []).filter((o) => (!status || o.status === status) && (!kit || o.kit === kit) && (!buyer || (buyer === 'external') === !!o.buyer_external)), [data, status, kit, buyer]);
  const kitLabel = (key: string) => {
    const k = kits.find((x) => x.key === key);
    return k ? pick(k.label) : key;
  };

  // Récapitulatif fournisseur : commandes en attente + confirmées, quantités par modèle et taille
  const summary = useMemo(() => {
    const open = (data ?? []).filter((o) => o.status === 'pending' || o.status === 'confirmed');
    return kits
      .map((k) => ({
        key: k.key,
        sizes: kitOrdering.sizes
          .map((s) => ({ size: s, qty: open.filter((o) => o.kit === k.key && o.size === s).reduce((n, o) => n + o.quantity, 0) }))
          .filter((x) => x.qty > 0),
      }))
      .filter((k) => k.sizes.length);
  }, [data]);

  async function setRowStatus(o: Row, s: KitOrderStatus) {
    const { error } = await supabase.from('kit_orders').update({ status: s }).eq('id', o.id);
    if (error) return void toast.error(t(errorKey(error)));
    toast.success(t('common.saved'));
    qc.invalidateQueries({ queryKey: ['admin-kit-orders'] });
  }

  const sheet = (): Sheet => ({
    name: t('admin.nav.kits'),
    headers: [
      t('admin.members.columns.code'), t('kitOrders.buyer'), t('kitOrders.buyerFilter'), t('register.category'), t('kitOrders.phone'), t('kitOrders.email'),
      t('kitOrders.model'), t('kitOrders.size'), t('kitOrders.quantity'), t('kitOrders.note'), t('admin.members.columns.status'), t('admin.kits.ordered'),
    ],
    rows: rows.map((o) => [
      o.member?.member_code, o.member ? `${o.member.last_name ?? ''} ${o.member.first_name ?? ''}`.trim() : o.buyer_name,
      t(`kitOrders.buyerBadge.${o.buyer_external ? 'external' : 'member'}`),
      o.member ? categoryLabel(o.member.category, locale, o.member.sex) : null, o.buyer_phone ?? o.member?.phone, o.buyer_email,
      kitLabel(o.kit), o.size, o.quantity, o.note, t(`kitOrders.status.${o.status}`), new Date(o.created_at),
    ]),
  });

  return (
    <div className="space-y-4">
      <p className="rounded-4xl border bg-card p-4 text-sm text-muted-foreground">{t('admin.kits.intro')}</p>

      {summary.length > 0 && (
        <section className="rounded-4xl border bg-card p-5" aria-labelledby="kit-summary">
          <h2 id="kit-summary" className="font-bold">{t('admin.kits.summary')}</h2>
          <p className="mb-3 text-xs text-muted-foreground">{t('admin.kits.summaryHint')}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {summary.map((k) => (
              <div key={k.key} className="rounded-3xl bg-muted/60 p-4">
                <p className="mb-2 font-semibold">{kitLabel(k.key)}</p>
                <ul className="flex flex-wrap gap-2">
                  {k.sizes.map((s) => (
                    <li key={s.size} className="rounded-full border bg-card px-3 py-1 text-sm">
                      <span className="font-semibold">{s.size}</span> × <span className="tabular-nums">{s.qty}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-4xl border bg-card p-4">
        <NativeSelect value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('admin.members.columns.status')} className="w-auto">
          <option value="">{t('admin.members.columns.status')} : {t('common.all')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`kitOrders.status.${s}`)}</option>)}
        </NativeSelect>
        <NativeSelect value={kit} onChange={(e) => setKit(e.target.value)} aria-label={t('kitOrders.model')} className="w-auto">
          <option value="">{t('kitOrders.model')} : {t('common.all')}</option>
          {kits.map((k) => <option key={k.key} value={k.key}>{pick(k.label)}</option>)}
        </NativeSelect>
        <NativeSelect value={buyer} onChange={(e) => setBuyer(e.target.value)} aria-label={t('kitOrders.buyerFilter')} className="w-auto">
          <option value="">{t('kitOrders.buyerFilter')} : {t('common.all')}</option>
          <option value="member">{t('kitOrders.buyerBadge.member')}</option>
          <option value="external">{t('kitOrders.buyerBadge.external')}</option>
        </NativeSelect>
        <span className="text-sm font-semibold">{t('common.results', { count: rows.length })}</span>
        <div className="ms-auto flex gap-2">
          <Button size="sm" variant="outline" disabled={!rows.length} onClick={() => downloadXLSX([sheet()], `HANVB-tenues-${today()}.xlsx`)}><FileSpreadsheet /> {t('admin.kits.exportXlsx')}</Button>
          <Button size="sm" variant="outline" disabled={!rows.length} onClick={() => downloadCSV(sheet(), `HANVB-tenues-${today()}.csv`)}><FileText /> {t('admin.kits.exportCsv')}</Button>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-60 rounded-4xl" />
      ) : !rows.length ? (
        <p className="rounded-4xl border bg-card p-10 text-center text-muted-foreground">{t('admin.kits.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-4xl border bg-card">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                {[t('kitOrders.buyer'), t('kitOrders.model'), t('kitOrders.size'), t('kitOrders.quantity'), t('kitOrders.note'), t('admin.kits.ordered'), t('admin.members.columns.status')].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((o) => (
                <tr key={o.id} className={cn(o.status === 'pending' && 'bg-hn-mint/30 dark:bg-hn-vivid/5')}>
                  <td className="px-4 py-2.5">
                    {o.member ? (
                      <Link to={`/admin/membres/${o.member.id}`} className="font-semibold hover:text-primary dark:hover:text-accent">
                        {o.member.last_name} {o.member.first_name}
                        <span className="block text-xs font-normal text-muted-foreground" dir="ltr">{o.member.member_code}</span>
                      </Link>
                    ) : (
                      <span className="font-semibold">{o.buyer_name}</span>
                    )}
                    <span className={cn('mt-0.5 block w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold', o.buyer_external ? 'bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-100' : 'bg-secondary text-secondary-foreground')}>
                      {t(`kitOrders.buyerBadge.${o.buyer_external ? 'external' : 'member'}`)}
                    </span>
                    {o.buyer_phone && <a href={`tel:${o.buyer_phone}`} className="block text-xs text-muted-foreground hover:underline" dir="ltr">{o.buyer_phone}</a>}
                    {o.buyer_email && <a href={`mailto:${o.buyer_email}`} className="block text-xs text-muted-foreground hover:underline" dir="ltr">{o.buyer_email}</a>}
                  </td>
                  <td className="px-4 py-2.5">{kitLabel(o.kit)}</td>
                  <td className="px-4 py-2.5 font-semibold">{o.size}</td>
                  <td className="px-4 py-2.5 tabular-nums">{o.quantity}</td>
                  <td className="max-w-[14rem] px-4 py-2.5 text-muted-foreground">{o.note ?? ''}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">{fmtDate(o.created_at)}</td>
                  <td className="px-4 py-2.5">
                    <NativeSelect
                      value={o.status}
                      onChange={(e) => setRowStatus(o, e.target.value as KitOrderStatus)}
                      aria-label={t('admin.members.columns.status')}
                      className={cn('h-9 w-auto text-xs font-semibold', KIT_BADGE[o.status] === 'pending' && 'border-amber-400')}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{t(`kitOrders.status.${s}`)}</option>)}
                    </NativeSelect>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
