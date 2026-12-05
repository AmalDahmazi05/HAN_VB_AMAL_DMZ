import { useI18n } from '@/i18n';
import { club } from '@/config/club';
import { Hero } from '@/sections/home/Hero';
import { About } from '@/sections/home/About';
import { Documents } from '@/sections/home/Documents';
import { Categories } from '@/sections/home/Categories';
import { Gallery } from '@/sections/home/Gallery';
import { Kits } from '@/sections/home/Kits';
import { LatestNews } from '@/sections/home/LatestNews';
import { Locations } from '@/sections/home/Locations';
import { FollowUs } from '@/sections/home/FollowUs';
import { Contact } from '@/sections/home/Contact';
import { Marquee } from '@/components/brand/Marquee';

/**
 * Accueil — ordre imposé : Hero → Présentation → Documents → Catégories →
 * Galerie → Tenues → Annonces → Lieux → Suivez-nous → Contact (→ pied de page).
 */
export default function Home() {
  const { locale } = useI18n();
  return (
    <>
      <Hero />
      <Marquee items={club.marquee[locale]} />
      <About />
      <Documents />
      <Categories />
      <Gallery />
      <Kits />
      <LatestNews />
      <Locations />
      <FollowUs />
      <Contact />
    </>
  );
}
