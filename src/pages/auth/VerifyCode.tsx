import { useEffect, useState } from 'react';
import { MailCheck } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { supabase, SITE_URL } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

/** Délai minimum entre deux envois de code (aligné sur le réglage SMTP de Supabase). */
const RESEND_DELAY = 60;
export const CODE_LENGTH = 6;

/**
 * Saisie du code reçu par e-mail pour activer un compte.
 * Une fois le code vérifié, Supabase ouvre la session : `onVerified` est alors appelé.
 */
export function VerifyCode({ email, onVerified, sentNow = true }: { email: string; onVerified: () => void; sentNow?: boolean }) {
  const { t } = useI18n();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TKey | null>(null);
  const [info, setInfo] = useState<TKey | null>(null);
  const [wait, setWait] = useState(sentNow ? RESEND_DELAY : 0);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (code.length !== CODE_LENGTH) return setError('auth.verify.codeInvalid');
    setBusy(true);
    const { error: err } = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' });
    setBusy(false);
    if (err) {
      const k = errorKey(err);
      return setError(k === 'auth.errors.linkExpired' || k === 'common.errorGeneric' ? 'auth.verify.codeWrong' : k);
    }
    onVerified();
  }

  async function resend() {
    setError(null);
    setInfo(null);
    const { error: err } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${SITE_URL}/espace` } });
    if (err) return setError(errorKey(err));
    setInfo('auth.verify.resent');
    setWait(RESEND_DELAY);
  }

  return (
    <form noValidate onSubmit={verify} className="space-y-5">
      <div className="text-center">
        <MailCheck className="mx-auto h-14 w-14 text-accent" aria-hidden />
        <p className="mt-4 font-medium">{t('auth.verify.intro')}</p>
        <p className="mt-1 break-all font-bold" dir="ltr">{email}</p>
        <p className="mt-2 text-sm text-muted-foreground">{t('auth.verify.spam')}</p>
      </div>
      <Field label={t('auth.verify.label')} htmlFor="otp" required error={error ? t(error) : undefined}>
        <Input
          id="otp"
          dir="ltr"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={CODE_LENGTH}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
          placeholder={'•'.repeat(CODE_LENGTH)}
          className="text-center font-mono text-2xl tracking-[0.5em]"
        />
      </Field>
      {info && <p role="status" className="rounded-2xl bg-secondary p-3 text-sm font-medium text-secondary-foreground">{t(info)}</p>}
      <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.verify.submit')}</Button>
      <p className="text-center text-sm">
        {t('auth.verify.noCode')}{' '}
        <button type="button" disabled={wait > 0} onClick={resend} className="font-semibold text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline dark:text-accent">
          {wait > 0 ? t('auth.verify.resendIn', { s: wait }) : t('auth.verify.resend')}
        </button>
      </p>
    </form>
  );
}
