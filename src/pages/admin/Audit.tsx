import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '@/i18n';
import { supabase } from '@/lib/supabase';
import type { AuditEntry } from '@/types/db';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

const PAGE = 50;
const ENTITIES = ['members', 'member_documents', 'user_roles', 'announcements', 'training_sessions', 'gallery_photos'];

/** Journal d'audit (lecture seule) : qui a fait quoi, quand. Aucune donnée personnelle n'y est copiée. */
export default function Audit() {
  const { t, fmtDate } = useI18n();
  const [page, setPage] = useState(0);
  const [entity, setEntity] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit', page, entity],
    queryFn: async () => {
      let q = supabase.from('audit_log').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
      if (entity) q = q.eq('entity', entity);
      const { data, count, error } = await q;
      if (error) throw error;
      return { rows: data as AuditEntry[], count: count ?? 0 };
    },
  });
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-4xl border bg-card p-4">
        <NativeSelect value={entity} onChange={(e) => { setEntity(e.target.value); setPage(0); }} aria-label={t('admin.audit.target')} className="w-auto">
          <option value="">{t('admin.audit.target')} : {t('common.all')}</option>
          {ENTITIES.map((e) => <option key={e} value={e}>{e}</option>)}
        </NativeSelect>
        <span className="text-sm text-muted-foreground">{t('common.results', { count: data?.count ?? 0 })}</span>
      </div>
      {isLoading ? (
        <Skeleton className="h-96 rounded-4xl" />
      ) : (
        <div className="overflow-x-auto rounded-4xl border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                {(['when', 'who', 'action', 'target', 'details'] as const).map((c) => <th key={c} scope="col" className="px-4 py-3 text-start">{t(`admin.audit.${c}`)}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y">
              {(data?.rows ?? []).map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap px-4 py-2 text-muted-foreground">{fmtDate(a.created_at, { dateStyle: 'short', timeStyle: 'medium' })}</td>
                  <td className="px-4 py-2" dir="ltr">{a.actor_email ?? '—'}</td>
                  <td className="px-4 py-2 font-semibold">{a.action}</td>
                  <td className="px-4 py-2"><code className="text-xs">{a.entity}</code> <span className="text-xs text-muted-foreground" dir="ltr">{a.entity_id?.slice(0, 8)}</span></td>
                  <td className="max-w-xs truncate px-4 py-2 font-mono text-xs" dir="ltr" title={JSON.stringify(a.details)}>{JSON.stringify(a.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3" aria-label="Pagination">
          <Button size="icon-sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label={t('common.previous')}><ChevronLeft className="flip-rtl" /></Button>
          <span className="text-sm">{t('common.page', { page: page + 1, total: pages })}</span>
          <Button size="icon-sm" variant="outline" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} aria-label={t('common.next')}><ChevronRight className="flip-rtl" /></Button>
        </nav>
      )}
    </div>
  );
}
