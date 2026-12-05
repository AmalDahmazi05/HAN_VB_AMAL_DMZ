import { useEffect, useId, useRef, useState } from 'react';
import { Camera, CheckCircle2, FileText, Loader2, RefreshCw, UploadCloud, XCircle } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { uploadRules } from '@/config/club';
import { checkFile } from '@/lib/validation';
import { prepareFile, uploadMemberDocument } from '@/lib/documents';
import { signedUrl } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { cn, formatBytes } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import type { DocType, MemberDocument } from '@/types/db';

/**
 * Dépôt d'une pièce : glisser-déposer, clic ou appareil photo (mobile),
 * aperçu, compression, envoi immédiat, remplacement.
 */
export function DocumentUploader({
  accountId,
  memberId,
  docType,
  current,
  required,
  onUploaded,
  disabled,
}: {
  accountId: string;
  memberId: string;
  docType: DocType;
  current?: MemberDocument;
  required?: boolean;
  onUploaded: (doc: MemberDocument) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'compressing' | 'uploading'>('idle');
  const [error, setError] = useState<TKey | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  // Aperçu de la pièce déjà enregistrée (URL signée de courte durée)
  useEffect(() => {
    let alive = true;
    setPreview(null);
    if (current && current.mime_type?.startsWith('image/')) {
      signedUrl(current.storage_path).then((u) => alive && setPreview(u)).catch(() => undefined);
    }
    return () => {
      alive = false;
    };
  }, [current]);

  const handle = async (file?: File | null) => {
    if (!file || disabled) return;
    setError(null);
    const typeErr = uploadRules.accept.includes(file.type) ? null : 'validation.fileType';
    if (typeErr) return setError(typeErr);
    try {
      setPhase('compressing');
      const prepared = await prepareFile(file);
      const err = checkFile(prepared);
      if (err) {
        setPhase('idle');
        return setError(err);
      }
      if (prepared.type.startsWith('image/')) setPreview(URL.createObjectURL(prepared));
      setPhase('uploading');
      const doc = await uploadMemberDocument({ accountId, memberId, docType, file: prepared });
      onUploaded(doc);
    } catch (e) {
      setError(errorKey(e));
    } finally {
      setPhase('idle');
    }
  };

  const busy = phase !== 'idle';
  const statusVariant = current ? (current.status === 'accepted' ? 'validated' : current.status === 'rejected' ? 'refused' : 'pending') : undefined;

  return (
    <div className={cn('rounded-4xl border-2 bg-card p-4 transition', error ? 'border-destructive/60' : current ? 'border-accent/40' : 'border-border')}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="flex items-center gap-2 font-semibold">
          {current ? <CheckCircle2 className="h-5 w-5 text-accent" aria-hidden /> : <FileText className="h-5 w-5 text-muted-foreground" aria-hidden />}
          {t(`docTypes.${docType}` as TKey)}
          {required && <span className="text-destructive" aria-hidden>*</span>}
        </label>
        {current && statusVariant && <Badge variant={statusVariant}>{t(`docStatus.${current.status}` as TKey)}</Badge>}
      </div>

      {current?.status === 'rejected' && current.review_note && <p className="mb-3 rounded-2xl bg-destructive/10 p-2 text-sm text-destructive">{current.review_note}</p>}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handle(e.dataTransfer.files?.[0]);
        }}
        className={cn('relative flex min-h-[132px] items-center gap-4 rounded-3xl border-2 border-dashed p-4 transition', drag ? 'border-accent bg-accent/10' : 'border-input bg-muted/40')}
      >
        {/* Aperçu */}
        <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-background ring-1 ring-border">
          {busy ? (
            <Loader2 className="h-7 w-7 animate-spin text-accent" aria-hidden />
          ) : preview ? (
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : current ? (
            <FileText className="h-9 w-9 text-accent" aria-hidden />
          ) : (
            <UploadCloud className="h-9 w-9 text-muted-foreground" aria-hidden />
          )}
        </div>

        <div className="min-w-0 flex-1 text-sm">
          {busy ? (
            <p role="status" className="font-medium">{phase === 'compressing' ? t('register.compressing') : t('register.uploading')}</p>
          ) : current ? (
            <>
              <p className="truncate font-medium" dir="ltr">{current.file_name}</p>
              {current.size_bytes && <p className="text-muted-foreground">{formatBytes(current.size_bytes)}</p>}
            </>
          ) : (
            <>
              <p className="font-medium">{t('register.dropHere')}</p>
              <p className="text-muted-foreground">{t('register.orBrowse')}</p>
            </>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" disabled={busy || disabled} onClick={() => inputRef.current?.click()} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-primary-foreground disabled:opacity-50">
              {current ? <RefreshCw className="h-3.5 w-3.5" /> : <UploadCloud className="h-3.5 w-3.5" />}
              {current ? t('common.replace') : t('common.upload')}
            </button>
            <button type="button" disabled={busy || disabled} onClick={() => camRef.current?.click()} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 border-primary/25 px-3.5 text-xs font-bold disabled:opacity-50 md:hidden">
              <Camera className="h-3.5 w-3.5" /> {t('register.takePhoto')}
            </button>
          </div>
        </div>
        <input ref={inputRef} id={id} type="file" accept={uploadRules.acceptExt} className="sr-only" onChange={(e) => { handle(e.target.files?.[0]); e.target.value = ''; }} />
        <input ref={camRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { handle(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {error && (
        <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm font-medium text-destructive">
          <XCircle className="h-4 w-4" /> {t(error)}
        </p>
      )}
    </div>
  );
}
