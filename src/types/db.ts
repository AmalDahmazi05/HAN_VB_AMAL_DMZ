/** Types des lignes de la base (miroir de supabase/migrations). */
import type { CategoryCode, Sex } from '@/config/club';

export type AppRole = 'member' | 'coach' | 'admin';
export type MemberStatus = 'draft' | 'pending' | 'validated' | 'incomplete' | 'refused';
export type DocType = 'photo' | 'cin_front' | 'cin_back' | 'birth_certificate' | 'parental_authorization' | 'medical_certificate';
export type DocStatus = 'pending' | 'accepted' | 'rejected';
export type SessionType = 'training' | 'match' | 'tournament' | 'meeting';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type RsvpResponse = 'present' | 'absent';

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  locale: 'fr' | 'ar';
  created_at: string;
}

export interface Member {
  id: string;
  member_code: string;
  account_id: string | null;
  season: string;
  first_name: string | null;
  last_name: string | null;
  sex: Sex | null;
  birth_date: string | null;
  category: CategoryCode | null;
  height_cm: number | null;
  position: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  has_cin: boolean;
  /** Nouvelle inscription ou réinscription d'un ancien joueur. */
  registration_type: RegistrationType;
  guardian_name: string | null;
  guardian_relation: string | null;
  guardian_phone: string | null;
  guardian_cin: string | null;
  status: MemberStatus;
  status_reason: string | null;
  status_changed_at: string | null;
  submitted_at: string | null;
  validated_at: string | null;
  consent_rules: boolean;
  consent_data: boolean;
  consent_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface MemberDocument {
  id: string;
  member_id: string;
  doc_type: DocType;
  storage_path: string;
  file_name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  status: DocStatus;
  review_note: string | null;
  created_at: string;
  replaced_at: string | null;
}

export interface TrainingSession {
  id: string;
  title: string;
  type: SessionType;
  category: CategoryCode | null;
  starts_at: string;
  ends_at: string | null;
  location_key: string;
  location_other: string | null;
  notes: string | null;
  recurrence_group: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  created_by: string | null;
}

export interface Announcement {
  id: string;
  title_fr: string | null;
  title_ar: string | null;
  body_fr: string | null;
  body_ar: string | null;
  image_path: string | null;
  category: CategoryCode | null;
  visibility: 'public' | 'members';
  important: boolean;
  pinned: boolean;
  notify_email: boolean;
  author_id: string | null;
  published_at: string;
}

export interface GalleryPhoto {
  id: string;
  storage_path: string;
  caption_fr: string | null;
  caption_ar: string | null;
  sort_order: number;
  created_at: string;
}

export type KitOrderStatus = 'pending' | 'confirmed' | 'ready' | 'delivered' | 'cancelled';
export interface KitOrder {
  id: string;
  member_id: string | null;
  account_id: string | null;
  buyer_name: string | null;
  buyer_phone: string | null;
  buyer_email: string | null;
  /** Acheteur externe au club (null si la commande est rattachée à un joueur). */
  buyer_external: boolean | null;
  kit: string;
  size: string;
  quantity: number;
  note: string | null;
  status: KitOrderStatus;
  status_changed_at: string | null;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  locale: 'fr' | 'ar';
  created_at: string;
  handled_at: string | null;
}

export interface AuditEntry {
  id: number;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AttendanceStat {
  member_id: string;
  member_code: string;
  first_name: string;
  last_name: string;
  category: string;
  sessions: number;
  present: number;
  late: number;
  excused: number;
  absent: number;
  rate: number | null;
}

/** Pièces d'un dossier, dans l'ordre d'affichage. */
export const DOC_ORDER: DocType[] = ['photo', 'cin_front', 'cin_back', 'birth_certificate', 'parental_authorization', 'medical_certificate'];

export type RegistrationType = 'new' | 'renewal';

/** Pièces exigées pour un dossier (règles identiques au contrôle serveur).
 *  Réinscription d'un ancien joueur : certificat médical uniquement. */
export function requiredDocs(m: { has_cin: boolean; minor: boolean; registration_type?: RegistrationType }): DocType[] {
  if (m.registration_type === 'renewal') return ['medical_certificate'];
  const list: DocType[] = ['photo'];
  if (m.has_cin) list.push('cin_front', 'cin_back');
  else list.push('birth_certificate');
  if (m.minor) list.push('parental_authorization');
  list.push('medical_certificate');
  return list;
}
