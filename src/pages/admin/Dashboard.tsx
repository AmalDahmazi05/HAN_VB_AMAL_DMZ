import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Mail, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { categories } from '@/config/club';
import { useTheme } from '@/hooks/useTheme';
import { supabase } from '@/lib/supabase';
import { fetchAllMembers } from '@/lib/adminData';
import { categoryLabel } from '@/lib/age';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { cn } from '@/lib/utils';

/** Couleurs validées (outil dataviz) : clair / sombre. */
const SERIES = { light: { main: '#1FA35C', M: '#1FA35C', F: '#6B5BD6' }, dark: { main: '#2DB36A', M: '#2DB36A', F: '#8C7CEB' } };

function Tile({ label, value, Icon, highlight, children }: { label: string; value: number | string; Icon: typeof Users; highlight?: boolean; children?: React.ReactNode }) {
  return (
    <div className={cn('rounded-4xl border p-5 shadow-sm', highlight ? 'section-deep border-transparent' : 'bg-card')}>
      <div className={cn('flex items-center gap-2 text-sm font-semibold', highlight ? 'text-white/80' : 'text-muted-foreground')}>
        <Icon className={cn('h-4 w-4', highlight && 'text-hn-vivid')} aria-hidden /> {label}
      </div>
      <p className="mt-2 font-display text-5xl tabular-nums" style={{ fontFamily: '"Big Shoulders Display", sans-serif' }}>{value}</p>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const { t, locale, fmtDate } = useI18n();
  const { theme } = useTheme();
  const c = SERIES[theme];
  const { data: members, isLoading } = useQuery({ queryKey: ['admin-members', false], queryFn: () => fetchAllMembers(false) });
  const { data: unread = 0 } = useQuery({
    queryKey: ['admin-unread-messages'],
    queryFn: async () => {
      const { count } = await supabase.from('contact_messages').select('id', { count: 'exact', head: true }).is('handled_at', null).is('deleted_at', null);
      return count ?? 0;
    },
  });

  if (isLoading || !members) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36 rounded-4xl" />)}</div>;

  const active = members.filter((m) => m.status !== 'draft');
  const count = (s: string) => members.filter((m) => m.status === s).length;
  const byCat = categories.map((cat) => ({ name: categoryLabel(cat.code, locale), value: active.filter((m) => m.category === cat.code).length }));
  const men = active.filter((m) => m.sex === 'M').length;
  const women = active.filter((m) => m.sex === 'F').length;
  const total = men + women || 1;
  const latest = [...active].sort((a, b) => (b.submitted_at ?? b.created_at).localeCompare(a.submitted_at ?? a.created_at)).slice(0, 8);
  const axis = theme === 'dark' ? '#9fb3a8' : '#4b5d53';

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label={t('admin.dashboard.pending')} value={count('pending')} Icon={Clock} highlight>
          <Button asChild size="sm" variant="vivid" className="mt-3"><Link to="/admin/membres?statut=pending">{t('admin.dashboard.pendingCta')} <ArrowRight className="flip-rtl" /></Link></Button>
        </Tile>
        <Tile label={t('admin.dashboard.totalMembers')} value={active.length} Icon={Users} />
        <Tile label={t('admin.dashboard.validated')} value={count('validated')} Icon={CheckCircle2} />
        <Tile label={t('admin.dashboard.incomplete')} value={count('incomplete')} Icon={AlertTriangle}>
          {unread > 0 && <Link to="/admin/messages" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary dark:text-accent"><Mail className="h-4 w-4" /> {unread} {t('admin.dashboard.unreadMessages').toLowerCase()}</Link>}
        </Tile>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-4xl border bg-card p-5" aria-labelledby="chart-cat">
          <h2 id="chart-cat" className="mb-4 font-bold">{t('admin.dashboard.byCategory')}</h2>
          <div className="h-64" role="img" aria-label={byCat.map((b) => `${b.name} : ${b.value}`).join(', ')}>
            <ResponsiveContainer>
              <BarChart data={byCat} margin={{ top: 20, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={axis} strokeOpacity={0.15} />
                <XAxis dataKey="name" tick={{ fill: axis, fontSize: 11 }} tickLine={false} axisLine={false} interval={0} reversed={locale === 'ar'} />
                <YAxis allowDecimals={false} tick={{ fill: axis, fontSize: 11 }} tickLine={false} axisLine={false} orientation={locale === 'ar' ? 'right' : 'left'} />
                <Tooltip cursor={{ fill: axis, fillOpacity: 0.08 }} contentStyle={{ borderRadius: 16, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', color: 'hsl(var(--popover-foreground))' }} />
                <Bar dataKey="value" name={t('admin.dashboard.totalMembers')} fill={c.main} radius={[4, 4, 0, 0]} maxBarSize={44}>
                  <LabelList dataKey="value" position="top" fill={axis} fontSize={12} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-4xl border bg-card p-5" aria-labelledby="chart-sex">
          <h2 id="chart-sex" className="mb-4 font-bold">{t('admin.dashboard.bySex')}</h2>
          {/* Barre 100 % : 2 valeurs → plus lisible qu'un anneau ; légende + étiquettes directes */}
          <div className="flex h-10 w-full gap-[2px] overflow-hidden rounded-xl" role="img" aria-label={`${t('sex.M')} ${men}, ${t('sex.F')} ${women}`}>
            {men > 0 && <div title={`${t('sex.M')} : ${men}`} style={{ width: `${(men / total) * 100}%`, background: c.M }} className="rounded-s-xl" />}
            {women > 0 && <div title={`${t('sex.F')} : ${women}`} style={{ width: `${(women / total) * 100}%`, background: c.F }} className="rounded-e-xl" />}
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3">
            {([['M', men], ['F', women]] as const).map(([k, n]) => (
              <div key={k} className="rounded-3xl bg-muted/60 p-4">
                <dt className="flex items-center gap-2 text-sm font-semibold"><span className="h-3 w-3 rounded" style={{ background: c[k] }} aria-hidden />{t(`sex.${k}`)}</dt>
                <dd className="mt-1 font-display text-4xl tabular-nums">{n}<span className="ms-2 text-base text-muted-foreground">{Math.round((n / total) * 100)}%</span></dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="rounded-4xl border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">{t('admin.dashboard.latest')}</h2>
          <Link to="/admin/membres" className="text-sm font-semibold text-primary dark:text-accent">{t('common.seeAll')}</Link>
        </div>
        {latest.length === 0 ? <p className="text-muted-foreground">{t('common.empty')}</p> : (
          <ul className="divide-y">
            {latest.map((m) => (
              <li key={m.id}>
                <Link to={`/admin/membres/${m.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:bg-muted/40">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{m.last_name} {m.first_name}</span>
                    <span className="text-xs text-muted-foreground"><span dir="ltr">{m.member_code}</span> · {categoryLabel(m.category, locale, m.sex)}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">{fmtDate(m.submitted_at ?? m.created_at)}</span>
                  <StatusBadge status={m.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
