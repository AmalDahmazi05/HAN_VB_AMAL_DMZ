import { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { Download } from 'lucide-react';
import { useI18n } from '@/i18n';
import { club, season } from '@/config/club';
import { categoryLabel } from '@/lib/age';
import { cn, downloadBlob } from '@/lib/utils';
import { SITE_URL } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { useMemberPhotoUrl } from './MemberAvatar';
import type { Member } from '@/types/db';

/**
 * Carte de membre numérique, au style du maillot noir→vert.
 * Le QR code renvoie vers la fiche du membre dans l'espace admin (accès protégé).
 * Téléchargeable en image PNG.
 */
export function MemberCard({ member }: { member: Member }) {
  const { t, locale, pick } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const { data: photo } = useMemberPhotoUrl(member.id);
  const qr = `${SITE_URL}/admin/membres?q=${encodeURIComponent(member.member_code)}`;

  const download = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      // On capture une copie hors écran de largeur fixe : l'image est identique
      // sur téléphone et sur ordinateur, sans marge ni ombre parasites.
      const opts = { pixelRatio: 3, cacheBust: true };
      await toPng(ref.current, opts); // 1er passage : charge polices et images (Safari)
      const dataUrl = await toPng(ref.current, opts);
      const blob = await (await fetch(dataUrl)).blob();
      downloadBlob(blob, `${member.member_code}.png`);
    } finally {
      setBusy(false);
    }
  };

  const cardFace = (className: string, cardRef?: React.Ref<HTMLDivElement>) => (
  <div ref={cardRef} dir="ltr" className={cn('relative aspect-[1.586/1] overflow-hidden rounded-[1.6rem] p-5 text-white', className)} style={{ background: 'linear-gradient(160deg,#0a0f0c 0%,#0a0f0c 38%,#14573A 75%,#1FA35C 100%)' }}>
    {/* Coupe maillot */}
    <svg aria-hidden viewBox="0 0 400 252" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <path d="M260 0 L400 0 L400 252 L330 252 Z" fill="rgba(255,255,255,.04)" />
      <path d="M250 0 L320 252" stroke="#1FA35C" strokeWidth="3" />
      <path d="M262 0 L332 252" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" />
    </svg>
    <div className="relative flex h-full flex-col">
      <div className="flex items-center gap-2.5">
        <img src="/images/logo-hanvb-160.webp" alt="" className="h-11 w-auto" />
        <div className="leading-tight">
          <p className="text-lg font-black tracking-wide" style={{ fontFamily: '"Big Shoulders Display", sans-serif' }}>HANVB</p>
          <p className="text-[9px] uppercase tracking-[0.18em] text-white/70">{t('profile.cardTitle')} · {t('profile.cardValid', { season: season.label })}</p>
        </div>
      </div>
      <div className="mt-auto flex items-end gap-3">
        <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-white/10 ring-2 ring-hn-vivid">
          {photo && <img src={photo} alt="" crossOrigin="anonymous" className="h-full w-full object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xl font-extrabold uppercase leading-tight" style={{ fontFamily: '"Big Shoulders Display", sans-serif' }}>{member.last_name}</p>
          <p className="truncate text-sm font-semibold">{member.first_name}</p>
          <p className="mt-1 text-[11px] text-hn-vivid">{categoryLabel(member.category, locale, member.sex)}</p>
          <p className="mt-1 whitespace-nowrap font-mono text-[10px] tracking-wide text-white/85 min-[400px]:text-xs min-[400px]:tracking-wider">{member.member_code}</p>
        </div>
        <div className="rounded-xl bg-white p-1.5">
          <QRCodeSVG value={qr} size={72} fgColor="#0a0f0c" level="M" />
        </div>
      </div>
    </div>
    <span className="sr-only">{pick(club.name)}</span>
  </div>
  );

  return (
    <div>
      {cardFace('mx-auto w-full max-w-md shadow-glow-lg')}
      {/* Copie hors écran, utilisée pour le téléchargement */}
      <div aria-hidden className="pointer-events-none fixed -left-[10000px] top-0">
        {cardFace('w-[448px]', ref)}
      </div>
      <div className="mt-4 flex justify-center">
        <Button variant="outline" onClick={download} loading={busy}>
          <Download /> {t('profile.cardDownload')}
        </Button>
      </div>
    </div>
  );
}
