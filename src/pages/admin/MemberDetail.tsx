import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Archive, ArrowLeft, Check, CheckCircle2, Download, FileArchive, FileText, History, MessageSquareWarning, RotateCcw, Trash2, XCircle, ZoomIn, ZoomOut,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { positions } from '@/config/club';
import { useAuth } from '@/hooks/useAuth';
import { supabase, signedUrl, BUCKETS } from '@/lib/supabase';
import { fetchActiveDocuments } from '@/lib/documents';
import { memberZip, memberFolder } from '@/lib/adminData';
import { ageAt, categoryLabel, isMinor } from '@/lib/age';
import { errorKey } from '@/lib/errors';
import { cn, downloadBlob, formatBytes } from '@/lib/utils';
import { DOC_ORDER, requiredDocs, type AuditEntry, type DocType, type Member, type MemberDocument, type MemberStatus } from '@/types/db';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { StatusBadge } from '@/components/StatusBadge';
import { MemberAvatar } from '@/components/MemberAvatar';

type Decision = Extract<MemberStatus, 'validated' | 'incomplete' | 'refused'>;

/** Fiche membre côté admin : informations, visionneuse des pièces, décision, archivage, historique. */
export default function MemberDetail() {
  const { id = '' } = useParams();
  const { t, dict, locale, fmtDate } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();

  const member = useQuery({
    queryKey: ['admin-member', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('members').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data as Member | null;
    },
  });
  const docs = useQuery({ queryKey: ['admin-member-docs', id], queryFn: () => fetchActiveDocuments(id) });
  const account = useQuery({
    queryKey: ['admin-account', member.data?.account_id],
    enabled: !!member.data?.account_id,
    queryFn: async () => (await supabase.from('profiles').select('full_name,email,phone').eq('id', member.data!.account_id!).maybeSingle()).data,
  });
  const history = useQuery({
    queryKey: ['admin-member-history', id, docs.data?.length],
    queryFn: async () => {
      const ids = [id, ...(docs.data ?? []).map((d) => d.id)];
      const { data } = await supabase.from('audit_log').select('*').in('entity_id', ids).order('created_at', { ascending: false }).limit(50);
      return (data ?? []) as AuditEntry[];
    },
  });

  const [selected, setSelected] = useState<DocType | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [confirm, setConfirm] = useState<'archive' | 'delete' | null>(null);
  const [zipBusy, setZipBusy] = useState(false);

  const m = member.data;
  const docMap = new Map((docs.data ?? []).map((d) => [d.doc_type, d]));
  const minor = m?.birth_date ? isMinor(m.birth_date) : false;
  const required = m ? requiredDocs({ has_cin: m.has_cin, minor, registration_type: m.registration_type }) : [];
  const shown = DOC_ORDER.filter((d) => required.includes(d) || docMap.has(d));

  useEffect(() => {
    if (!selected && shown.length) setSelected(shown.find((d) => docMap.has(d)) ?? shown[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.join(), selected]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-member', id] });
    qc.invalidateQueries({ queryKey: ['admin-member-docs', id] });
    qc.invalidateQueries({ queryKey: ['admin-members'] });
    qc.invalidateQueries({ queryKey: ['admin-member-history'] });
  };

  if (member.isLoading) return <Skeleton className="h-96 rounded-4xl" />;
  if (!m) return <p className="rounded-4xl border bg-card p-10 text-center text-muted-foreground">{t('common.empty')}</p>;

  async function setArchived(archived: boolean) {
    const { error } = await supabase.from('members').update({ deleted_at: archived ? new Date().toISOString() : null, deleted_by: archived ? user?.id : null }).eq('id', id);
    if (error) return void toast.error(t(errorKey(error)));
    toast.success(t(archived ? 'admin.detail.archived' : 'admin.detail.restored'));
    refresh();
  }

  async function hardDelete() {
    const { data: paths, error } = await supabase.rpc('admin_hard_delete_member', { _member_id: id });
    if (error) return void toast.error(t(errorKey(error)));
    const list = (paths as string[] | null) ?? [];
    for (let i = 0; i < list.length; i += 100) await supabase.storage.from(BUCKETS.documents).remove(list.slice(i, i + 100));
    toast.success(t('admin.detail.deleted'));
    qc.invalidateQueries({ queryKey: ['admin-members'] });
    nav('/admin/membres', { replace: true });
  }

  const info: [string, React.ReactNode][] = [
    [t('register.regType'), t(`register.regTypes.${m.registration_type ?? 'new'}`)],
    [t('register.birthDate'), m.birth_date ? `${fmtDate(m.birth_date)} · ${t('common.age', { count: ageAt(m.birth_date) })}` : null],
    [t('sex.label'), m.sex ? t(`sex.${m.sex}`) : null],
    [t('register.category'), categoryLabel(m.category, locale, m.sex)],
    [t('register.height'), m.height_cm ? `${m.height_cm} cm` : null],
    [t('register.position'), positions.find((p) => p.code === m.position)?.label[locale] ?? m.position],
    [t('register.email'), m.email && <a href={`mailto:${m.email}`} className="link-underline" dir="ltr">{m.email}</a>],
    [t('register.phone'), m.phone && <a href={`tel:${m.phone}`} dir="ltr">{m.phone}</a>],
    [t('register.address'), [m.address, m.city].filter(Boolean).join(', ')],
    ['CIN', m.has_cin ? t('common.yes') : t('common.no')],
    ...(m.guardian_name
      ? ([
          [t('register.guardianName'), m.guardian_name],
          [t('register.guardianRelation'), m.guardian_relation ? (dict.register.relations as Record<string, string>)[m.guardian_relation] ?? m.guardian_relation : null],
          [t('register.guardianPhone'), m.guardian_phone && <a href={`tel:${m.guardian_phone}`} dir="ltr">{m.guardian_phone}</a>],
          [t('register.guardianCin'), m.guardian_cin],
        ] as [string, React.ReactNode][])
      : []),
    [t('admin.detail.account'), account.data ? `${account.data.full_name ?? ''} · ${account.data.email ?? ''}` : null],
    [t('admin.detail.submittedAt'), m.submitted_at && fmtDate(m.submitted_at)],
    [t('admin.detail.validatedAt'), m.validated_at && fmtDate(m.validated_at)],
  ];

  return (
    <div className="space-y-5">
      <Link to="/admin/membres" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4 flip-rtl" /> {t('admin.detail.back')}
      </Link>

      {/* En-tête + décision */}
      <header className={cn('rounded-4xl border p-5', m.status === 'pending' ? 'section-deep border-transparent' : 'bg-card')}>
        <div className="flex flex-wrap items-center gap-4">
          <MemberAvatar memberId={m.id} className="h-20 w-20 rounded-3xl" />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-extrabold">{m.last_name} {m.first_name}</h2>
            <p className="text-sm opacity-80"><span dir="ltr">{m.member_code}</span> · {t('register.category')} {categoryLabel(m.category, locale, m.sex)} · {m.season}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={m.status} />
              {m.deleted_at && <Badge variant="secondary"><Archive className="h-3 w-3" /> {t('admin.detail.archived')}</Badge>}
            </div>
            {m.status_reason && <p className="mt-2 text-sm"><strong>{t('common.reason')} :</strong> {m.status_reason}</p>}
          </div>
          {!m.deleted_at && m.status !== 'draft' && (
            <div className="flex flex-wrap gap-2">
              <Button variant="vivid" onClick={() => setDecision('validated')} disabled={m.status === 'validated'}><CheckCircle2 /> {t('admin.detail.validate')}</Button>
              <Button variant={m.status === 'pending' ? 'outline-white' : 'outline'} onClick={() => setDecision('incomplete')}><MessageSquareWarning /> {t('admin.detail.requestMore')}</Button>
              <Button variant="destructive" onClick={() => setDecision('refused')} disabled={m.status === 'refused'}><XCircle /> {t('admin.detail.refuse')}</Button>
            </div>
          )}
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        {/* Visionneuse des pièces */}
        <section className="rounded-4xl border bg-card p-4" aria-labelledby="docs-title">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 id="docs-title" className="font-bold">{t('admin.detail.documents')}</h3>
            <Button
              size="sm"
              variant="outline"
              loading={zipBusy}
              disabled={!docs.data?.length}
              onClick={async () => {
                setZipBusy(true);
                try {
                  downloadBlob(await memberZip(m, dict), `${memberFolder(m)}.zip`);
                } catch (e) {
                  toast.error(t(errorKey(e)));
                } finally {
                  setZipBusy(false);
                }
              }}
            >
              <FileArchive /> {t('admin.detail.downloadAll')}
            </Button>
          </div>
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="tablist" aria-label={t('admin.detail.documents')}>
            {shown.map((d) => {
              const doc = docMap.get(d);
              return (
                <button
                  key={d}
                  role="tab"
                  aria-selected={selected === d}
                  onClick={() => setSelected(d)}
                  className={cn(
                    'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                    selected === d ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted',
                  )}
                >
                  <DocDot doc={doc} />
                  {t(`docTypes.${d}`)}
                </button>
              );
            })}
          </div>
          {selected && <DocViewer key={docMap.get(selected)?.id ?? selected} docType={selected} doc={docMap.get(selected)} member={m} onChange={refresh} />}
        </section>

        <aside className="space-y-5">
          <section className="rounded-4xl border bg-card p-5">
            <h3 className="mb-3 font-bold">{t('profile.infos')}</h3>
            <dl className="space-y-2 text-sm">
              {info.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8rem_1fr] gap-2">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 break-words font-medium">{v || <span className="text-muted-foreground">{t('common.notSpecified')}</span>}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-4xl border bg-card p-5">
            <h3 className="mb-3 flex items-center gap-2 font-bold"><History className="h-4 w-4" /> {t('admin.detail.history')}</h3>
            <ol className="space-y-2 text-xs">
              {(history.data ?? []).map((h) => (
                <li key={h.id} className="border-s-2 border-hn-vivid/50 ps-3">
                  <span className="text-muted-foreground">{fmtDate(h.created_at, { dateStyle: 'short', timeStyle: 'short' })}</span> · <strong>{h.action}</strong> {h.entity === 'member_documents' ? `(${t('profile.documents')})` : ''}
                  {typeof h.details?.to === 'string' && <> → {t(`status.${h.details.to as MemberStatus}`)}</>}
                  {h.actor_email && <span className="block text-muted-foreground" dir="ltr">{h.actor_email}</span>}
                </li>
              ))}
              {!history.data?.length && <li className="text-muted-foreground">{t('common.empty')}</li>}
            </ol>
          </section>

          <section className="flex flex-wrap gap-2">
            {m.deleted_at ? (
              <>
                <Button variant="outline" onClick={() => setArchived(false)}><RotateCcw /> {t('admin.detail.restore')}</Button>
                <Button variant="destructive" onClick={() => setConfirm('delete')}><Trash2 /> {t('admin.detail.hardDelete')}</Button>
              </>
            ) : (
              <Button variant="outline" onClick={() => setConfirm('archive')}><Archive /> {t('admin.detail.archive')}</Button>
            )}
          </section>
        </aside>
      </div>

      <DecisionDialog member={m} decision={decision} onClose={() => setDecision(null)} onDone={refresh} />
      <ConfirmDialog
        open={confirm === 'archive'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t('admin.detail.archive')}
        onConfirm={async () => {
          await setArchived(true);
        }}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t('admin.detail.hardDelete')}
        description={t('admin.detail.hardDeleteConfirm')}
        typeToConfirm={t('admin.detail.hardDeleteWord')}
        destructive
        confirmLabel={t('admin.detail.hardDelete')}
        onConfirm={hardDelete}
      />
    </div>
  );
}

function DocDot({ doc }: { doc?: MemberDocument }) {
  const c = !doc ? 'bg-muted-foreground/40' : doc.status === 'accepted' ? 'bg-hn-vivid' : doc.status === 'rejected' ? 'bg-destructive' : 'bg-amber-500';
  return <span className={cn('h-2 w-2 rounded-full', c)} aria-hidden />;
}

/** Aperçu d'une pièce : image zoomable ou PDF intégré, téléchargement, acceptation / rejet. */
function DocViewer({ docType, doc, member, onChange }: { docType: DocType; doc?: MemberDocument; member: Member; onChange: () => void }) {
  const { t, fmtDate } = useI18n();
  const [url, setUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [note, setNote] = useState(doc?.review_note ?? '');
  const isPdf = doc?.mime_type === 'application/pdf';

  useEffect(() => {
    let alive = true;
    if (doc) signedUrl(doc.storage_path).then((u) => alive && setUrl(u)).catch(() => alive && setUrl(null));
    // URL signée courte : renouvelée avant expiration
    const timer = doc ? window.setInterval(() => signedUrl(doc.storage_path).then((u) => alive && setUrl(u)).catch(() => {}), 100_000) : 0;
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [doc]);

  if (!doc) return <div className="grid h-72 place-items-center rounded-3xl border-2 border-dashed text-muted-foreground">{t('admin.detail.noDocument')}</div>;

  async function review(status: 'accepted' | 'rejected') {
    const { error } = await supabase.from('member_documents').update({ status, review_note: note.trim() || null }).eq('id', doc!.id);
    if (error) return void toast.error(t(errorKey(error)));
    toast.success(t('common.saved'));
    onChange();
  }

  async function download() {
    try {
      const ext = doc!.file_name?.split('.').pop() ?? 'bin';
      const u = await signedUrl(doc!.storage_path, { download: `${memberFolder(member)}_${docType}.${ext}` });
      window.location.assign(u);
    } catch (e) {
      toast.error(t(errorKey(e)));
    }
  }

  return (
    <div>
      <div className="relative h-[60vh] min-h-[320px] overflow-auto rounded-3xl bg-hn-ink/90 dark:bg-black/60">
        {!url ? (
          <Skeleton className="h-full w-full" />
        ) : isPdf ? (
          <iframe src={url} title={t(`docTypes.${docType}`)} className="h-full w-full rounded-3xl bg-white" />
        ) : (
          <div className="grid min-h-full place-items-center p-4">
            <img
              src={url}
              alt={t(`docTypes.${docType}`)}
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center top' }}
              className="max-h-[56vh] max-w-full object-contain transition-transform"
            />
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!isPdf && (
          <>
            <Button size="icon-sm" variant="outline" aria-label={t('admin.detail.zoomOut')} onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}><ZoomOut /></Button>
            <span className="w-12 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
            <Button size="icon-sm" variant="outline" aria-label={t('admin.detail.zoomIn')} onClick={() => setZoom((z) => Math.min(4, z + 0.25))}><ZoomIn /></Button>
          </>
        )}
        <Button size="sm" variant="outline" onClick={download}><Download /> {t('common.download')}</Button>
        <span className="text-xs text-muted-foreground">
          <FileText className="me-1 inline h-3 w-3" />
          {doc.file_name} · {doc.size_bytes ? formatBytes(doc.size_bytes) : ''} · {fmtDate(doc.created_at)}
        </span>
        <Badge variant={doc.status === 'accepted' ? 'validated' : doc.status === 'rejected' ? 'refused' : 'pending'} className="ms-auto">{t(`docStatus.${doc.status}`)}</Badge>
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Textarea rows={1} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('common.reason')} aria-label={t('common.reason')} className="min-h-10 flex-1" maxLength={500} />
        <Button size="sm" variant="vivid" onClick={() => review('accepted')}><Check /> {t('admin.detail.docAccept')}</Button>
        <Button size="sm" variant="outline" onClick={() => review('rejected')}><XCircle /> {t('admin.detail.docReject')}</Button>
      </div>
    </div>
  );
}

/** Décision sur le dossier : motif obligatoire pour « complément » et « refus » ; e-mail au membre. */
function DecisionDialog({ member, decision, onClose, onDone }: { member: Member; decision: Decision | null; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const needsReason = decision !== 'validated';
  useEffect(() => {
    setReason('');
    setErr(false);
  }, [decision]);

  async function submit() {
    if (needsReason && !reason.trim()) return setErr(true);
    setBusy(true);
    const { error } = await supabase.from('members').update({ status: decision, status_reason: needsReason ? reason.trim() : null }).eq('id', member.id);
    setBusy(false);
    if (error) return void toast.error(t(errorKey(error)));
    toast.success(t('admin.detail.statusUpdated'));
    onDone();
    onClose();
  }

  const title = decision === 'validated' ? t('admin.detail.validate') : decision === 'incomplete' ? t('admin.detail.requestMore') : t('admin.detail.refuse');
  return (
    <Dialog open={!!decision} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{member.last_name} {member.first_name} · <span dir="ltr">{member.member_code}</span></DialogDescription>
        </DialogHeader>
        {needsReason && (
          <div>
            <Textarea
              autoFocus
              rows={4}
              value={reason}
              maxLength={1000}
              onChange={(e) => {
                setReason(e.target.value);
                setErr(false);
              }}
              placeholder={t('admin.detail.reasonPlaceholder')}
              aria-label={t('common.reason')}
              aria-invalid={err}
            />
            {err && <p className="mt-1 text-sm text-destructive" role="alert">{t('admin.detail.reasonRequired')}</p>}
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant={decision === 'refused' ? 'destructive' : 'default'} loading={busy} onClick={submit}>{t('common.confirm')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
