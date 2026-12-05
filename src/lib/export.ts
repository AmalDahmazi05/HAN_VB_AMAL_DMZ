/**
 * Exports CSV / Excel / ZIP générés dans le navigateur de l'admin.
 * Les librairies lourdes (Excel, ZIP) ne sont chargées qu'au moment de l'export.
 */
import { downloadBlob } from './utils';

export type Cell = string | number | boolean | Date | null | undefined;
export interface Sheet {
  name: string;
  headers: string[];
  rows: Cell[][];
}

/** CSV compatible Excel (séparateur « ; », BOM UTF-8 pour les accents et l'arabe). */
export function toCSV(sheet: Sheet): Blob {
  const esc = (v: Cell) => {
    if (v === null || v === undefined) return '';
    const s = v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
    // Neutralise les formules (injection CSV) et échappe les guillemets
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const lines = [sheet.headers, ...sheet.rows].map((r) => r.map(esc).join(';'));
  return new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
}

/** Classeur Excel (.xlsx), une feuille par élément. */
export async function toXLSX(sheets: Sheet[]): Promise<Blob> {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const data = sheets.map((s) => ({
    sheet: s.name.slice(0, 31),
    data: [
      s.headers.map((h) => ({ value: h, fontWeight: 'bold' as const, backgroundColor: '#14573A', textColor: '#FFFFFF' })),
      ...s.rows.map((r) => r.map((v) => (v === undefined ? null : v instanceof Date ? { value: v, type: Date, format: 'dd/mm/yyyy' } : v))),
    ],
    columns: s.headers.map((h) => ({ width: Math.min(40, Math.max(12, h.length + 4)) })),
    stickyRowsCount: 1,
  }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (writeExcelFile as any)(data).toBlob();
}

export async function downloadCSV(sheet: Sheet, fileName: string) {
  downloadBlob(toCSV(sheet), fileName.endsWith('.csv') ? fileName : fileName + '.csv');
}

export async function downloadXLSX(sheets: Sheet[], fileName: string) {
  downloadBlob(await toXLSX(sheets), fileName.endsWith('.xlsx') ? fileName : fileName + '.xlsx');
}

/** Construit un ZIP à partir de fichiers distants (URL signées) et de blobs locaux. */
export async function buildZip(
  entries: { path: string; url?: string; blob?: Blob }[],
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  let done = 0;
  // Téléchargements par lots de 4 pour ménager la connexion
  for (let i = 0; i < entries.length; i += 4) {
    await Promise.all(
      entries.slice(i, i + 4).map(async (e) => {
        try {
          const blob = e.blob ?? (await (await fetch(e.url!)).blob());
          zip.file(e.path, blob);
        } catch {
          zip.file(e.path + '.ERREUR.txt', 'Fichier inaccessible au moment de l’export.');
        } finally {
          onProgress?.(++done, entries.length);
        }
      }),
    );
  }
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}

export const today = () => new Date().toISOString().slice(0, 10);
