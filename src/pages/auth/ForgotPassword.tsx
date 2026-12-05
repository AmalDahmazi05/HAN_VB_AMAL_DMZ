import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { supabase, SITE_URL } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AuthLayout } from './AuthLayout';

const schema = z.object({ email: z.string().trim().email('validation.email') });

export default function ForgotPassword() {
  const { t } = useI18n();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<TKey | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  return (
    <AuthLayout title={t('auth.forgotTitle')} subtitle={t('auth.forgotSubtitle')}>
      {sent ? (
        <div role="status" className="text-center">
          <MailCheck className="mx-auto h-14 w-14 text-accent" />
          <p className="mt-4 font-medium">{t('auth.linkSent')}</p>
          <Button asChild variant="outline" className="mt-6"><Link to="/connexion">{t('auth.login')}</Link></Button>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-5"
          onSubmit={handleSubmit(async (v) => {
            const { error } = await supabase.auth.resetPasswordForEmail(v.email, { redirectTo: `${SITE_URL}/reinitialiser` });
            // Message identique que le compte existe ou non (pas de fuite d'information)
            if (error && errorKey(error) === 'auth.errors.rateLimit') setFormError('auth.errors.rateLimit');
            else setSent(true);
          })}
        >
          <Field label={t('auth.email')} htmlFor="email" required error={errors.email && t(errors.email.message as TKey)}>
            <Input type="email" autoComplete="email" dir="ltr" {...register('email')} />
          </Field>
          {formError && <p role="alert" className="text-sm font-medium text-destructive">{t(formError)}</p>}
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t('auth.sendLink')}</Button>
        </form>
      )}
    </AuthLayout>
  );
}
