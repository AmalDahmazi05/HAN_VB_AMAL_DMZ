import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useI18n, type TKey } from '@/i18n';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { Field } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { AuthLayout } from './AuthLayout';
import { PasswordInput, passwordOk } from './PasswordInput';
import { PageLoader } from '@/components/layout/PageLoader';

const schema = z
  .object({ password: z.string().refine(passwordOk, 'validation.password'), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: 'auth.errors.mismatch', path: ['confirm'] });

/** Page atteinte depuis le lien e-mail de réinitialisation (ou « changer de mot de passe » une fois connecté). */
export default function ResetPassword() {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [formError, setFormError] = useState<TKey | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  if (loading) return <PageLoader />;
  return (
    <AuthLayout title={t('auth.resetTitle')}>
      {!user ? (
        <div className="space-y-4 text-center">
          <p className="text-destructive">{t('auth.errors.linkExpired')}</p>
          <Button asChild variant="outline"><Link to="/mot-de-passe-oublie">{t('auth.sendLink')}</Link></Button>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-5"
          onSubmit={handleSubmit(async (v) => {
            const { error } = await supabase.auth.updateUser({ password: v.password });
            if (error) return setFormError(errorKey(error));
            toast.success(t('auth.resetDone'));
            nav('/espace', { replace: true });
          })}
        >
          <Field label={t('auth.password')} htmlFor="password" required hint={t('auth.passwordHint')} error={errors.password && t(errors.password.message as TKey)}>
            <PasswordInput autoComplete="new-password" {...register('password')} />
          </Field>
          <Field label={t('auth.passwordConfirm')} htmlFor="confirm" required error={errors.confirm && t(errors.confirm.message as TKey)}>
            <PasswordInput autoComplete="new-password" {...register('confirm')} />
          </Field>
          {formError && <p role="alert" className="text-sm font-medium text-destructive">{t(formError)}</p>}
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t('auth.updatePassword')}</Button>
        </form>
      )}
    </AuthLayout>
  );
}
