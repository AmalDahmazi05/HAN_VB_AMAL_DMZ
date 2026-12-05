/**
 * Schémas de validation (zod). Les messages sont des CLÉS i18n, traduites à
 * l'affichage : les erreurs apparaissent donc en français ou en arabe.
 */
import { z } from 'zod';
import { ageAt } from './age';
import { isValidMoroccanPhone } from './utils';
import { uploadRules } from '@/config/club';

const req = (max = 120) => z.string().trim().min(1, 'validation.required').max(max, 'validation.max');
const phone = z.string().trim().min(1, 'validation.required').refine(isValidMoroccanPhone, 'validation.phone');
/** CIN marocaine : 1 ou 2 lettres suivies de 3 à 6 chiffres (ex. S123456, AB12345). */
export const CIN_RE = /^[A-Za-z]{1,2}\d{3,6}$/;

export const memberInfoSchema = z
  .object({
    last_name: req(80),
    first_name: req(80),
    sex: z.enum(['M', 'F'], { message: 'validation.required' }),
    birth_date: z
      .string()
      .min(1, 'validation.required')
      .refine((v) => !Number.isNaN(new Date(v).getTime()), 'validation.date')
      .refine((v) => new Date(v) <= new Date(), 'validation.future')
      .refine((v) => ageAt(v) >= 5, 'validation.tooYoung')
      .refine((v) => ageAt(v) <= 90, 'validation.tooOld'),
    category: z.string().min(1, 'validation.required'),
    height_cm: z.coerce.number({ message: 'validation.height' }).int('validation.height').min(80, 'validation.height').max(230, 'validation.height'),
    position: z.string().max(40).optional().or(z.literal('')),
    email: z.string().trim().min(1, 'validation.required').email('validation.email').max(160, 'validation.max'),
    phone,
    address: req(250),
    city: req(80),
    guardian_name: z.string().trim().max(120).optional().or(z.literal('')),
    guardian_relation: z.string().max(40).optional().or(z.literal('')),
    guardian_phone: z.string().trim().max(30).optional().or(z.literal('')),
    guardian_cin: z.string().trim().max(20).optional().or(z.literal('')),
  })
  .superRefine((v, ctx) => {
    // Tuteur légal obligatoire pour les mineurs
    if (!v.birth_date || ageAt(v.birth_date) >= uploadRules.adultAge) return;
    if (!v.guardian_name?.trim()) ctx.addIssue({ code: 'custom', path: ['guardian_name'], message: 'validation.required' });
    if (!v.guardian_relation) ctx.addIssue({ code: 'custom', path: ['guardian_relation'], message: 'validation.required' });
    if (!v.guardian_phone?.trim()) ctx.addIssue({ code: 'custom', path: ['guardian_phone'], message: 'validation.required' });
    else if (!isValidMoroccanPhone(v.guardian_phone)) ctx.addIssue({ code: 'custom', path: ['guardian_phone'], message: 'validation.phone' });
    if (!v.guardian_cin?.trim()) ctx.addIssue({ code: 'custom', path: ['guardian_cin'], message: 'validation.required' });
    else if (!CIN_RE.test(v.guardian_cin.trim())) ctx.addIssue({ code: 'custom', path: ['guardian_cin'], message: 'validation.cin' });
  });

export type MemberInfo = z.input<typeof memberInfoSchema>;

/** Contrôle d'un fichier avant envoi (type + taille). Renvoie une clé d'erreur ou null. */
export function checkFile(file: File): 'validation.fileType' | 'validation.fileTooBig' | null {
  if (!uploadRules.accept.includes(file.type)) return 'validation.fileType';
  if (file.size > uploadRules.maxBytes) return 'validation.fileTooBig';
  return null;
}
