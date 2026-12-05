import { describe, expect, it } from 'vitest';
import { fr } from '@/i18n/fr';
import { ar } from '@/i18n/ar';

/** Liste « a.b.c » de toutes les clés feuilles. */
function keys(o: unknown, p = ''): string[] {
  if (typeof o !== 'object' || o === null || Array.isArray(o)) return [p];
  return Object.entries(o).flatMap(([k, v]) => keys(v, p ? `${p}.${k}` : k));
}
const leaf = (o: unknown, k: string) => k.split('.').reduce<unknown>((x, s) => (x as Record<string, unknown>)?.[s], o);

describe('dictionnaires FR / AR', () => {
  it('ont exactement les mêmes clés', () => expect(keys(ar).sort()).toEqual(keys(fr).sort()));
  it('aucune traduction vide', () => {
    for (const k of keys(fr)) {
      const v = leaf(ar, k);
      if (typeof v === 'string') expect(v.trim(), k).not.toBe('');
    }
  });
  it('mêmes variables {x} dans les deux langues', () => {
    for (const k of keys(fr)) {
      const a = leaf(fr, k);
      const b = leaf(ar, k);
      if (typeof a === 'string' && typeof b === 'string') {
        const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
        expect(vars(b), k).toEqual(vars(a));
      }
    }
  });
  it("aucun texte de démonstration visible", () => {
    const all = JSON.stringify([fr, ar]).toLowerCase();
    expect(all).not.toMatch(/\bdémo\b|\bdemo\b|lorem|à modifier/);
  });
});
