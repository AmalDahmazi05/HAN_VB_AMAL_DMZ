import { describe, expect, it } from 'vitest';
import { memberInfoSchema, checkFile, CIN_RE } from '@/lib/validation';
import { isValidMoroccanPhone, normalizeMoroccanPhone, MEMBER_CODE_RE, safeFileName } from '@/lib/utils';

const adult = {
  last_name: 'Benali', first_name: 'Sara', sex: 'F', birth_date: '1999-03-02', category: 'senior_f', height_cm: '172',
  position: '', email: 'sara@example.org', phone: '0612345678', address: '12 rue X', city: 'Nador',
  guardian_name: '', guardian_relation: '', guardian_phone: '', guardian_cin: '',
};

describe('téléphone marocain', () => {
  it.each(['0612345678', '+212612345678', '00212 6 12 34 56 78', '212712345678', '0537123456'])('%s valide', (p) => expect(isValidMoroccanPhone(p)).toBe(true));
  it.each(['12345', '0812345678', '+33612345678'])('%s invalide', (p) => expect(isValidMoroccanPhone(p)).toBe(false));
  it('normalise au format +212', () => expect(normalizeMoroccanPhone('06 12 34 56 78')).toBe('+212612345678'));
});

describe('fiche joueur', () => {
  it('accepte un adulte sans tuteur', () => expect(memberInfoSchema.safeParse(adult).success).toBe(true));
  it('exige le tuteur pour un mineur', () => {
    const r = memberInfoSchema.safeParse({ ...adult, birth_date: '2013-05-05', category: 'minime' });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(['guardian_name', 'guardian_relation', 'guardian_phone', 'guardian_cin']));
  });
  it('accepte un mineur avec tuteur complet', () => {
    const r = memberInfoSchema.safeParse({ ...adult, birth_date: '2013-05-05', category: 'minime', guardian_name: 'Karim Benali', guardian_relation: 'father', guardian_phone: '0661000000', guardian_cin: 'S123456' });
    expect(r.success).toBe(true);
  });
  it('messages = clés i18n', () => {
    const r = memberInfoSchema.safeParse({ ...adult, email: 'x' });
    expect(r.success ? '' : r.error.issues[0].message).toBe('validation.email');
  });
  it('refuse une taille hors limites et une date future', () => {
    expect(memberInfoSchema.safeParse({ ...adult, height_cm: '20' }).success).toBe(false);
    expect(memberInfoSchema.safeParse({ ...adult, birth_date: '2999-01-01' }).success).toBe(false);
  });
  it('format CIN', () => {
    expect(CIN_RE.test('S123456')).toBe(true);
    expect(CIN_RE.test('AB1234')).toBe(true);
    expect(CIN_RE.test('123456')).toBe(false);
  });
});

describe('fichiers', () => {
  const f = (type: string, size: number) => new File([new Uint8Array(size)], 'x', { type });
  it('types et taille', () => {
    expect(checkFile(f('application/pdf', 1000))).toBeNull();
    expect(checkFile(f('image/gif', 1000))).toBe('validation.fileType');
    expect(checkFile(f('image/jpeg', 6 * 1024 * 1024))).toBe('validation.fileTooBig');
  });
  it('noms de fichiers sûrs', () => expect(safeFileName('Élodie / dossier:1')).not.toMatch(/[/:]/));
});

describe('identifiant membre', () => {
  it('HANVB-AAAA-0001', () => {
    expect(MEMBER_CODE_RE.test('HANVB-2026-0001')).toBe(true);
    expect(MEMBER_CODE_RE.test('HANVB-26-1')).toBe(false);
  });
});
