import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, LogOut, Megaphone, Menu, Shield, User, X, Shirt } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { useAuth } from '@/hooks/useAuth';
import { LogoImage } from '@/components/brand/ResponsiveImage';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeToggle } from './ThemeToggle';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { scrollToId } from '@/hooks/useSmoothScroll';
import { cn } from '@/lib/utils';
import { Crescent } from '@/components/brand/Crescent';
import { useUnreadCount } from '@/hooks/useAnnouncements';

const anchors: { id: string; key: TKey }[] = [
  { id: 'club', key: 'nav.club' },
  { id: 'categories', key: 'nav.categories' },
  { id: 'galerie', key: 'nav.gallery' },
  { id: 'tenues', key: 'nav.kits' },
  { id: 'annonces', key: 'nav.announcements' },
  { id: 'contact', key: 'nav.contact' },
];

export function Header() {
  const { t, dir, pick } = useI18n();
  const { user, isAdmin, profile, signOut } = useAuth();
  const unread = useUnreadCount();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const onHome = pathname === '/';
  const transparent = onHome && !scrolled && !open;

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 24);
    fn();
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  const goAnchor = (id: string) => {
    setOpen(false);
    if (onHome) scrollToId(id);
    else navigate('/#' + id);
  };

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        transparent ? 'bg-transparent text-white' : 'border-b border-border/60 bg-background/80 text-foreground shadow-sm backdrop-blur-xl',
      )}
    >
      <div className="container flex h-[var(--header-h)] items-center gap-3">
        <Link to="/" viewTransition className="group flex items-center gap-2.5" aria-label={`${t('nav.home')} – HANVB`}>
          <LogoImage size={160} priority className="h-11 w-auto drop-shadow-md transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" alt="" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-2xl tracking-wide" style={{ fontFamily: '"Big Shoulders Display", sans-serif', fontWeight: 900 }}>
              HANVB
            </span>
            <span className={cn('hidden text-[10px] font-semibold uppercase tracking-[0.2em] sm:block', transparent ? 'text-white/70' : 'text-muted-foreground')}>
              {pick({ fr: 'Hilal Nador Volley', ar: 'الهلال الناظوري' })}
            </span>
          </span>
        </Link>

        <nav aria-label="Principal" className="ms-6 hidden items-center gap-1 xl:flex">
          {anchors.map((a) => (
            <button key={a.id} type="button" onClick={() => goAnchor(a.id)} className="rounded-full px-3 py-2 text-sm font-semibold opacity-85 transition hover:bg-accent/15 hover:opacity-100">
              {t(a.key)}
            </button>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1.5">
          <LanguageSwitch light={transparent} className="hidden sm:inline-flex" />
          <ThemeToggle className="hidden sm:grid" />
          {user ? (
            <DropdownMenu dir={dir}>
              <DropdownMenuTrigger asChild>
                <Button variant={transparent ? 'outline-white' : 'outline'} size="sm" className="hidden gap-2 md:inline-flex">
                  <User />
                  {t('nav.profile')}
                  {unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-hn-vivid px-1 text-[11px] font-bold text-hn-ink">{unread}</span>}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel className="truncate">{profile?.full_name || user.email}</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => navigate('/espace')}>
                  <User /> {t('nav.profile')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/planning')}>
                  <CalendarDays /> {t('nav.planning')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/commander-une-tenue')}>
                  <Shirt /> {t('kitOrders.nav')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/annonces')}>
                  <Megaphone /> {t('nav.announcements')}
                  {unread > 0 && <span className="ms-auto rounded-full bg-hn-vivid px-1.5 text-[11px] font-bold text-hn-ink">{unread}</span>}
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem onSelect={() => navigate('/admin')}>
                    <Shield /> {t('nav.admin')}
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => signOut().then(() => navigate('/'))}>
                  <LogOut /> {t('nav.logout')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant={transparent ? 'outline-white' : 'outline'} size="sm" className="hidden md:inline-flex">
              <Link to="/connexion">{t('nav.memberArea')}</Link>
            </Button>
          )}
          <Button asChild variant={transparent ? 'vivid' : 'default'} size="sm" className="hidden md:inline-flex">
            <Link to="/inscription">{t('nav.join')}</Link>
          </Button>
          <button
            type="button"
            className="relative grid h-11 w-11 place-items-center rounded-full hover:bg-accent/15 xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={t('common.menu')}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            {!open && unread > 0 && <span className="absolute end-2 top-2 h-2.5 w-2.5 rounded-full bg-hn-vivid ring-2 ring-background" />}
          </button>
        </div>
      </div>

      {/* Menu plein écran mobile */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ clipPath: 'circle(0% at 95% 3%)' }}
            animate={{ clipPath: 'circle(150% at 95% 3%)' }}
            exit={{ clipPath: 'circle(0% at 95% 3%)' }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="section-deep fixed inset-0 top-[var(--header-h)] z-40 h-[calc(100dvh-var(--header-h))] overflow-y-auto xl:hidden"
          >
            <Crescent className="absolute -end-24 bottom-10 h-80 w-80 text-hn-vivid/10" />
            <nav className="container relative flex flex-col gap-1 py-8" aria-label={t('common.menu')}>
              {anchors.map((a, i) => (
                <motion.button
                  key={a.id}
                  type="button"
                  onClick={() => goAnchor(a.id)}
                  initial={{ opacity: 0, x: dir === 'rtl' ? 30 : -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.05 }}
                  className="flex items-baseline gap-4 py-2 text-start font-display text-5xl text-white"
                >
                  <span className="font-sans text-sm font-bold text-hn-vivid">0{i + 1}</span>
                  {t(a.key)}
                </motion.button>
              ))}
              <div className="mt-8 grid gap-3">
                <Button asChild variant="vivid" size="lg">
                  <Link to="/inscription">{t('nav.join')}</Link>
                </Button>
                {user ? (
                  <>
                    <Button asChild variant="outline-white" size="lg">
                      <Link to="/espace">{t('nav.profile')}</Link>
                    </Button>
                    <div className="grid grid-cols-2 gap-3">
                      <Button asChild variant="outline-white">
                        <Link to="/planning">{t('nav.planning')}</Link>
                      </Button>
                      <Button asChild variant="outline-white">
                        <Link to="/commander-une-tenue">{t('kitOrders.nav')}</Link>
                      </Button>
                      <Button asChild variant="outline-white">
                        <Link to="/annonces">
                          {t('nav.announcements')}
                          {unread > 0 && <span className="rounded-full bg-hn-vivid px-1.5 text-[11px] font-bold text-hn-ink">{unread}</span>}
                        </Link>
                      </Button>
                    </div>
                    {isAdmin && (
                      <Button asChild variant="outline-white">
                        <Link to="/admin">{t('nav.admin')}</Link>
                      </Button>
                    )}
                    <Button variant="ghost" className="text-white" onClick={() => signOut().then(() => navigate('/'))}>
                      <LogOut /> {t('nav.logout')}
                    </Button>
                  </>
                ) : (
                  <Button asChild variant="outline-white" size="lg">
                    <Link to="/connexion">{t('nav.memberArea')}</Link>
                  </Button>
                )}
              </div>
              <div className="mt-8 flex items-center gap-3">
                <LanguageSwitch light />
                <ThemeToggle className="text-white" />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

