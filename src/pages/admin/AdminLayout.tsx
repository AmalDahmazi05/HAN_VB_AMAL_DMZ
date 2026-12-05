import { NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, FileArchive, History, Images, LayoutDashboard, Mail, Megaphone, ShieldCheck, Shirt, Users } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { cn } from '@/lib/utils';
import { Crescent } from '@/components/brand/Crescent';

const NAV: { to: string; key: TKey; Icon: typeof Users; end?: boolean }[] = [
  { to: '/admin', key: 'admin.nav.dashboard', Icon: LayoutDashboard, end: true },
  { to: '/admin/membres', key: 'admin.nav.members', Icon: Users },
  { to: '/admin/annonces', key: 'admin.nav.announcements', Icon: Megaphone },
  { to: '/planning', key: 'admin.nav.sessions', Icon: CalendarDays },
  { to: '/admin/tenues', key: 'admin.nav.kits', Icon: Shirt },
  { to: '/admin/galerie', key: 'admin.nav.gallery', Icon: Images },
  { to: '/admin/messages', key: 'admin.nav.messages', Icon: Mail },
  { to: '/admin/roles', key: 'admin.nav.roles', Icon: ShieldCheck },
  { to: '/admin/journal', key: 'admin.nav.audit', Icon: History },
  { to: '/admin/exports', key: 'admin.nav.exports', Icon: FileArchive },
];

/**
 * Espace d'administration. L'accès est filtré dans l'interface (RequireRole) mais
 * c'est la base (RLS + is_admin()) qui protège réellement les données.
 */
export default function AdminLayout() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-muted/40 pt-[var(--header-h)]">
      <div className="section-deep">
        <Crescent className="absolute -end-10 -top-16 h-56 w-56 text-hn-vivid/15" />
        <div className="container relative py-6">
          <h1 className="font-display text-4xl md:text-5xl">{t('admin.title')}</h1>
        </div>
      </div>
      <div className="container grid gap-6 py-6 lg:grid-cols-[230px_1fr]">
        <nav aria-label={t('admin.title')} className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:self-start lg:px-0">
          {NAV.map(({ to, key, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn('flex shrink-0 items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-semibold transition', isActive ? 'bg-primary text-primary-foreground shadow-md' : 'bg-card hover:bg-accent/10')
              }
            >
              <Icon className="h-4 w-4" aria-hidden /> {t(key)}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
