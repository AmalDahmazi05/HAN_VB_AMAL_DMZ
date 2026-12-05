import { describe, expect, it } from 'vitest';
import { toCSV } from '@/lib/export';

describe('export CSV', () => {
  it('BOM UTF-8, séparateur ; et échappement', async () => {
    const blob = toCSV({ name: 's', headers: ['Nom', 'Note'], rows: [['Ben "Ali"', 'a;b'], ['محمد', null]] });
    expect([...new Uint8Array(await blob.arrayBuffer()).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const csv = await blob.text();
    expect(csv).toContain('"Ben ""Ali""";"a;b"');
    expect(csv).toContain('محمد;');
  });
  it('neutralise les formules (injection CSV)', async () => {
    const csv = await toCSV({ name: 's', headers: ['x'], rows: [['=HYPERLINK("http://x")'], ['+1'], ['-2'], ['@cmd']] }).text();
    expect(csv).not.toMatch(/^=|\n=|\n\+|\n-|\n@/m);
  });
  it('dates au format ISO', async () => {
    const csv = await toCSV({ name: 's', headers: ['d'], rows: [[new Date('2026-09-01T00:00:00Z')]] }).text();
    expect(csv).toContain('2026-09-01');
  });
});
