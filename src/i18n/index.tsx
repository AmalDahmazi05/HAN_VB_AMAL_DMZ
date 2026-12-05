/**
 * Fournisseur de langue FR/AR.
 * - Mémorise le choix (localStorage : simple préférence d'affichage, jamais des données).
 * - Applique lang + dir="rtl" sur <html> pour l'arabe.
 * - t('home.hero.title', { count: 3 }) : clés typées, variables {count}.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fr, type Dictionary } from './fr';
import { ar } from './ar';
import type { Bilingual, Locale } from '@/config/club';

const dictionaries: Record<Locale, Dictionary> = { fr, ar };
const STORAGE_KEY = 'hanvb.locale';

// Chemins typés : 'home.hero.title' | 'common.save' | …
type Paths<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : T[K] extends readonly unknown[] ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];
export type TKey = Paths<Dictionary>;
type Vars = Record<string, string | number>;

function lookup(dict: Dictionary, key: string): unknown {
  return key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), dict);
}

export function interpolate(s: string, vars?: Vars) {
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`)) : s;
}

export function detectInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'fr' || saved === 'ar') return saved;
  } catch {
    /* navigation privée */
  }
  return typeof navigator !== 'undefined' && navigator.language?.startsWith('ar') ? 'ar' : 'fr';
}

interface I18nCtx {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  setLocale: (l: Locale) => void;
  toggle: () => void;
  t: (key: TKey, vars?: Vars) => string;
  /** Renvoie un tableau du dictionnaire (ex. étapes). */
  tl: (key: TKey) => string[];
  /** Choisit la bonne langue d'un objet bilingue de la config / de la base. */
  pick: (b: Bilingual | { fr?: string | null; ar?: string | null } | null | undefined) => string;
  dict: Dictionary;
  fmtDate: (d: string | Date, opts?: Intl.DateTimeFormatOptions) => string;
  fmtNumber: (n: number) => string;
}

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = dir;
    document.title = dictionaries[locale].meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', dictionaries[locale].meta.description);
  }, [locale, dir]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<I18nCtx>(() => {
    const dict = dictionaries[locale];
    // Chiffres latins conservés en arabe (usage courant au Maroc), calendrier grégorien.
    const intlLocale = locale === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA';
    return {
      locale,
      dir,
      dict,
      setLocale,
      toggle: () => setLocale(locale === 'fr' ? 'ar' : 'fr'),
      t: (key, vars) => {
        const v = lookup(dict, key) ?? lookup(fr, key);
        return typeof v === 'string' ? interpolate(v, vars) : key;
      },
      tl: (key) => {
        const v = lookup(dict, key);
        return Array.isArray(v) ? (v as string[]) : [];
      },
      pick: (b) => (b ? (b[locale] || b.fr || b.ar || '') : ''),
      fmtDate: (d, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => {
        const date = typeof d === 'string' ? new Date(d.length === 10 ? d + 'T00:00:00' : d) : d;
        return new Intl.DateTimeFormat(intlLocale, opts).format(date);
      },
      fmtNumber: (n) => new Intl.NumberFormat(intlLocale).format(n),
    };
  }, [locale, dir, setLocale]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useI18n doit être utilisé dans <I18nProvider>');
  return ctx;
}
