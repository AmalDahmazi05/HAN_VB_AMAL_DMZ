import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useI18n, type TKey } from '@/i18n';
import { supabase, SITE_URL } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AuthLayout } from './AuthLayout';
import { PasswordInput, passwordOk } from './PasswordInput';
import { VerifyCode } from './VerifyCode';
import { emailField, fullNameField } from '@/lib/validation';

const schema = z
  .object({
    fullName: fullNameField,
    email: emailField,
    password: z.string().refine(passwordOk, 'validation.password'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: 'auth.errors.mismatch', path: ['confirm'] });

export default function Signup() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from || '/espace';
  /** Adresse en attente de vérification (écran « saisissez le code »). */
  const [pending, setPending] = useState<string | null>(null);
  const [formError, setFormError] = useState<TKey | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const e = (k?: string) => (k ? t(k as TKey) : undefined);

  if (user) return <Navigate to={from} replace />;

  return (
    <AuthLayout title={pending ? t('auth.verify.title') : t('auth.signupTitle')} subtitle={pending ? undefined : t('auth.signupSubtitle')}>
      {pending ? (
        <VerifyCode email={pending} onVerified={() => nav(from, { replace: true })} />
      ) : (
        <form
          noValidate
          className="space-y-5"
          onSubmit={handleSubmit(async (v) => {
            setFormError(null);
            const email = v.email.trim().toLowerCase();
            const { data, error } = await supabase.auth.signUp({
              email,
              password: v.password,
              // Langue mémorisée → e-mails envoyés dans la bonne langue
              options: { data: { full_name: v.fullName.trim().replace(/\s+/g, ' '), locale }, emailRedirectTo: `${SITE_URL}/espace` },
            });
            if (error) setFormError(errorKey(error));
            // Adresse déjà utilisée par un compte vérifié : Supabase renvoie un utilisateur sans identité
            else if (data.user && data.user.identities?.length === 0) setFormError('auth.errors.exists');
            // Vérification d'e-mail active : un code vient d'être envoyé → écran de saisie du code
            else if (!data.session) setPending(email);
          })}
        >
          <Field label={t('auth.fullName')} htmlFor="fullName" required error={e(errors.fullName?.message)}>
            <Input autoComplete="name" {...register('fullName')} />
          </Field>
          <Field label={t('auth.email')} htmlFor="email" required error={e(errors.email?.message)}>
            <Input type="email" autoComplete="email" dir="ltr" {...register('email')} />
          </Field>
          <Field label={t('auth.password')} htmlFor="password" required hint={t('auth.passwordHint')} error={e(errors.password?.message)}>
            <PasswordInput autoComplete="new-password" {...register('password')} />
          </Field>
          <Field label={t('auth.passwordConfirm')} htmlFor="confirm" required error={e(errors.confirm?.message)}>
            <PasswordInput autoComplete="new-password" {...register('confirm')} />
          </Field>
          {formError && <p role="alert" className="rounded-2xl bg-destructive/10 p-3 text-sm font-medium text-destructive">{t(formError)}</p>}
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t('auth.signup')}</Button>
          <p className="text-center text-sm">
            {t('auth.hasAccount')} <Link to="/connexion" state={loc.state} className="font-semibold text-primary hover:underline dark:text-accent">{t('auth.login')}</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
