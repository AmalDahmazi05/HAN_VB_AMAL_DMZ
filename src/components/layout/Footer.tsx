import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useI18n } from '@/i18n';
import { club, contact, isSet, social } from '@/config/club';
import { LogoImage } from '@/components/brand/ResponsiveImage';
import { FacebookIcon, InstagramIcon } from '@/components/brand/SocialIcons';
import { Crescent } from '@/components/brand/Crescent';
import { SectionDivider } from '@/components/brand/SectionDivider';

export function Footer() {
  const { t, pick } = useI18n();
  const year = new Date().getFullYear();
  return (
    <footer className="relative mt-auto">
      <SectionDivider variant="stripe" className="text-hn-ink" />
      <div className="relative overflow-hidden bg-hn-ink pb-10 pt-6 text-white">
        <Crescent className="absolute -bottom-32 -end-24 h-[28rem] w-[28rem] text-hn-deep/40" />
        <div className="net-mesh absolute inset-0 text-white/[0.04]" aria-hidden />
        <div className="container relative grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-4">
              <LogoImage size={160} className="h-20 w-auto" alt="" />
              <div>
                <p className="font-display text-4xl" style={{ fontFamily: '"Big Shoulders Display", sans-serif' }}>
                  HANVB
                </p>
                <p className="max-w-xs text-sm text-white/70">{pick(club.name)}</p>
              </div>
            </div>
            <p className="mt-5 font-display text-2xl text-hn-vivid">{pick(club.slogan)}</p>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-white/60">{t('home.footer.quickLinks')}</h2>
            <ul className="space-y-2.5 text-sm">
              <li><Link className="link-underline" to="/inscription">{t('nav.join')}</Link></li>
              <li><Link className="link-underline" to="/connexion">{t('nav.memberArea')}</Link></li>
              <li><Link className="link-underline" to="/planning">{t('nav.planning')}</Link></li>
              <li><Link className="link-underline" to="/annonces">{t('nav.announcements')}</Link></li>
              <li><Link className="link-underline" to="/confidentialite">{t('home.footer.privacy')}</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-white/60">{t('home.footer.followUs')}</h2>
            <div className="flex gap-3">
              <a href={social.instagram} target="_blank" rel="noopener noreferrer" aria-label={`Instagram ${social.instagramHandle} (${t('common.newTab')})`} className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 transition hover:-translate-y-1 hover:bg-hn-vivid hover:text-hn-ink">
                <InstagramIcon className="h-6 w-6" />
              </a>
              <a href={social.facebook} target="_blank" rel="noopener noreferrer" aria-label={`Facebook (${t('common.newTab')})`} className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 transition hover:-translate-y-1 hover:bg-hn-vivid hover:text-hn-ink">
                <FacebookIcon className="h-6 w-6" />
              </a>
            </div>
            <ul className="mt-5 space-y-2 text-sm text-white/75">
              {isSet(contact.email) && (
                <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-hn-vivid" /><a className="link-underline" href={`mailto:${contact.email}`}>{contact.email}</a></li>
              )}
              {isSet(contact.phone) && (
                <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-hn-vivid" /><a className="link-underline" dir="ltr" href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></li>
              )}
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-hn-vivid" />{isSet(contact.address.fr) ? pick(contact.address) : pick(club.city)}</li>
            </ul>
          </div>
        </div>

        <div className="container relative mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row">
          <p>
            © {club.foundedYear === year ? year : `${club.foundedYear}–${year}`} HANVB · {t('home.footer.rights')}
          </p>
          <p className="flex items-center gap-4">
            <span>{t('home.footer.madeIn')}</span>
            {/* Lien discret vers l'administration (protégée côté serveur par RLS) */}
            <Link to="/admin" className="opacity-60 transition hover:opacity-100" aria-label={t('nav.adminLink')}>
              ·
              <span className="sr-only">{t('nav.adminLink')}</span>
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
