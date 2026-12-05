import { useI18n } from '@/i18n';
import { PageShell } from '@/components/layout/PageShell';
import { AnnouncementFeed } from '@/components/AnnouncementFeed';

export default function Announcements() {
  const { t } = useI18n();
  return (
    <PageShell eyebrow={t('nav.announcements')} title={t('news.title')} subtitle={t('news.subtitle')}>
      <AnnouncementFeed />
    </PageShell>
  );
}
