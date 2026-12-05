import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { club } from '@/config/club';
import { LogoImage } from '@/components/brand/ResponsiveImage';
import { Crescent } from '@/components/brand/Crescent';
import { CourtLines } from '@/components/brand/CourtLines';

/** Mise en page des écrans d'authentification : panneau de marque + carte formulaire. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { pick } = useI18n();
  return (
    <div className="section-deep grain min-h-[100svh] pb-16 pt-[calc(var(--header-h)+2rem)]">
      <CourtLines className="absolute inset-0 h-full w-full" />
      <Crescent className="absolute -start-32 bottom-0 h-[30rem] w-[30rem] text-hn-vivid/10" />
      <div className="container relative grid items-center gap-10 lg:grid-cols-2">
        <div className="hidden flex-col items-center text-center lg:flex">
          <LogoImage size={320} className="h-auto w-56 animate-levitate drop-shadow-[0_30px_40px_rgba(0,0,0,.5)]" alt="" />
          <p className="mt-8 font-display text-5xl">{pick(club.slogan)}</p>
          <p className="mt-2 text-white/70">{pick(club.name)}</p>
        </div>
        <div className="mx-auto w-full max-w-md rounded-5xl bg-card p-7 text-card-foreground shadow-2xl md:p-10">
          <LogoImage size={160} className="mx-auto mb-4 h-16 w-auto lg:hidden" alt="" />
          <h1 className="font-display text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
