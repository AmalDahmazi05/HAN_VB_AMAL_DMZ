/**
 * PLANNING & PRÉSENCES
 * • Vide au départ : seuls entraîneurs et admins créent les séances.
 * • Membres : calendrier mois / semaine / liste de leurs catégories, réponse Présent / Absent.
 * • Entraîneur / admin : création (récurrence hebdomadaire), modification, annulation,
 *   appel (Présent / Absent / Retard / Excusé), statistiques et export CSV / Excel.
 * La visibilité est appliquée par RLS (catégories du compte / de l'entraîneur).
 */
import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  addDays, addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek,
} from 'date-fns';
import { arMA, fr as frLocale } from 'date-fns/locale';
import { BarChart3, CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, Clock, FileSpreadsheet, List, MapPin, Pencil, Plus, Rows3, XCircle } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { categories, locations, OTHER_LOCATION } from '@/config/club';
import { useAuth } from '@/hooks/useAuth';
import { useMyMembers } from '@/hooks/useMembers';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { categoryLabel } from '@/lib/age';
import { downloadCSV, downloadXLSX, today, type Sheet } from '@/lib/export';
import { cn } from '@/lib/utils';
import type { AttendanceStat, AttendanceStatus, Member, RsvpResponse, SessionType, TrainingSession } from '@/types/db';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { MemberAvatar } from '@/components/MemberAvatar';

const TYPE_STYLE: Record<SessionType, string> = {
  training: 'bg-hn-deep text-white',
  match: 'bg-hn-vivid text-hn-ink',
  tournament: 'bg-amber-400 text-hn-ink',
  meeting: 'bg-slate-700 text-white',
};

type View = 'month' | 'week' | 'list';

function useSessions(from: Date, to: Date, category: string) {
  return useQuery({
    queryKey: ['sessions', from.toISOString(), to.toISOString(), category],
    queryFn: async () => {
      let q = supabase.from('training_sessions').select('*').is('deleted_at', null).gte('starts_at', from.toISOString()).lt('starts_at', to.toISOString()).order('starts_at');
      if (category) q = q.or(`category.eq.${category},category.is.null`);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as TrainingSession[];
    },
  });
}

export function locationName(s: Pick<TrainingSession, 'location_key' | 'location_other'>, pick: (b: { fr: string; ar: string }) => string) {
  if (s.location_key === OTHER_LOCATION) return s.location_other ?? '';
  const l = locations.find((x) => x.key === s.location_key);
  return l ? pick(l.name) : s.location_key;
}

