import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Download, FileArchive, FileSpreadsheet, Play } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '@/i18n';
import { supabase, BUCKETS } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface ExportRun {
  id: string;
  kind: 'weekly' | 'manual';
  status: 'running' | 'done' | 'error';
  xlsx_path: string | null;
  zip_path: string | null;
  zip_parts: string[] | null;
  members_count: number | null;
  files_count: number | null;
  created_at: string;
  finished_at: string | null;
}

/** Historique des exports serveur (hebdomadaires + manuels) stockés dans le bucket privé « exports ». */
export default function Exports() {
  const { t, fmtDate } = useI18n();
  const qc = useQueryClient();
  const [starting, setStarting] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['admin-exports'],
    refetchInterval: (q) => ((q.state.data as ExportRun[] | undefined)?.some((r) => r.status === 'running') ? 5000 : false),
    queryFn: async () => {
      const { data, error } = await supabase.from('export_runs').select('*').order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      return data as ExportRun[];
    },
  });

  async function open(path: string) {
    // Lien signé court (5 min) généré à la demande
    const { data, error } = await supabase.storage.from(BUCKETS.exports).createSignedUrl(path, 300, { download: path.split('/').pop() });
    if (error) return void toast.error(t(errorKey(error)));
    window.location.assign(data.signedUrl);
  }

  async function runNow() {
    setStarting(true);
    const { error } = await supabase.functions.invoke('weekly-export', { body: { kind: 'manual' } });
    setStarting(false);
    if (error) return void toast.error(t('common.errorGeneric'));
    toast.success(t('admin.exports.started'));
    qc.invalidateQueries({ queryKey: ['admin-exports'] });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 rounded-4xl border bg-card p-5">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">{t('admin.exports.intro')}</p>
        <Button loading={starting} onClick={runNow}><Play /> {t('admin.exports.runNow')}</Button>
      </div>
      {isLoading ? (
        <Skeleton className="h-40 rounded-4xl" />
      ) : !data?.length ? (
        <p className="rounded-4xl border bg-card p-10 text-center text-muted-foreground">{t('admin.exports.none')}</p>
      ) : (
        <ul className="space-y-2">
          {data.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-3xl border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{fmtDate(r.created_at, { dateStyle: 'full', timeStyle: 'short' })}</p>
                <p className="text-xs text-muted-foreground">
                  {r.kind === 'weekly' ? t('admin.exports.weekly') : t('admin.exports.manual')}
                  {r.members_count != null && ` · ${r.members_count} ${t('admin.nav.members').toLowerCase()}`}
                  {r.files_count != null && ` · ${r.files_count} ${t('admin.exports.files')}`}
                </p>
              </div>
              <Badge variant={r.status === 'done' ? 'validated' : r.status === 'error' ? 'refused' : 'pending'}>{t(`admin.exports.status.${r.status}`)}</Badge>
              {r.xlsx_path && <Button size="sm" variant="outline" onClick={() => open(r.xlsx_path!)}><FileSpreadsheet /> Excel <Download className="h-3 w-3" /></Button>}
              {(r.zip_parts?.length ? r.zip_parts : r.zip_path ? [r.zip_path] : []).map((p, i, all) => (
                <Button key={p} size="sm" variant="outline" onClick={() => open(p)}><FileArchive /> ZIP{all.length > 1 ? ` ${i + 1}` : ''} <Download className="h-3 w-3" /></Button>
              ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
