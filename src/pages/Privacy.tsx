import { useI18n } from '@/i18n';
import { PageShell } from '@/components/layout/PageShell';
import { club, contact, isSet } from '@/config/club';

export default function Privacy() {
  const { t, dict, pick } = useI18n();
  return (
    <PageShell title={t('privacy.title')} eyebrow="Loi 09-08">
      <article className="mx-auto max-w-3xl space-y-5 rounded-5xl border bg-card p-8 text-lg leading-relaxed shadow-xl md:p-12">
        {dict.privacy.body.map((p) => <p key={p}>{p}</p>)}
        <p className="text-base text-muted-foreground">{pick(club.name)}{isSet(contact.email) ? ` · ${contact.email}` : ''}</p>
      </article>
    </PageShell>
  );
}