export default function Planning() {
  const { t, locale, dir } = useI18n();
  const { isStaff, isAdmin, coachCategories } = useAuth();
  const [view, setView] = useState<View>('list');
  const [cursor, setCursor] = useState(new Date());
  const [category, setCategory] = useState('');
  const [open, setOpen] = useState<TrainingSession | null>(null);
  const [editing, setEditing] = useState<TrainingSession | 'new' | null>(null);
  const dfLocale = locale === 'ar' ? arMA : frLocale;

  const range = useMemo(() => {
    if (view === 'month') return { from: startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }), to: addDays(endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }), 1) };
    if (view === 'week') return { from: startOfWeek(cursor, { weekStartsOn: 1 }), to: addDays(endOfWeek(cursor, { weekStartsOn: 1 }), 1) };
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    return { from, to: addMonths(from, 3) };
  }, [view, cursor]);
  const { data: sessions = [], isLoading } = useSessions(range.from, range.to, category);

  const catOptions = isAdmin ? categories.map((c) => c.code) : isStaff ? coachCategories : [];
  const move = (d: 1 | -1) => setCursor((c) => (view === 'month' ? addMonths(c, d) : addWeeks(c, d)));
  const periodLabel = view === 'month' ? format(cursor, 'LLLL yyyy', { locale: dfLocale }) : view === 'week' ? `${format(range.from, 'd MMM', { locale: dfLocale })} – ${format(addDays(range.to, -1), 'd MMM yyyy', { locale: dfLocale })}` : '';

  return (
    <PageShell
      eyebrow={t('nav.planning')}
      title={t('planning.title')}
      subtitle={t('planning.subtitle')}
      actions={isStaff && <Button variant="vivid" onClick={() => setEditing('new')}><Plus /> {t('planning.newSession')}</Button>}
    >
      <Tabs defaultValue="calendar" dir={dir}>
        {isStaff && (
          <TabsList className="mb-2">
            <TabsTrigger value="calendar"><CalendarDays className="h-4 w-4" /> {t('planning.title')}</TabsTrigger>
            <TabsTrigger value="stats"><BarChart3 className="h-4 w-4" /> {t('planning.stats')}</TabsTrigger>
          </TabsList>
        )}
        <TabsContent value="calendar" className={isStaff ? undefined : 'mt-0'}>
          <div className="rounded-5xl border bg-card p-4 shadow-xl sm:p-6">
            {/* Barre d'outils */}
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <div role="group" aria-label={t('planning.title')} className="inline-flex rounded-full bg-muted p-1">
                {([['month', CalendarDays, 'planning.month'], ['week', Rows3, 'planning.week'], ['list', List, 'planning.list']] as const).map(([v, Icon, k]) => (
                  <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn('inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold', view === v ? 'bg-card shadow' : 'text-muted-foreground')}>
                    <Icon className="h-4 w-4" /> {t(k as TKey)}
                  </button>
                ))}
              </div>
              {view !== 'list' && (
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => move(-1)} aria-label={t('common.previous')}><ChevronLeft className="flip-rtl" /></Button>
                  <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>{t('planning.today')}</Button>
                  <Button variant="ghost" size="icon-sm" onClick={() => move(1)} aria-label={t('common.next')}><ChevronRight className="flip-rtl" /></Button>
                  <span className="ms-2 font-display text-2xl capitalize">{periodLabel}</span>
                </div>
              )}
              {catOptions.length > 0 && (
                <div className="ms-auto w-full sm:w-56">
                  <NativeSelect aria-label={t('planning.category')} value={category} onChange={(e) => setCategory(e.target.value)} className="h-10">
                    <option value="">{t('common.allFem')}</option>
                    {catOptions.map((c) => <option key={c} value={c}>{categoryLabel(c, locale)}</option>)}
                  </NativeSelect>
                </div>
              )}
            </div>

            {isLoading ? (
              <Skeleton className="h-96" />
            ) : view === 'list' ? (
              <ListView sessions={sessions} onOpen={setOpen} />
            ) : (
              <GridView view={view} from={range.from} to={range.to} cursor={cursor} sessions={sessions} onOpen={setOpen} dfLocale={dfLocale} />
            )}
          </div>
        </TabsContent>
        {isStaff && (
          <TabsContent value="stats">
            <StatsPanel catOptions={catOptions} />
          </TabsContent>
        )}
      </Tabs>

      {open && <SessionDialog session={open} onClose={() => setOpen(null)} onEdit={(s) => { setOpen(null); setEditing(s); }} />}
      {editing && <SessionForm session={editing === 'new' ? null : editing} catOptions={catOptions} onClose={() => setEditing(null)} />}
    </PageShell>
  );
}

// ─── Vues ────────────────────────────────────────────────────────────────────
function SessionChip({ s, onOpen, compact }: { s: TrainingSession; onOpen: (s: TrainingSession) => void; compact?: boolean }) {
  const { t } = useI18n();
  const cancelled = !!s.cancelled_at;
  return (
    <button type="button" onClick={() => onOpen(s)} className={cn('w-full truncate rounded-lg px-1.5 py-1 text-start text-[11px] font-semibold leading-tight transition hover:brightness-110', TYPE_STYLE[s.type], cancelled && 'line-through opacity-50')}>
      <span dir="ltr">{format(new Date(s.starts_at), 'HH:mm')}</span> {compact ? '' : s.title}
      <span className="sr-only">{t(`planning.types.${s.type}`)}{cancelled ? ` – ${t('planning.cancelled')}` : ''}</span>
    </button>
  );
}

