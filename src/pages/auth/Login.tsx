import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useI18n, type TKey } from '@/i18n';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AuthLayout } from './AuthLayout';
import { PasswordInput } from './PasswordInput';
import { VerifyCode } from './VerifyCode';

const schema = z.object({ email: z.string().trim().email('validation.email'), password: z.string().min(1, 'validation.required') });

export default function Login() {
  const { t } = useI18n();
  const { user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from || '/espace';
  const [formError, setFormError] = useState<TKey | null>(null);
  /** Compte non vérifié : on propose la saisie du code reçu par e-mail. */
  const [pending, setPending] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  if (user) return <Navigate to={from} replace />;

  if (pending)
    return (
      <AuthLayout title={t('auth.verify.title')}>
        <p className="mb-6 rounded-2xl bg-secondary p-4 text-sm font-medium text-secondary-foreground">{t('auth.errors.notConfirmed')}</p>
        <VerifyCode email={pending} sentNow={false} onVerified={() => nav(from, { replace: true })} />
      </AuthLayout>
    );

  return (
    <AuthLayout title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      {from.startsWith('/inscription') && <p className="mb-6 rounded-2xl bg-secondary p-4 text-sm font-medium text-secondary-foreground">{t('register.loginRequired')}</p>}
      <form
        noValidate
        className="space-y-5"
        onSubmit={handleSubmit(async (v) => {
          setFormError(null);
          const email = v.email.trim().toLowerCase();
          const { error } = await supabase.auth.signInWithPassword({ email, password: v.password });
          if (error && errorKey(error) === 'auth.errors.notConfirmed') setPending(email);
          else if (error) setFormError(errorKey(error));
          else nav(from, { replace: true });
        })}
      >
        <Field label={t('auth.email')} htmlFor="email" required error={errors.email && t(errors.email.message as TKey)}>
          <Input type="email" autoComplete="email" dir="ltr" {...register('email')} />
        </Field>
        <Field label={t('auth.password')} htmlFor="password" required error={errors.password && t(errors.password.message as TKey)}>
          <PasswordInput autoComplete="current-password" {...register('password')} />
        </Field>
        {formError && <p role="alert" className="rounded-2xl bg-destructive/10 p-3 text-sm font-medium text-destructive">{t(formError)}</p>}
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t('auth.login')}</Button>
        <div className="flex flex-wrap justify-center gap-2 text-sm">
          <span>
            {t('auth.noAccount')}{' '}
            <Link to="/creer-un-compte" state={loc.state} className="font-semibold text-primary underline-offset-4 hover:underline dark:text-accent">{t('auth.signup')}</Link>
          </span>
        </div>
      </form>
    </AuthLayout>
  );
}
