/**
 * Gestion des pièces justificatives : compression, envoi dans le bucket PRIVÉ,
 * enregistrement en base. Un remplacement crée un NOUVEAU fichier ; l'ancien est
 * conservé (marqué « remplacé » par la base), rien n'est jamais écrasé.
 */
import imageCompression from 'browser-image-compression';
import { supabase, BUCKETS } from './supabase';
import { uploadRules } from '@/config/club';
import type { DocType, MemberDocument } from '@/types/db';

/** Compresse les images (JPG/PNG) côté navigateur ; les PDF sont laissés tels quels. */
export async function prepareFile(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  if (file.size <= 400 * 1024) return file;
  const out = await imageCompression(file, {
    maxSizeMB: uploadRules.compressTargetMB,
    maxWidthOrHeight: uploadRules.compressMaxDimension,
    useWebWorker: true,
    fileType: 'image/jpeg', // le JPEG compresse bien mieux les photos de documents
    initialQuality: 0.82,
  });
  const name = file.name.replace(/\.(png|jpe?g)$/i, '') + '.jpg';
  return new File([out], name, { type: 'image/jpeg' });
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf', 'image/webp': 'webp' };

export async function uploadMemberDocument(params: { accountId: string; memberId: string; docType: DocType; file: File }): Promise<MemberDocument> {
  const { accountId, memberId, docType, file } = params;
  const path = `${accountId}/${memberId}/${docType}-${Date.now()}.${EXT[file.type] ?? 'bin'}`;
  const up = await supabase.storage.from(BUCKETS.documents).upload(path, file, { contentType: file.type, upsert: false, cacheControl: '3600' });
  if (up.error) throw up.error;
  const { data, error } = await supabase
    .from('member_documents')
    .insert({ member_id: memberId, doc_type: docType, storage_path: path, file_name: file.name.slice(0, 200), mime_type: file.type, size_bytes: file.size })
    .select()
    .single();
  if (error) throw error;
  return data as MemberDocument;
}

/** Pièces actives (non remplacées) d'un dossier. */
export async function fetchActiveDocuments(memberId: string): Promise<MemberDocument[]> {
  const { data, error } = await supabase
    .from('member_documents')
    .select('*')
    .eq('member_id', memberId)
    .is('replaced_at', null)
    .is('deleted_at', null)
    .order('created_at');
  if (error) throw error;
  return (data ?? []) as MemberDocument[];
}
