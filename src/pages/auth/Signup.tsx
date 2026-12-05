import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate } from 'react-router-dom';
import { useState } from 'react';
import { MailCheck } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { supabase, SITE_URL } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AuthLayout } from './AuthLayout';
import { PasswordInput, passwordOk } from './PasswordInput';

const schema = z
  .object({
    fullName: z.string().trim().min(2, 'validation.min').max(120, 'validation.max'),
    email: z.string().trim().email('validation.email'),
    password: z.string().refine(passwordOk, 'validation.password'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: 'auth.errors.mismatch', path: ['confirm'] });

export default function Signup() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<TKey | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const e = (k?: string) => (k ? t(k as TKey) : undefined);

  if (user) return <Navigate to="/espace" replace />;

  return (
    <AuthLayout title={t('auth.signupTitle')} subtitle={t('auth.signupSubtitle')}>
      {done ? (
        <div role="status" className="text-center">
          <MailCheck className="mx-auto h-14 w-14 text-accent" />
          <p className="mt-4 font-medium">{t('auth.verifySent')}</p>
          <Button asChild variant="outline" className="mt-6"><Link to="/connexion">{t('auth.login')}</Link></Button>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-5"
          onSubmit={handleSubmit(async (v) => {
            setFormError(null);
            const { data, error } = await supabase.auth.signUp({
              email: v.email,
              password: v.password,
              // Langue mémorisée → e-mails envoyés dans la bonne langue
              options: { data: { full_name: v.fullName, locale }, emailRedirectTo: `${SITE_URL}/espace` },
            });
            if (error) setFormError(errorKey(error));
            // Sans vérification d'e-mail (réglage Supabase), la session est ouverte tout de suite → redirection vers l'espace
            else if (!data.session) setDone(true);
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
            {t('auth.hasAccount')} <Link to="/connexion" className="font-semibold text-primary hover:underline dark:text-accent">{t('auth.login')}</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
