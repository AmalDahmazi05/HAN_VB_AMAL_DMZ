-- ════════════════════════════════════════════════════════════════════════════
-- HANVB — 4/5 : STOCKAGE DES FICHIERS
--   member-documents (PRIVÉ)  : {account_id}/{member_id}/{doc_type}-{horodatage}.{ext}
--                               accès par URL signées de courte durée, titulaire + admin
--                               (+ photo pour l'entraîneur de la catégorie)
--   gallery          (public) : photos de la galerie, écriture admin
--   announcements    (public) : images des annonces, écriture staff
--   exports          (PRIVÉ)  : exports hebdomadaires (Excel + ZIP), lecture admin
-- Aucun cycle de vie / expiration n'est configuré : les fichiers sont permanents.
-- ════════════════════════════════════════════════════════════════════════════

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('member-documents', 'member-documents', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('gallery', 'gallery', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('announcements', 'announcements', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('exports', 'exports', false, null, null)
on conflict (id) do nothing;

-- L'entraîneur peut-il lire ce fichier ? (uniquement la photo active d'un joueur de sa catégorie)
create or replace function public.coach_can_read_object(_name text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.member_documents d
    join public.members m on m.id = d.member_id
    where d.storage_path = _name and d.doc_type = 'photo' and d.replaced_at is null
      and m.deleted_at is null and public.coach_has_category(m.category)
  );
$$;

-- ─── member-documents ───────────────────────────────────────────────────────
create policy "docs: lecture titulaire/admin/coach-photo" on storage.objects for select to authenticated
  using (
    bucket_id = 'member-documents' and (
      public.is_admin()
      or ((storage.foldername(name))[1] = auth.uid()::text and public.owns_member(public.try_uuid((storage.foldername(name))[2])))
      or public.coach_can_read_object(name)
    )
  );
create policy "docs: dépôt titulaire" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'member-documents' and (
      public.is_admin()
      or ((storage.foldername(name))[1] = auth.uid()::text and public.owns_member(public.try_uuid((storage.foldername(name))[2])))
    )
  );
-- Pas d'écrasement ni de suppression par le membre : un remplacement crée un NOUVEAU fichier.
create policy "docs: suppression admin" on storage.objects for delete to authenticated
  using (bucket_id = 'member-documents' and public.is_admin());

-- ─── gallery ────────────────────────────────────────────────────────────────
create policy "gallery: lecture" on storage.objects for select to anon, authenticated using (bucket_id = 'gallery');
create policy "gallery: ajout admin" on storage.objects for insert to authenticated with check (bucket_id = 'gallery' and public.is_admin());
create policy "gallery: suppression admin" on storage.objects for delete to authenticated using (bucket_id = 'gallery' and public.is_admin());

-- ─── announcements ──────────────────────────────────────────────────────────
create policy "ann-img: lecture" on storage.objects for select to anon, authenticated using (bucket_id = 'announcements');
create policy "ann-img: ajout staff" on storage.objects for insert to authenticated with check (bucket_id = 'announcements' and public.is_staff());
create policy "ann-img: suppression admin" on storage.objects for delete to authenticated using (bucket_id = 'announcements' and public.is_admin());

-- ─── exports ────────────────────────────────────────────────────────────────
-- Écriture par l'Edge Function (clé service_role, qui contourne RLS). Lecture admin.
create policy "exports: lecture admin" on storage.objects for select to authenticated using (bucket_id = 'exports' and public.is_admin());
