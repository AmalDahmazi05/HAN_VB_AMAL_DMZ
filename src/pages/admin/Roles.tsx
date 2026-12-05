import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Search, ShieldCheck, Whistle } from 'lucide-react';
import { useI18n } from '@/i18n';
import { categories } from '@/config/club';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { categoryLabel } from '@/lib/age';
import { cn } from '@/lib/utils';
import type { AppRole, Profile } from '@/types/db';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';

interface Row extends Profile {
  roles: Set<AppRole>;
  cats: Set<string>;
}

/** Gestion des rôles (entraîneur / administrateur) et des catégories confiées aux entraîneurs. */
export default function Roles() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['admin-roles'],
    queryFn: async () => {
      const [p, r, c] = await Promise.all([
        supabase.from('profiles').select('*').order('full_name').limit(2000),
        supabase.from('user_roles').select('user_id, role'),
        supabase.from('coach_categories').select('coach_id, category'),
      ]);
      if (p.error) throw p.error;
      return (p.data as Profile[]).map<Row>((x) => ({
        ...x,
        roles: new Set((r.data ?? []).filter((y) => y.user_id === x.id).map((y) => y.role as AppRole)),
        cats: new Set((c.data ?? []).filter((y) => y.coach_id === x.id).map((y) => y.category)),
      }));
    },
  });

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const rows = data ?? [];
    // Sans recherche : on montre d'abord le staff
    if (!s) return rows.filter((r) => r.roles.has('coach') || r.roles.has('admin'));
    return rows.filter((r) => `${r.full_name ?? ''} ${r.email ?? ''}`.toLowerCase().includes(s)).slice(0, 50);
  }, [data, q]);

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-roles'] });

  async function setRole(r: Row, role: AppRole, on: boolean) {
    if (role === 'admin' && !on && r.id === user?.id) return void toast.error(t('admin.roles.selfAdminWarning'));
    const res = on
      ? await supabase.from('user_roles').insert({ user_id: r.id, role })
      : await supabase.from('user_roles').delete().eq('user_id', r.id).eq('role', role);
    if (res.error) return void toast.error(t(errorKey(res.error)));
    toast.success(t('admin.roles.updated'));
    refresh();
  }

  async function setCat(r: Row, cat: string, on: boolean) {
    const res = on
      ? await supabase.from('coach_categories').insert({ coach_id: r.id, category: cat })
      : await supabase.from('coach_categories').delete().eq('coach_id', r.id).eq('category', cat);
    if (res.error) return void toast.error(t(errorKey(res.error)));
    refresh();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-4xl border bg-card p-4">
        <p className="mb-3 text-sm text-muted-foreground">{t('admin.roles.intro')}</p>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('admin.roles.searchUser')} aria-label={t('admin.roles.searchUser')} className="ps-9" />
        </div>
      </div>
      {isLoading ? (
        <Skeleton className="h-40 rounded-4xl" />
      ) : !list.length ? (
        <p className="rounded-4xl border bg-card p-10 text-center text-muted-foreground">{t('common.empty')}</p>
      ) : (
        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.id} className="rounded-4xl border bg-card p-5">
              <div className="flex flex-wrap items-center gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{r.full_name || '—'}</p>
                  <p className="text-sm text-muted-foreground" dir="ltr">{r.email}</p>
                </div>
                {(['coach', 'admin'] as const).map((role) => (
                  <label key={role} className="flex items-center gap-2 text-sm font-semibold">
                    {role === 'admin' ? <ShieldCheck className="h-4 w-4 text-primary dark:text-accent" /> : <Whistle className="h-4 w-4 text-primary dark:text-accent" />}
                    {t(`admin.roles.${role}`)}
                    <Switch checked={r.roles.has(role)} disabled={role === 'admin' && r.id === user?.id} onCheckedChange={(v) => setRole(r, role, v)} />
                  </label>
                ))}
              </div>
              {r.roles.has('coach') && (
                <fieldset className="mt-4 border-t pt-3">
                  <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('admin.roles.coachCategories')}</legend>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((c) => {
                      const on = r.cats.has(c.code);
                      return (
                        <button
                          key={c.code}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setCat(r, c.code, !on)}
                          className={cn('rounded-full border px-3 py-1 text-sm font-semibold transition', on ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}
                        >
                          {categoryLabel(c.code, locale)}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
