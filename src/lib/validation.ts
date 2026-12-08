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
/**
 * Nom / prénom / ville : lettres uniquement (latines avec accents ou arabes),
 * séparées par un espace, un tiret ou une apostrophe (ex. « Aït-Ali », « El Idrissi », « عبد الله »).
 * Pas de chiffres ni de symboles, au moins 2 lettres.
 */
export const NAME_RE = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u;
export const isValidName = (v: string) => {
  const s = v.trim().replace(/\s+/g, ' ');
  return NAME_RE.test(s) && (s.match(/\p{L}/gu)?.length ?? 0) >= 2;
};
/** Champ texte « nom » obligatoire. */
export const nameField = (max = 80) => req(max).refine(isValidName, 'validation.lettersOnly');
/** Nom complet : au moins un prénom et un nom. */
export const fullNameField = nameField(120).refine((v) => v.trim().split(/\s+/).length >= 2, 'validation.fullName');

/** Domaines d'adresses e-mail jetables (temporaires) refusés. */
const DISPOSABLE_DOMAINS = new Set([
  'yopmail.com', 'yopmail.fr', 'yopmail.net', 'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'sharklasers.com',
  'grr.la', '10minutemail.com', '10minutemail.net', 'temp-mail.org', 'tempmail.com', 'tempmail.net', 'tempmailo.com',
  'throwawaymail.com', 'trashmail.com', 'trashmail.de', 'getnada.com', 'nada.email', 'maildrop.cc', 'dispostable.com',
  'fakeinbox.com', 'mintemail.com', 'mohmal.com', 'emailondeck.com', 'mailnesia.com', 'spamgourmet.com', 'moakt.com',
  'tmpmail.org', 'tmpmail.net', 'mail.tm', 'mail.gw', 'discard.email', 'burnermail.io', 'inboxkitten.com', 'jetable.org',
  'mytemp.email', 'tempr.email', 'emailfake.com', 'crazymailing.com', 'luxusmail.org', 'minuteinbox.com', 'cs.email',
]);
export const isDisposableEmail = (v: string) => DISPOSABLE_DOMAINS.has(v.trim().toLowerCase().split('@')[1] ?? '');
/** Adresse e-mail valide et non jetable. */
export const emailField = z
  .string()
  .trim()
  .min(1, 'validation.required')
  .email('validation.email')
  .max(160, 'validation.max')
  .refine((v) => !isDisposableEmail(v), 'validation.disposableEmail');

/** CIN marocaine : 1 ou 2 lettres suivies de 3 à 6 chiffres (ex. S123456, AB12345). */
export const CIN_RE = /^[A-Za-z]{1,2}\d{3,6}$/;

export const memberInfoSchema = z
  .object({
    last_name: nameField(80),
    first_name: nameField(80),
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
    email: emailField,
    phone,
    address: req(250),
    city: nameField(80),
    guardian_name: z.string().trim().max(120).optional().or(z.literal('')),
    guardian_relation: z.string().max(40).optional().or(z.literal('')),
    guardian_phone: z.string().trim().max(30).optional().or(z.literal('')),
    guardian_cin: z.string().trim().max(20).optional().or(z.literal('')),
  })
  .superRefine((v, ctx) => {
    // Tuteur légal obligatoire pour les mineurs
    if (!v.birth_date || ageAt(v.birth_date) >= uploadRules.adultAge) return;
    if (!v.guardian_name?.trim()) ctx.addIssue({ code: 'custom', path: ['guardian_name'], message: 'validation.required' });
    else if (!isValidName(v.guardian_name)) ctx.addIssue({ code: 'custom', path: ['guardian_name'], message: 'validation.lettersOnly' });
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
