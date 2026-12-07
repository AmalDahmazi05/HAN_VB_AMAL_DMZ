import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { club, contact, isSet } from '@/config/club';
import { SectionHeading } from '@/components/brand/SectionHeading';
import { Reveal } from '@/components/brand/Reveal';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';
import { errorKey } from '@/lib/errors';
import { isValidMoroccanPhone, normalizeMoroccanPhone } from '@/lib/utils';
import { WhatsAppIcon } from '@/components/brand/SocialIcons';
import { Crescent } from '@/components/brand/Crescent';

const schema = z.object({
  name: z.string().trim().min(2, 'validation.min').max(120, 'validation.max'),
  email: z.string().trim().email('validation.email').max(160, 'validation.max'),
  phone: z.string().trim().max(30).refine((v) => !v || isValidMoroccanPhone(v), 'validation.phone'),
  subject: z.string().trim().max(160, 'validation.max'),
  message: z.string().trim().min(5, 'validation.min').max(4000, 'validation.max'),
  website: z.string().max(0), // pot de miel anti-robots (champ caché)
});
type FormValues = z.infer<typeof schema>;

/** Formulaire de contact : enregistré en base (table contact_messages), consultable par l'admin. */
export function Contact() {
  const { t, locale, pick } = useI18n();
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '', website: '' },
  });
  const err = (k?: string) => (k ? t(k as TKey) : undefined);

  const onSubmit = async (v: FormValues) => {
    if (v.website) return; // robot
    const { error } = await supabase.from('contact_messages').insert({
      name: v.name,
      email: v.email,
      phone: v.phone ? normalizeMoroccanPhone(v.phone) : null,
      subject: v.subject || null,
      message: v.message,
      locale,
    });
    if (error) {
      toast.error(t(errorKey(error)));
      return;
    }
    setSent(true);
    reset();
  };

  return (
    <section id="contact" aria-label={t('home.contact.title')} className="section relative overflow-hidden">
      <Crescent className="absolute -end-40 top-0 h-[30rem] w-[30rem] text-accent/10" />
      <div className="container relative grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <SectionHeading eyebrow={t('home.contact.eyebrow')} title={t('home.contact.title')} intro={t('home.contact.subtitle')} />
          <Reveal>
            <ul className="space-y-4">
              {isSet(contact.email) && (
                <li className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-secondary"><Mail className="h-5 w-5 text-primary dark:text-accent" /></span><a className="link-underline font-semibold" dir="ltr" href={`mailto:${contact.email}`}>{contact.email}</a></li>
              )}
              {isSet(contact.phone) && (
                <li className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-secondary"><Phone className="h-5 w-5 text-primary dark:text-accent" /></span><a className="link-underline font-semibold" dir="ltr" href={`tel:${normalizeMoroccanPhone(contact.phone)}`}>{contact.phone}</a></li>
              )}
              {isSet(contact.whatsapp) && (
                <li className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#25D366] text-white"><WhatsAppIcon className="h-5 w-5" /></span><a className="link-underline font-semibold" href={`https://wa.me/${normalizeMoroccanPhone(contact.whatsapp).replace('+', '')}`} target="_blank" rel="noopener noreferrer" aria-label={`${t('common.whatsapp')} (${t('common.newTab')})`}>{t('common.whatsapp')} <span dir="ltr" className="font-normal text-muted-foreground">{contact.whatsapp}</span></a></li>
              )}
              <li className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-secondary"><MapPin className="h-5 w-5 text-primary dark:text-accent" /></span><span className="font-semibold">{isSet(contact.address.fr) ? pick(contact.address) : pick(club.city)}</span></li>
            </ul>
          </Reveal>
        </div>

        <Reveal className="rounded-5xl border bg-card p-6 shadow-xl md:p-10">
          {sent ? (
            <div role="status" className="flex flex-col items-center py-12 text-center">
              <CheckCircle2 className="h-16 w-16 text-accent" />
              <p className="mt-4 max-w-sm text-lg font-semibold">{t('home.contact.success')}</p>
              <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>{t('home.contact.send')}</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2">
              <Field label={t('home.contact.name')} htmlFor="c-name" required error={err(errors.name?.message)}>
                <Input autoComplete="name" {...register('name')} />
              </Field>
              <Field label={t('home.contact.email')} htmlFor="c-email" required error={err(errors.email?.message)}>
                <Input type="email" autoComplete="email" dir="ltr" {...register('email')} />
              </Field>
              <Field label={t('home.contact.phone')} htmlFor="c-phone" error={err(errors.phone?.message)}>
                <Input type="tel" autoComplete="tel" dir="ltr" placeholder="+212 6…" {...register('phone')} />
              </Field>
              <Field label={t('home.contact.subject')} htmlFor="c-subject" error={err(errors.subject?.message)}>
                <Input {...register('subject')} />
              </Field>
              <Field label={t('home.contact.message')} htmlFor="c-message" required error={err(errors.message?.message)} className="sm:col-span-2">
                <Textarea rows={5} {...register('message')} />
              </Field>
              <div aria-hidden className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
                <label htmlFor="c-website">Website</label>
                <input id="c-website" tabIndex={-1} autoComplete="off" {...register('website')} />
              </div>
              <Button type="submit" size="lg" loading={isSubmitting} className="sm:col-span-2">
                {!isSubmitting && <Send className="flip-rtl" />}
                {isSubmitting ? t('home.contact.sending') : t('home.contact.send')}
              </Button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
