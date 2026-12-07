/**
 * Données et exports de l'espace admin : liste complète des membres,
 * export Excel / CSV (avec filtres appliqués), ZIP par membre et ZIP de saison.
 */
import { supabase, BUCKETS } from './supabase';
import { ageAt, categoryLabel } from './age';
import { buildZip, toXLSX, type Sheet } from './export';
import { safeFileName } from './utils';
import { positions, type Locale } from '@/config/club';
import type { Member, MemberDocument } from '@/types/db';
import type { Dictionary } from '@/i18n/fr';

export async function fetchAllMembers(includeDeleted: boolean): Promise<Member[]> {
  const all: Member[] = [];
  // Pagination par lots de 1000 (limite PostgREST)
  for (let from = 0; ; from += 1000) {
    let q = supabase.from('members').select('*').order('created_at', { ascending: false }).range(from, from + 999);
    if (!includeDeleted) q = q.is('deleted_at', null);
    const { data, error } = await q;
    if (error) throw error;
    all.push(...((data ?? []) as Member[]));
    if (!data || data.length < 1000) break;
  }
  return all;
}

export function membersSheet(members: Member[], d: Dictionary, locale: Locale): Sheet {
  const r = d.register;
  return {
    name: d.admin.nav.members,
    headers: [
      d.admin.members.columns.code, r.regType, r.lastName, r.firstName, d.sex.label, r.birthDate, d.admin.members.columns.age, r.category, r.height, r.position,
      r.email, r.phone, r.address, r.city, r.guardianName, r.guardianRelation, r.guardianPhone, r.guardianCin, 'CIN', d.admin.members.columns.status,
      d.common.reason, d.admin.detail.submittedAt, d.admin.detail.validatedAt, 'Saison',
    ],
    rows: members.map((m) => [
      m.member_code, r.regTypes[m.registration_type ?? 'new'], m.last_name, m.first_name, m.sex ? d.sex[m.sex] : null, m.birth_date ? new Date(m.birth_date + 'T00:00:00') : null,
      m.birth_date ? ageAt(m.birth_date) : null, categoryLabel(m.category, locale, m.sex), m.height_cm,
      positions.find((p) => p.code === m.position)?.label[locale] ?? m.position, m.email, m.phone, m.address, m.city, m.guardian_name,
      m.guardian_relation ? (d.register.relations as Record<string, string>)[m.guardian_relation] ?? m.guardian_relation : null,
      m.guardian_phone, m.guardian_cin, m.has_cin ? d.common.yes : d.common.no, d.status[m.status], m.status_reason,
      m.submitted_at ? new Date(m.submitted_at) : null, m.validated_at ? new Date(m.validated_at) : null, m.season,
    ]),
  };
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf', 'image/webp': 'webp' };

export function memberFolder(m: Member) {
  return safeFileName(`${m.member_code}_${m.last_name ?? ''}_${m.first_name ?? ''}`);
}

/** Pièces actives de plusieurs dossiers + URL signées (5 min, le temps du ZIP). */
async function signedDocs(memberIds: string[]) {
  const docs: MemberDocument[] = [];
  for (let i = 0; i < memberIds.length; i += 200) {
    const { data, error } = await supabase.from('member_documents').select('*').in('member_id', memberIds.slice(i, i + 200)).is('replaced_at', null).is('deleted_at', null);
    if (error) throw error;
    docs.push(...((data ?? []) as MemberDocument[]));
  }
  const urls = new Map<string, string>();
  for (let i = 0; i < docs.length; i += 100) {
    const { data, error } = await supabase.storage.from(BUCKETS.documents).createSignedUrls(docs.slice(i, i + 100).map((d) => d.storage_path), 300);
    if (error) throw error;
    (data ?? []).forEach((x) => x.signedUrl && x.path && urls.set(x.path, x.signedUrl));
  }
  return docs.map((doc) => ({ doc, url: urls.get(doc.storage_path) })).filter((x) => x.url) as { doc: MemberDocument; url: string }[];
}

/** ZIP d'un membre : toutes ses pièces. */
export async function memberZip(m: Member, d: Dictionary): Promise<Blob> {
  const files = await signedDocs([m.id]);
  return buildZip(files.map(({ doc, url }) => ({ path: `${safeFileName(d.docTypes[doc.doc_type])}.${EXT[doc.mime_type ?? ''] ?? 'bin'}`, url })));
}

/** ZIP de saison : Excel de tous les membres + pièces rangées par membre. */
export async function seasonZip(members: Member[], d: Dictionary, locale: Locale, onProgress: (done: number, total: number) => void): Promise<Blob> {
  const xlsx = await toXLSX([membersSheet(members, d, locale)]);
  const byId = new Map(members.map((m) => [m.id, m]));
  const files = await signedDocs(members.map((m) => m.id));
  return buildZip(
    [
      { path: 'HANVB-membres.xlsx', blob: xlsx },
      ...files.map(({ doc, url }) => ({
        path: `pieces/${memberFolder(byId.get(doc.member_id)!)}/${safeFileName(d.docTypes[doc.doc_type])}.${EXT[doc.mime_type ?? ''] ?? 'bin'}`,
        url,
      })),
    ],
    onProgress,
  );
}
