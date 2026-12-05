/**
 * Calcul de l'âge et proposition de catégorie.
 * S'appuie UNIQUEMENT sur `categories` (catégories fonctionnelles) de la config,
 * jamais sur `homeCats` (vitrine de l'accueil).
 */
import { categories, season, uploadRules, type Category, type CategoryCode, type Locale, type Sex } from '@/config/club';

/** Âge en années révolues à une date donnée (par défaut : aujourd'hui). */
export function ageAt(birthDate: string | Date, at: Date = new Date()): number {
  const b = typeof birthDate === 'string' ? new Date(birthDate + (birthDate.length === 10 ? 'T00:00:00' : '')) : birthDate;
  if (Number.isNaN(b.getTime())) return NaN;
  let age = at.getFullYear() - b.getFullYear();
  const m = at.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && at.getDate() < b.getDate())) age--;
  return age;
}

/** Âge utilisé pour la catégorie (date de référence de la saison si définie). */
export function categoryAge(birthDate: string | Date, now: Date = new Date()): number {
  const ref = season.ageReferenceDate ? new Date(season.ageReferenceDate + 'T00:00:00') : now;
  return ageAt(birthDate, ref);
}

export function isMinor(birthDate: string | Date, now: Date = new Date()): boolean {
  const a = ageAt(birthDate, now);
  return Number.isFinite(a) && a < uploadRules.adultAge;
}

/** Catégorie proposée pour un âge et un sexe donnés, selon les règles de la config. */
export function suggestCategory(birthDate: string | Date, sex: Sex, list: Category[] = categories, now?: Date): Category | null {
  const age = categoryAge(birthDate, now);
  if (!Number.isFinite(age) || age < 0) return null;
  return (
    list.find(
      (c) => (c.sex === null || c.sex === sex) && (c.minAge === undefined || age >= c.minAge) && (c.maxAge === undefined || age <= c.maxAge),
    ) ?? null
  );
}

export function getCategory(code: string | null | undefined): Category | undefined {
  return categories.find((c) => c.code === code);
}

/** Libellé d'une catégorie, genré si possible (Cadet / Cadette…). */
export function categoryLabel(code: string | null | undefined, locale: Locale, sex?: Sex | null): string {
  const c = getCategory(code);
  if (!c) return code ?? '';
  if (sex && c.labelBySex?.[sex]) return c.labelBySex[sex]![locale];
  return c.label[locale];
}

/** Catégories compatibles avec un sexe (pour le sélecteur manuel). */
export function categoriesForSex(sex: Sex | undefined): Category[] {
  return categories.filter((c) => !sex || c.sex === null || c.sex === sex);
}

export const categoryCodes = categories.map((c) => c.code) as CategoryCode[];