function GridView({ view, from, to, cursor, sessions, onOpen, dfLocale }: { view: View; from: Date; to: Date; cursor: Date; sessions: TrainingSession[]; onOpen: (s: TrainingSession) => void; dfLocale: typeof frLocale }) {
  const days = eachDayOfInterval({ start: from, end: addDays(to, -1) });
  const now = new Date();
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[640px] grid-cols-7 gap-1.5">
        {days.slice(0, 7).map((d) => (
          <div key={'h' + d.toISOString()} className="pb-1 text-center text-xs font-bold uppercase text-muted-foreground">{format(d, 'EEE', { locale: dfLocale })}</div>
        ))}
        {days.map((d) => {
          const list = sessions.filter((s) => isSameDay(new Date(s.starts_at), d));
          const muted = view === 'month' && !isSameMonth(d, cursor);
          return (
            <div key={d.toISOString()} className={cn('rounded-2xl border p-1.5', view === 'month' ? 'min-h-[92px]' : 'min-h-[220px]', muted && 'opacity-40', isSameDay(d, now) && 'border-accent ring-2 ring-accent/30')}>
              <p className={cn('mb-1 text-xs font-bold', isSameDay(d, now) && 'text-accent')}>{format(d, 'd')}</p>
              <div className="space-y-1">{list.map((s) => <SessionChip key={s.id} s={s} onOpen={onOpen} compact={view === 'month' && list.length > 2} />)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ListView({ sessions, onOpen }: { sessions: TrainingSession[]; onOpen: (s: TrainingSession) => void }) {
  const { t, fmtDate, pick, locale } = useI18n();
  if (!sessions.length) return <p className="rounded-3xl bg-muted p-8 text-center text-muted-foreground">{t('planning.empty')}</p>;
  return (
    <ul className="space-y-3">
      {sessions.map((s) => {
        const d = new Date(s.starts_at);
        return (
          <li key={s.id}>
            <button type="button" onClick={() => onOpen(s)} className={cn('flex w-full items-center gap-4 rounded-3xl border p-3 text-start transition hover:border-accent hover:shadow-glow', s.cancelled_at && 'opacity-60')}>
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-secondary text-center leading-none">
                <span className="font-display text-3xl">{format(d, 'd')}</span>
                <span className="text-[10px] font-bold uppercase">{fmtDate(d, { month: 'short' })}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', TYPE_STYLE[s.type])}>{t(`planning.types.${s.type}`)}</span>
                  {s.cancelled_at && <Badge variant="refused">{t('planning.cancelled')}</Badge>}
                  <span className="text-xs text-muted-foreground">{s.category ? categoryLabel(s.category, locale) : t('planning.allCategories')}</span>
                </span>
                <span className={cn('mt-1 block truncate font-bold', s.cancelled_at && 'line-through')}>{s.title}</span>
                <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> <span dir="ltr">{format(d, 'HH:mm')}{s.ends_at ? '–' + format(new Date(s.ends_at), 'HH:mm') : ''}</span></span>
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {locationName(s, pick)}</span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// ─── Détail d'une séance : réponse membre, actions staff ────────────────────
function SessionDialog({ session: s, onClose, onEdit }: { session: TrainingSession; onClose: () => void; onEdit: (s: TrainingSession) => void }) {
  const { t, pick, fmtDate, locale } = useI18n();
  const { isStaff, isAdmin, coachCategories } = useAuth();
  const qc = useQueryClient();
  const { data: myMembers = [] } = useMyMembers();
  const [roll, setRoll] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelMode, setCancelMode] = useState(false);
  const canManage = isAdmin || (isStaff && !!s.category && coachCategories.includes(s.category));
  const concerned = myMembers.filter((m) => m.status === 'validated' && (!s.category || m.category === s.category));

  const rsvpQ = useQuery({
    queryKey: ['rsvp', s.id],
    queryFn: async () => {
      const { data } = await supabase.from('session_rsvps').select('member_id,response').eq('session_id', s.id);
      return (data ?? []) as { member_id: string; response: RsvpResponse }[];
    },
  });
  const answer = async (memberId: string, response: RsvpResponse) => {
    const { error } = await supabase.from('session_rsvps').upsert({ session_id: s.id, member_id: memberId, response, updated_at: new Date().toISOString() });
    if (error) return toast.error(t(errorKey(error)));
    toast.success(t('planning.answerSaved'));
    qc.invalidateQueries({ queryKey: ['rsvp', s.id] });
  };
  const cancel = async () => {
    const { error } = await supabase.from('training_sessions').update({ cancelled_at: new Date().toISOString(), cancel_reason: cancelReason || null }).eq('id', s.id);
    if (error) return toast.error(t(errorKey(error)));
    toast.success(t('planning.cancelledToast'));
    qc.invalidateQueries({ queryKey: ['sessions'] });
    onClose();
  };
  const yes = rsvpQ.data?.filter((r) => r.response === 'present').length ?? 0;
  const no = rsvpQ.data?.filter((r) => r.response === 'absent').length ?? 0;
  const past = new Date(s.starts_at) < new Date();

  if (roll) return <RollCall session={s} onClose={() => setRoll(false)} />;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <span className={cn('w-fit rounded-full px-2.5 py-0.5 text-xs font-bold', TYPE_STYLE[s.type])}>{t(`planning.types.${s.type}`)}</span>
          <DialogTitle className={cn(s.cancelled_at && 'line-through')}>{s.title}</DialogTitle>
          <DialogDescription>
            {fmtDate(s.starts_at, { weekday: 'long', day: 'numeric', month: 'long' })} · <span dir="ltr">{format(new Date(s.starts_at), 'HH:mm')}{s.ends_at ? '–' + format(new Date(s.ends_at), 'HH:mm') : ''}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 text-sm">
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-accent" /> {locationName(s, pick)}</p>
          <p>{t('planning.category')} : <strong>{s.category ? categoryLabel(s.category, locale) : t('planning.allCategories')}</strong></p>
          {s.notes && <p className="whitespace-pre-line rounded-2xl bg-muted p-3">{s.notes}</p>}
          {s.cancelled_at && <p className="rounded-2xl bg-destructive/10 p-3 font-medium text-destructive">{t('planning.cancelled')}{s.cancel_reason ? ` : ${s.cancel_reason}` : ''}</p>}
        </div>

        {!s.cancelled_at && concerned.length > 0 && (
          <div className="mt-5 space-y-2">
            <p className="text-sm font-bold">{t('planning.myAnswer')}</p>
            {concerned.map((m) => {
              const r = rsvpQ.data?.find((x) => x.member_id === m.id)?.response;
              return (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-2xl border p-2 ps-3">
                  <span className="truncate text-sm font-semibold">{m.first_name}</span>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant={r === 'present' ? 'default' : 'outline'} aria-pressed={r === 'present'} onClick={() => answer(m.id, 'present')}>{t('planning.present')}</Button>
                    <Button size="sm" variant={r === 'absent' ? 'destructive' : 'outline'} aria-pressed={r === 'absent'} onClick={() => answer(m.id, 'absent')}>{t('planning.absent')}</Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {canManage && (
          <div className="mt-5 space-y-3 border-t pt-4">
            <p className="text-sm text-muted-foreground">{t('planning.answers', { yes, no })}</p>
            {cancelMode ? (
              <div className="space-y-2">
                <Input placeholder={t('planning.cancelReason')} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} aria-label={t('planning.cancelReason')} />
                <div className="flex gap-2">
                  <Button variant="destructive" size="sm" onClick={cancel}>{t('common.confirm')}</Button>
                  <Button variant="ghost" size="sm" onClick={() => setCancelMode(false)}>{t('common.cancel')}</Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setRoll(true)} disabled={!past && new Date(s.starts_at).getTime() - Date.now() > 3 * 3600e3}><ClipboardCheck /> {t('planning.rollCall')}</Button>
                <Button size="sm" variant="outline" onClick={() => onEdit(s)}><Pencil /> {t('common.edit')}</Button>
                {!s.cancelled_at && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setCancelMode(true)}><XCircle /> {t('planning.cancelSession')}</Button>}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Appel ───────────────────────────────────────────────────────────────────
function RollCall({ session: s, onClose }: { session: TrainingSession; onClose: () => void }) {
  const { t, locale } = useI18n();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const q = useQuery({
    queryKey: ['roll', s.id],
    queryFn: async () => {
      let mq = supabase.from('members').select('id,first_name,last_name,category,sex,member_code').eq('status', 'validated').is('deleted_at', null).order('last_name');
      if (s.category) mq = mq.eq('category', s.category);
      const [m, a, r] = await Promise.all([
        mq,
        supabase.from('attendance').select('member_id,status').eq('session_id', s.id),
        supabase.from('session_rsvps').select('member_id,response').eq('session_id', s.id),
      ]);
      const existing = Object.fromEntries(((a.data ?? []) as { member_id: string; status: AttendanceStatus }[]).map((x) => [x.member_id, x.status]));
      const rsvp = Object.fromEntries(((r.data ?? []) as { member_id: string; response: RsvpResponse }[]).map((x) => [x.member_id, x.response]));
      setMarks(existing);
      return { members: (m.data ?? []) as Pick<Member, 'id' | 'first_name' | 'last_name' | 'category' | 'sex' | 'member_code'>[], rsvp };
    },
  });
  const save = async () => {
    setSaving(true);
    const rows = Object.entries(marks).map(([member_id, status]) => ({ session_id: s.id, member_id, status, marked_by: user!.id, marked_at: new Date().toISOString() }));
    const { error } = await supabase.from('attendance').upsert(rows);
    setSaving(false);
    if (error) return toast.error(t(errorKey(error)));
    toast.success(t('planning.rollSaved'));
    qc.invalidateQueries({ queryKey: ['attendance-stats'] });
    onClose();
  };
  const statuses: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];
  const color: Record<AttendanceStatus, string> = { present: 'bg-emerald-600 text-white', absent: 'bg-red-600 text-white', late: 'bg-amber-500 text-hn-ink', excused: 'bg-slate-600 text-white' };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent wide>
        <DialogHeader>
          <DialogTitle>{t('planning.rollCall')} — {s.title}</DialogTitle>
          <DialogDescription>{s.category ? categoryLabel(s.category, locale) : t('planning.allCategories')}</DialogDescription>
        </DialogHeader>
        {q.isLoading ? <Skeleton className="h-60" /> : !q.data?.members.length ? <p className="text-muted-foreground">{t('planning.noPlayers')}</p> : (
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
            {q.data.members.map((m) => (
              <li key={m.id} className="flex flex-col gap-2 rounded-2xl border p-2 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-3">
                  <MemberAvatar memberId={m.id} className="h-10 w-10" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{m.last_name} {m.first_name}</p>
                    {q.data.rsvp[m.id] && <p className="text-xs text-muted-foreground">{t('planning.myAnswer')} : {t(`planning.${q.data.rsvp[m.id]}` as TKey)}</p>}
                  </div>
                </div>
                <div role="radiogroup" aria-label={`${m.last_name} ${m.first_name}`} className="grid grid-cols-4 gap-1">
                  {statuses.map((st) => (
                    <button key={st} type="button" role="radio" aria-checked={marks[m.id] === st} onClick={() => setMarks((x) => ({ ...x, [m.id]: st }))} className={cn('min-h-9 rounded-xl px-2 text-xs font-bold transition', marks[m.id] === st ? color[st] : 'bg-muted hover:bg-muted/70')}>
                      {t(`planning.attendance.${st}`)}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button onClick={save} loading={saving} disabled={!Object.keys(marks).length}>{t('common.save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Création / modification (avec récurrence hebdomadaire) ────────────────
function SessionForm({ session, catOptions, onClose }: { session: TrainingSession | null; catOptions: string[]; onClose: () => void }) {
  const { t, pick, locale } = useI18n();
  const { user, isAdmin } = useAuth();
  const qc = useQueryClient();
  const start = session ? new Date(session.starts_at) : null;
  const [f, setF] = useState({
    title: session?.title ?? '',
    type: (session?.type ?? 'training') as SessionType,
    category: session?.category ?? (isAdmin ? '' : catOptions[0] ?? ''),
    date: start ? format(start, 'yyyy-MM-dd') : today(),
    start: start ? format(start, 'HH:mm') : '18:00',
    end: session?.ends_at ? format(new Date(session.ends_at), 'HH:mm') : '19:30',
    location_key: session?.location_key ?? locations[0].key,
    location_other: session?.location_other ?? '',
    notes: session?.notes ?? '',
    recurrence: false,
    until: '',
    series: false,
  });
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const invalid = !f.title.trim() || !f.date || !f.start || (f.location_key === OTHER_LOCATION && !f.location_other.trim()) || (!isAdmin && !f.category) || (f.recurrence && !f.until);

  const submit = async () => {
    if (invalid) return toast.error(t('validation.fixErrors'));
    setBusy(true);
    const mk = (day: string) => {
      const s = new Date(`${day}T${f.start}:00`);
      const e = f.end ? new Date(`${day}T${f.end}:00`) : null;
      return { starts_at: s.toISOString(), ends_at: e && e > s ? e.toISOString() : null };
    };
    const base = {
      title: f.title.trim(), type: f.type, category: f.category || null, location_key: f.location_key,
      location_other: f.location_key === OTHER_LOCATION ? f.location_other.trim() : null, notes: f.notes.trim() || null,
    };
    try {
      if (session) {
        if (f.series && session.recurrence_group) {
          // Modifie les séances à venir de la série (même jour de semaine, heures recalculées)
          const { data: list, error: e1 } = await supabase.from('training_sessions').select('id,starts_at').eq('recurrence_group', session.recurrence_group).gte('starts_at', session.starts_at).is('deleted_at', null);
          if (e1) throw e1;
          for (const row of (list ?? []) as { id: string; starts_at: string }[]) {
            const { error } = await supabase.from('training_sessions').update({ ...base, ...mk(format(new Date(row.starts_at), 'yyyy-MM-dd')) }).eq('id', row.id);
            if (error) throw error;
          }
        } else {
          const { error } = await supabase.from('training_sessions').update({ ...base, ...mk(f.date) }).eq('id', session.id);
          if (error) throw error;
        }
        toast.success(t('planning.updated'));
      } else {
        const days: string[] = [f.date];
        if (f.recurrence && f.until) {
          let d = addWeeks(new Date(f.date + 'T00:00:00'), 1);
          const end = new Date(f.until + 'T23:59:59');
          while (d <= end && days.length < 60) {
            days.push(format(d, 'yyyy-MM-dd'));
            d = addWeeks(d, 1);
          }
        }
        const group = days.length > 1 ? crypto.randomUUID() : null;
        const rows = days.map((d) => ({ ...base, ...mk(d), recurrence_group: group, created_by: user!.id }));
        const { error } = await supabase.from('training_sessions').insert(rows);
        if (error) throw error;
        toast.success(rows.length > 1 ? t('planning.createdMany', { count: rows.length }) : t('planning.created'));
      }
      qc.invalidateQueries({ queryKey: ['sessions'] });
      onClose();
    } catch (e) {
      toast.error(t(errorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent wide>
        <DialogHeader><DialogTitle>{session ? t('planning.editSession') : t('planning.newSession')}</DialogTitle></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('planning.titleField')} htmlFor="s-title" required className="sm:col-span-2"><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
          <Field label={t('planning.type')} htmlFor="s-type" required>
            <NativeSelect value={f.type} onChange={(e) => set('type', e.target.value as SessionType)}>
              {(['training', 'match', 'tournament', 'meeting'] as const).map((x) => <option key={x} value={x}>{t(`planning.types.${x}`)}</option>)}
            </NativeSelect>
          </Field>
          <Field label={t('planning.category')} htmlFor="s-cat" required={!isAdmin}>
            <NativeSelect value={f.category} onChange={(e) => set('category', e.target.value)}>
              {isAdmin && <option value="">{t('planning.allCategories')}</option>}
              {catOptions.map((c) => <option key={c} value={c}>{categoryLabel(c, locale)}</option>)}
            </NativeSelect>
          </Field>
          <Field label={t('planning.date')} htmlFor="s-date" required><Input type="date" value={f.date} onChange={(e) => set('date', e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('planning.start')} htmlFor="s-start" required><Input type="time" value={f.start} onChange={(e) => set('start', e.target.value)} /></Field>
            <Field label={t('planning.end')} htmlFor="s-end"><Input type="time" value={f.end} onChange={(e) => set('end', e.target.value)} /></Field>
          </div>
          <Field label={t('planning.location')} htmlFor="s-loc" required>
            <NativeSelect value={f.location_key} onChange={(e) => set('location_key', e.target.value)}>
              {locations.map((l) => <option key={l.key} value={l.key}>{pick(l.name)}</option>)}
              <option value={OTHER_LOCATION}>{t('planning.otherLocation')}</option>
            </NativeSelect>
          </Field>
          {f.location_key === OTHER_LOCATION && (
            <Field label={t('planning.otherLocationName')} htmlFor="s-other" required><Input value={f.location_other} onChange={(e) => set('location_other', e.target.value)} /></Field>
          )}
          <Field label={t('planning.notes')} htmlFor="s-notes" className="sm:col-span-2"><Textarea rows={3} value={f.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
          {!session && (
            <div className="flex flex-wrap items-end gap-4 rounded-3xl bg-secondary/60 p-4 sm:col-span-2">
              <label className="flex items-center gap-2 font-semibold"><Checkbox checked={f.recurrence} onCheckedChange={(c) => set('recurrence', !!c)} /> {t('planning.recurrence')}</label>
              {f.recurrence && <Field label={t('planning.until')} htmlFor="s-until" required className="min-w-48"><Input type="date" min={f.date} value={f.until} onChange={(e) => set('until', e.target.value)} /></Field>}
            </div>
          )}
          {session?.recurrence_group && (
            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><Checkbox checked={f.series} onCheckedChange={(c) => set('series', !!c)} /> {t('planning.applyToSeries')}</label>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button onClick={submit} loading={busy} disabled={invalid}>{t('common.save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Statistiques de présence ────────────────────────────────────────────────
function StatsPanel({ catOptions }: { catOptions: string[] }) {
  const { t, locale } = useI18n();
  const [cat, setCat] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { data = [], isLoading } = useQuery({
    queryKey: ['attendance-stats', cat, from, to],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('attendance_stats', { _category: cat || null, _from: from || null, _to: to || null });
      if (error) throw error;
      return (data ?? []) as AttendanceStat[];
    },
  });
  const byCat = useMemo(() => {
    const m = new Map<string, { sessions: number; ok: number; players: number }>();
    data.forEach((r) => {
      const x = m.get(r.category) ?? { sessions: 0, ok: 0, players: 0 };
      x.sessions += Number(r.sessions);
      x.ok += Number(r.present) + Number(r.late);
      x.players += 1;
      m.set(r.category, x);
    });
    return [...m.entries()].map(([c, v]) => ({ category: c, ...v, rate: v.sessions ? Math.round((1000 * v.ok) / v.sessions) / 10 : null }));
  }, [data]);

  const sheet = (): Sheet => ({
    name: t('planning.byPlayer'),
    headers: [t('admin.members.columns.code'), t('register.lastName'), t('register.firstName'), t('planning.category'), t('planning.sessionsCount'), t('planning.attendance.present'), t('planning.attendance.late'), t('planning.attendance.excused'), t('planning.attendance.absent'), t('planning.rate') + ' (%)'],
    rows: data.map((r) => [r.member_code, r.last_name, r.first_name, categoryLabel(r.category, locale), Number(r.sessions), Number(r.present), Number(r.late), Number(r.excused), Number(r.absent), r.rate == null ? null : Number(r.rate)]),
  });
  const catSheet = (): Sheet => ({
    name: t('planning.byCategory'),
    headers: [t('planning.category'), t('admin.dashboard.totalMembers'), t('planning.sessionsCount'), t('planning.rate') + ' (%)'],
    rows: byCat.map((c) => [categoryLabel(c.category, locale), c.players, c.sessions, c.rate]),
  });

  return (
    <div className="rounded-5xl border bg-card p-4 shadow-xl sm:p-6">
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <Field label={t('planning.category')} htmlFor="st-cat" className="w-full sm:w-52">
          <NativeSelect value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">{t('common.allFem')}</option>
            {catOptions.map((c) => <option key={c} value={c}>{categoryLabel(c, locale)}</option>)}
          </NativeSelect>
        </Field>
        <Field label={t('planning.start')} htmlFor="st-from" className="w-40"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={t('planning.end')} htmlFor="st-to" className="w-40"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <div className="ms-auto flex gap-2">
          <Button variant="outline" size="sm" disabled={!data.length} onClick={() => downloadCSV(sheet(), `HANVB-presences-${today()}`)}><FileSpreadsheet /> {t('planning.exportCsv')}</Button>
          <Button size="sm" disabled={!data.length} onClick={() => downloadXLSX([sheet(), catSheet()], `HANVB-presences-${today()}`)}><FileSpreadsheet /> {t('planning.exportXlsx')}</Button>
        </div>
      </div>
      {isLoading ? <Skeleton className="h-64" /> : !data.length ? <p className="rounded-3xl bg-muted p-8 text-center text-muted-foreground">{t('common.empty')}</p> : (
        <>
          <h3 className="mb-3 font-bold">{t('planning.byCategory')}</h3>
          <ul className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {byCat.map((c) => (
              <li key={c.category} className="rounded-3xl bg-secondary/60 p-4">
                <p className="font-semibold">{categoryLabel(c.category, locale)}</p>
                <p className="font-display text-4xl text-primary dark:text-accent">{c.rate ?? '—'}%</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-accent" style={{ width: `${c.rate ?? 0}%` }} /></div>
              </li>
            ))}
          </ul>
          <h3 className="mb-3 font-bold">{t('planning.byPlayer')}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-start text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-2 text-start">{t('planning.forPlayer')}</th>
                  <th className="p-2">{t('planning.sessionsCount')}</th>
                  {(['present', 'late', 'excused', 'absent'] as const).map((s) => <th key={s} className="p-2">{t(`planning.attendance.${s}`)}</th>)}
                  <th className="p-2">{t('planning.rate')}</th>
                </tr>
              </thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.member_id} className="border-t">
                    <td className="p-2 font-semibold">{r.last_name} {r.first_name}<span className="block text-xs font-normal text-muted-foreground">{categoryLabel(r.category, locale)}</span></td>
                    <td className="p-2 text-center">{r.sessions}</td>
                    <td className="p-2 text-center">{r.present}</td>
                    <td className="p-2 text-center">{r.late}</td>
                    <td className="p-2 text-center">{r.excused}</td>
                    <td className="p-2 text-center">{r.absent}</td>
                    <td className="p-2 text-center font-bold">{r.rate ?? '—'}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
