import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, FileArchive, FileSpreadsheet, FileText, LayoutGrid, Rows3, Search, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { categories } from '@/config/club';
import { fetchAllMembers, membersSheet, seasonZip } from '@/lib/adminData';
import { downloadCSV, downloadXLSX, today } from '@/lib/export';
import { ageAt, categoryLabel } from '@/lib/age';
import { downloadBlob, cn } from '@/lib/utils';
import { errorKey } from '@/lib/errors';
import type { Member, MemberStatus } from '@/types/db';
import { Input, NativeSelect } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { MemberAvatar } from '@/components/MemberAvatar';

const PAGE = 25;
const STATUSES: MemberStatus[] = ['pending', 'incomplete', 'validated', 'refused', 'draft'];

/** Liste des membres : recherche, filtres (dans l'URL → partageables), tri, pagination, exports. */
export default function Members() {
  const { t, dict, locale, fmtDate } = useI18n();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<'table' | 'cards'>(() => (window.matchMedia?.('(max-width: 768px)').matches ? 'cards' : 'table'));
  const [busy, setBusy] = useState<string | null>(null);
  const get = (k: string) => params.get(k) ?? '';
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    if (k !== 'page') p.delete('page');
    setParams(p, { replace: true });
  };
  const showDeleted = get('archives') === '1';
  const { data, isLoading, error } = useQuery({ queryKey: ['admin-members', showDeleted], queryFn: () => fetchAllMembers(showDeleted) });

  const q = get('q').trim().toLowerCase();
  const filtered = useMemo(() => {
    const list = (data ?? []).filter((m) => {
      if (showDeleted ? !m.deleted_at : m.deleted_at) return false;
      if (get('statut') && m.status !== get('statut')) return false;
      if (!get('statut') && m.status === 'draft') return false; // brouillons masqués par défaut
      if (get('categorie') && m.category !== get('categorie')) return false;
      if (get('sexe') && m.sex !== get('sexe')) return false;
      const age = m.birth_date ? ageAt(m.birth_date) : null;
      if (get('ageMin') && (age === null || age < Number(get('ageMin')))) return false;
      if (get('ageMax') && (age === null || age > Number(get('ageMax')))) return false;
      if (q) {
        const hay = [m.member_code, m.first_name, m.last_name, m.phone, m.email, m.guardian_name, m.guardian_phone].join(' ').toLowerCase();
        if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    const sort = get('tri') || 'recent';
    return list.sort((a, b) =>
      sort === 'name'
        ? `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`, locale)
        : sort === 'age'
          ? (b.birth_date ?? '').localeCompare(a.birth_date ?? '')
          : (b.submitted_at ?? b.created_at).localeCompare(a.submitted_at ?? a.created_at),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, params, locale]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const page = Math.min(pages, Math.max(1, Number(get('page')) || 1));
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const hasFilters = ['q', 'statut', 'categorie', 'sexe', 'ageMin', 'ageMax'].some((k) => get(k));

  async function run(kind: string, fn: () => Promise<void>) {
    setBusy(kind);
    try {
      await fn();
      toast.success(t('admin.members.exportDone'));
    } catch (e) {
      toast.error(t(errorKey(e)));
    } finally {
      setBusy(null);
    }
  }
  const sheet = () => membersSheet(filtered, dict, locale);

  return (
    <div className="space-y-4">
      {/* Barre de filtres : une seule ligne au-dessus des résultats */}
      <div className="rounded-4xl border bg-card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative min-w-[14rem] flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" value={get('q')} onChange={(e) => set('q', e.target.value)} placeholder={t('admin.members.searchPlaceholder')} aria-label={t('common.search')} className="ps-9" />
          </div>
          <NativeSelect aria-label={t('admin.members.columns.status')} value={get('statut')} onChange={(e) => set('statut', e.target.value)} className="w-auto">
            <option value="">{t('admin.members.columns.status')} : {t('common.all')}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
          </NativeSelect>
          <NativeSelect aria-label={t('admin.members.columns.category')} value={get('categorie')} onChange={(e) => set('categorie', e.target.value)} className="w-auto">
            <option value="">{t('admin.members.columns.category')} : {t('common.allFem')}</option>
            {categories.map((c) => <option key={c.code} value={c.code}>{categoryLabel(c.code, locale)}</option>)}
          </NativeSelect>
          <NativeSelect aria-label={t('sex.label')} value={get('sexe')} onChange={(e) => set('sexe', e.target.value)} className="w-auto">
            <option value="">{t('sex.label')} : {t('common.all')}</option>
            <option value="M">{t('sex.M')}</option>
            <option value="F">{t('sex.F')}</option>
          </NativeSelect>
          <Input type="number" min={0} max={99} inputMode="numeric" value={get('ageMin')} onChange={(e) => set('ageMin', e.target.value)} placeholder={t('admin.members.ageMin')} aria-label={t('admin.members.ageMin')} className="w-32" />
          <Input type="number" min={0} max={99} inputMode="numeric" value={get('ageMax')} onChange={(e) => set('ageMax', e.target.value)} placeholder={t('admin.members.ageMax')} aria-label={t('admin.members.ageMax')} className="w-32" />
          <NativeSelect aria-label={t('admin.members.sort')} value={get('tri') || 'recent'} onChange={(e) => set('tri', e.target.value === 'recent' ? '' : e.target.value)} className="w-auto">
            <option value="recent">{t('admin.members.sortRecent')}</option>
            <option value="name">{t('admin.members.sortName')}</option>
            <option value="age">{t('admin.members.sortAge')}</option>
          </NativeSelect>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => setParams(showDeleted ? { archives: '1' } : {}, { replace: true })}>
              <X /> {t('common.clear')}
            </Button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t pt-3">
          <p className="text-sm font-semibold" aria-live="polite">{t('common.results', { count: filtered.length })}</p>
          <div className="flex items-center gap-2">
            <Switch id="arch" checked={showDeleted} onCheckedChange={(v) => set('archives', v ? '1' : '')} />
            <Label htmlFor="arch" className="text-sm">{t('admin.members.showDeleted')}</Label>
          </div>
          <div className="ms-auto flex flex-wrap gap-2">
            <Button size="sm" variant="outline" loading={busy === 'xlsx'} disabled={!filtered.length || !!busy} onClick={() => run('xlsx', () => downloadXLSX([sheet()], `HANVB-membres-${today()}.xlsx`))}>
              <FileSpreadsheet /> {t('admin.members.exportXlsx')}
            </Button>
            <Button size="sm" variant="outline" loading={busy === 'csv'} disabled={!filtered.length || !!busy} onClick={() => run('csv', () => downloadCSV(sheet(), `HANVB-membres-${today()}.csv`))}>
              <FileText /> {t('admin.members.exportCsv')}
            </Button>
            <Button
              size="sm"
              loading={busy === 'zip'}
              disabled={!filtered.length || !!busy}
              onClick={() =>
                run('zip', async () => {
                  const id = toast.loading(t('admin.members.exporting', { progress: '' }));
                  try {
                    const blob = await seasonZip(filtered, dict, locale, (d, n) => toast.loading(t('admin.members.exporting', { progress: `${d}/${n}` }), { id }));
                    downloadBlob(blob, `HANVB-saison-${today()}.zip`);
                  } finally {
                    toast.dismiss(id);
                  }
                })
              }
            >
              <FileArchive /> {t('admin.members.exportSeason')}
            </Button>
            <div className="flex rounded-full border p-0.5" role="group" aria-label={t('common.view')}>
              <Button size="icon-sm" variant={view === 'table' ? 'secondary' : 'ghost'} aria-pressed={view === 'table'} aria-label={t('admin.members.table')} onClick={() => setView('table')}><Rows3 /></Button>
              <Button size="icon-sm" variant={view === 'cards' ? 'secondary' : 'ghost'} aria-pressed={view === 'cards'} aria-label={t('admin.members.cards')} onClick={() => setView('cards')}><LayoutGrid /></Button>
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <p className="rounded-3xl border border-destructive/40 p-4 text-destructive">{t(errorKey(error))}</p>
      ) : isLoading ? (
        <div className="space-y-2">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14 rounded-2xl" />)}</div>
      ) : rows.length === 0 ? (
        <p className="rounded-4xl border bg-card p-10 text-center text-muted-foreground">{t('common.empty')}</p>
      ) : view === 'table' ? (
        <div className="overflow-x-auto rounded-4xl border bg-card">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-muted/60 text-start text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                {(['code', 'name', 'category', 'sex', 'age', 'submitted', 'status'] as const).map((c) => (
                  <th key={c} scope="col" className="px-4 py-3 text-start font-semibold">{t(`admin.members.columns.${c}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((m) => (
                <tr key={m.id} className={cn('hover:bg-muted/40', m.status === 'pending' && 'bg-hn-mint/30 dark:bg-hn-vivid/5')}>
                  <td className="px-4 py-2.5 font-mono text-xs" dir="ltr">{m.member_code}</td>
                  <td className="px-4 py-2.5">
                    <Link to={`/admin/membres/${m.id}`} className="flex items-center gap-3 font-semibold hover:text-primary dark:hover:text-accent">
                      <MemberAvatar memberId={m.id} className="h-8 w-8" />
                      <span>
                        {m.last_name} {m.first_name}
                        {m.registration_type === 'renewal' && <span className="ms-2 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">{t('register.regTypes.renewal')}</span>}
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">{categoryLabel(m.category, locale, m.sex)}</td>
                  <td className="px-4 py-2.5">{m.sex ? t(`sex.${m.sex}`) : '—'}</td>
                  <td className="px-4 py-2.5 tabular-nums">{m.birth_date ? ageAt(m.birth_date) : '—'}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{m.submitted_at ? fmtDate(m.submitted_at) : '—'}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={m.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((m) => <MemberTile key={m.id} m={m} />)}
        </ul>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3" aria-label="Pagination">
          <Button size="icon-sm" variant="outline" disabled={page <= 1} onClick={() => set('page', String(page - 1))} aria-label={t('common.previous')}><ChevronLeft className="flip-rtl" /></Button>
          <span className="text-sm">{t('common.page', { page, total: pages })}</span>
          <Button size="icon-sm" variant="outline" disabled={page >= pages} onClick={() => set('page', String(page + 1))} aria-label={t('common.next')}><ChevronRight className="flip-rtl" /></Button>
        </nav>
      )}
    </div>
  );
}

function MemberTile({ m }: { m: Member }) {
  const { t, locale } = useI18n();
  return (
    <li>
      <Link to={`/admin/membres/${m.id}`} className="flex gap-4 rounded-4xl border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-glow">
        <MemberAvatar memberId={m.id} className="h-16 w-16 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{m.last_name} {m.first_name}</p>
          {m.registration_type === 'renewal' && <p className="text-xs font-semibold text-accent">{t('register.regTypes.renewal')}</p>}
          <p className="text-xs text-muted-foreground"><span dir="ltr">{m.member_code}</span></p>
          <p className="mt-1 text-sm">{categoryLabel(m.category, locale, m.sex)}{m.birth_date ? ` · ${t('common.age', { count: ageAt(m.birth_date) })}` : ''}</p>
          <StatusBadge status={m.status} className="mt-2" />
        </div>
      </Link>
    </li>
  );
}
