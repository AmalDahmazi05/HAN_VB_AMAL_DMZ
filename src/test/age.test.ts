import { describe, expect, it } from 'vitest';
import { ageAt, categoryAge, isMinor, suggestCategory, categoryLabel } from '@/lib/age';
import { categories, homeCats, season } from '@/config/club';

const ref = new Date(season.ageReferenceDate + 'T00:00:00');
/** Date de naissance donnant `age` ans à la date de référence de la saison. */
const born = (age: number) => `${ref.getFullYear() - age}-06-15`;

describe('âge', () => {
  it('compte les années révolues', () => {
    expect(ageAt('2010-06-15', new Date('2026-06-14T12:00:00'))).toBe(15);
    expect(ageAt('2010-06-15', new Date('2026-06-15T12:00:00'))).toBe(16);
  });
  it('détecte les mineurs (< 18 ans)', () => {
    expect(isMinor('2010-01-01', new Date('2027-12-31'))).toBe(true);
    expect(isMinor('2008-01-01', new Date('2026-12-05'))).toBe(false);
  });
  it('utilise la date de référence de la saison', () => {
    expect(categoryAge(born(14))).toBe(14);
  });
});

describe('catégorie proposée (catégories fonctionnelles)', () => {
  it.each([
    [8, 'M', 'minime'],
    [14, 'F', 'minime'],
    [15, 'F', 'cadet'],
    [16, 'M', 'cadet'],
    [17, 'M', 'junior'],
    [18, 'F', 'junior'],
    [19, 'M', 'senior_m'],
    [30, 'F', 'senior_f'],
  ] as const)('%i ans, sexe %s → %s', (age, sex, code) => {
    expect(suggestCategory(born(age), sex)?.code).toBe(code);
  });
  it.each([
    ['2014-03-01', 'minime'], ['2012-12-31', 'minime'], ['2011-01-01', 'cadet'], ['2010-06-15', 'cadet'],
    ['2009-01-01', 'junior'], ['2008-12-31', 'junior'], ['2007-12-31', 'senior_m'], ['1995-05-05', 'senior_m'],
  ] as const)('né le %s → %s (saison 2026-2027)', (birth, code) => {
    expect(suggestCategory(birth, 'M')?.code).toBe(code);
  });
  it("renvoie null pour une date invalide", () => {
    expect(suggestCategory('pas-une-date', 'M')).toBeNull();
  });
  it('libellés genrés et bilingues', () => {
    expect(categoryLabel('cadet', 'fr', 'F')).toMatch(/Cadette/);
    expect(categoryLabel('senior_f', 'ar')).toBeTruthy();
  });
  it("la vitrine de l'accueil est indépendante des règles d'inscription", () => {
    expect(homeCats.length).toBeGreaterThan(0);
    expect(categories.map((c) => c.code)).toEqual(['minime', 'cadet', 'junior', 'senior_m', 'senior_f']);
  });
});
