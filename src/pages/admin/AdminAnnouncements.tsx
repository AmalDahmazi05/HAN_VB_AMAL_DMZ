import { AnnouncementFeed } from '@/components/AnnouncementFeed';

/** Gestion des annonces : même fil que les membres, avec les outils de publication. */
export default function AdminAnnouncements() {
  return <AnnouncementFeed manage />;
}
