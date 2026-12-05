import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Fusionne des classes Tailwind (convention shadcn/ui). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formate une taille de fichier lisible. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
}

/** Normalise un numéro marocain au format +212XXXXXXXXX. */
export function normalizeMoroccanPhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, '');
  if (digits.startsWith('+212')) return '+212' + digits.slice(4).replace(/^0/, '');
  if (digits.startsWith('00212')) return '+212' + digits.slice(5).replace(/^0/, '');
  if (digits.startsWith('212')) return '+212' + digits.slice(3).replace(/^0/, '');
  if (digits.startsWith('0')) return '+212' + digits.slice(1);
  return digits.startsWith('+') ? digits : '+212' + digits;
}

export function isValidMoroccanPhone(input: string): boolean {
  return /^\+212[5-7]\d{8}$/.test(normalizeMoroccanPhone(input));
}

/** Format d'identifiant membre stable : HANVB-AAAA-0001. */
export const MEMBER_CODE_RE = /^HANVB-\d{4}-\d{4,}$/;

/** Déclenche le téléchargement d'un Blob dans le navigateur. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Nom de fichier sûr (sans accents ni caractères spéciaux). */
export function safeFileName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
