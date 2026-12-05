import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '@/i18n';
import { club, social } from '@/config/club';
import { Marquee } from '@/components/brand/Marquee';
import { SectionHeading } from '@/components/brand/SectionHeading';
import { RevealLi } from '@/components/brand/Reveal';
import { FacebookIcon, InstagramIcon } from '@/components/brand/SocialIcons';
import { Magnetic } from '@/components/brand/Magnetic';

/** Réseaux sociaux : ouverture dans un nouvel onglet. */
export function FollowUs() {
  const { t, locale } = useI18n();
  const cards = [
    { href: social.instagram, label: t('home.follow.instagram'), desc: t('home.follow.instagramDesc'), handle: social.instagramHandle, Icon: InstagramIcon, cls: 'bg-[radial-gradient(circle_at_20%_110%,#fdcb52_0%,#fd5949_30%,#d6249f_55%,#285AEB_95%)]' },
    { href: social.facebook, label: t('home.follow.facebook'), desc: t('home.follow.facebookDesc'), handle: 'Hilal Nador Volley-ball', Icon: FacebookIcon, cls: 'bg-[#1877F2]' },
  ];
  return (
    <section id="reseaux" aria-label={t('home.follow.title')} className="section overflow-hidden !pb-0">
      <div className="container">
        <SectionHeading eyebrow={t('home.follow.eyebrow')} title={t('home.follow.title')} align="center" />
        <ul className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
          {cards.map(({ href, label, desc, handle, Icon, cls }, i) => (
            <RevealLi key={href} delay={i * 0.1}>
              <a href={href} target="_blank" rel="noopener noreferrer" className="group relative flex items-center gap-5 overflow-hidden rounded-5xl border bg-card p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-glow">
                <Magnetic strength={0.25}>
                  <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-3xl text-white shadow-lg ${cls}`}>
                    <Icon className="h-8 w-8" />
                  </span>
                </Magnetic>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold">{label}</span>
                  <span className="block truncate text-sm text-muted-foreground" dir="ltr">{handle}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{desc}</span>
                </span>
                <ArrowUpRight className="h-6 w-6 shrink-0 transition group-hover:rotate-45 flip-rtl" aria-hidden />
                <span className="sr-only">({t('common.newTab')})</span>
              </a>
            </RevealLi>
          ))}
        </ul>
      </div>
      <Marquee items={club.marquee[locale]} tone="dark" className="mt-20 -rotate-1 scale-105" />
    </section>
  );
}
