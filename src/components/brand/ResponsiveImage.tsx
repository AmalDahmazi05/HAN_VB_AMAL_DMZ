import { cn } from '@/lib/utils';

/**
 * Image optimisée générée par `npm run images` : AVIF → WebP → JPG,
 * 3 largeurs (480 / 960 / 1600), lazy loading et décodage asynchrone.
 * `name` = nom du fichier source sans extension (ex. 'galerie-1').
 */
export function ResponsiveImage({
  name,
  alt,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  className,
  imgClassName,
  priority,
  maxWidth = 1600,
  fallback = 'jpg',
}: {
  name: string;
  alt: string;
  sizes?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  maxWidth?: 480 | 960 | 1600;
  /** 'png' pour les images transparentes (tenues détourées). */
  fallback?: 'jpg' | 'png';
}) {
  const widths = [480, 960, 1600].filter((w) => w <= maxWidth);
  const set = (ext: string) => widths.map((w) => `/images/${name}-${w}.${ext} ${w}w`).join(', ');
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <img
        src={`/images/${name}-960.${fallback}`}
        srcSet={set(fallback)}
        sizes={sizes}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        // @ts-expect-error attribut HTML valide, pas encore typé par React 18
        fetchpriority={priority ? 'high' : undefined}
        className={cn('h-full w-full object-cover', imgClassName)}
        style={fallback === 'jpg' ? { backgroundImage: `url(/images/${name}-lqip.webp)`, backgroundSize: 'cover' } : undefined}
      />
    </picture>
  );
}

/** Logo transparent (écusson détouré), WebP + PNG de repli. */
export function LogoImage({ className, size = 320, priority, alt = 'HANVB' }: { className?: string; size?: 160 | 320 | 640; priority?: boolean; alt?: string }) {
  return (
    <picture>
      <source type="image/webp" srcSet={`/images/logo-hanvb-160.webp 160w, /images/logo-hanvb-320.webp 320w, /images/logo-hanvb-640.webp 640w`} sizes={`${size}px`} />
      <img
        src="/images/logo-hanvb-320.png"
        alt={alt}
        width={size}
        height={Math.round(size * 1.32)}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={className}
        draggable={false}
      />
    </picture>
  );
}
