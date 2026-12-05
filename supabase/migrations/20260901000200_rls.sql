-- ════════════════════════════════════════════════════════════════════════════
-- HANVB — 3/5 : SÉCURITÉ AU NIVEAU DES LIGNES (RLS)
-- Règle d'or : la protection est côté SERVEUR. L'interface ne fait qu'en refléter
-- l'état. Aucune table n'a de politique DELETE pour les rôles client : la
-- suppression définitive passe exclusivement par admin_hard_delete_member().
--   • membre     : ses dossiers et ceux de ses enfants (account_id = auth.uid())
--   • entraîneur : les dossiers des catégories qui lui sont confiées
--   • admin      : tout
-- ════════════════════════════════════════════════════════════════════════════

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.coach_categories enable row level security;
alter table public.member_code_counters enable row level security;
alter table public.members enable row level security;
alter table public.member_documents enable row level security;
alter table public.training_sessions enable row level security;
alter table public.session_rsvps enable row level security;
alter table public.attendance enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_reads enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.contact_messages enable row level security;
alter table public.audit_log enable row level security;
alter table public.export_runs enable row level security;

-- Droits de base : anon n'a accès qu'aux contenus publics.
revoke all on all tables in schema public from anon;
grant select on public.announcements, public.gallery_photos to anon;
grant insert on public.contact_messages to anon;
grant select, insert, update on all tables in schema public to authenticated;
revoke update on public.audit_log, public.member_code_counters, public.export_runs from authenticated;
revoke insert on public.audit_log, public.member_code_counters, public.export_runs from authenticated;
grant delete on public.user_roles, public.coach_categories, public.announcement_reads to authenticated;
grant execute on function public.public_stats() to anon, authenticated;

-- ─── profiles ───────────────────────────────────────────────────────────────
create policy "profiles: lecture soi-même ou admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "profiles: mise à jour soi-même ou admin" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
-- Empêche un membre de modifier son e-mail de profil (synchronisé depuis auth.users)
create or replace function public.tg_profiles_guard() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() and new.email is distinct from old.email and auth.uid() is not null then
    new.email := old.email;
  end if;
  return new;
end; $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.tg_profiles_guard();

-- ─── user_roles : lecture des siens ; écriture admin uniquement ────────────
create policy "roles: lecture" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "roles: ajout admin" on public.user_roles for insert to authenticated
  with check (public.is_admin());
create policy "roles: retrait admin" on public.user_roles for delete to authenticated
  using (public.is_admin() and not (user_id = auth.uid() and role = 'admin')); -- un admin ne peut pas se retirer lui-même

-- ─── coach_categories ───────────────────────────────────────────────────────
create policy "coach_cat: lecture" on public.coach_categories for select to authenticated
  using (coach_id = auth.uid() or public.is_admin());
create policy "coach_cat: ajout admin" on public.coach_categories for insert to authenticated with check (public.is_admin());
create policy "coach_cat: retrait admin" on public.coach_categories for delete to authenticated using (public.is_admin());

-- member_code_counters : aucune politique → inaccessible aux clients.

-- ─── members ────────────────────────────────────────────────────────────────
create policy "members: lecture" on public.members for select to authenticated
  using (
    public.is_admin()
    or (deleted_at is null and (account_id = auth.uid() or public.coach_has_category(category)))
  );
create policy "members: création par le titulaire" on public.members for insert to authenticated
  with check (account_id = auth.uid() or public.is_admin());
create policy "members: mise à jour titulaire ou admin" on public.members for update to authenticated
  using ((account_id = auth.uid() and deleted_at is null) or public.is_admin())
  with check (account_id = auth.uid() or public.is_admin());
-- (aucune politique DELETE : suppression définitive via fonction admin)

-- ─── member_documents ───────────────────────────────────────────────────────
create policy "documents: lecture" on public.member_documents for select to authenticated
  using (
    public.is_admin()
    or public.owns_member(member_id)
    -- l'entraîneur ne voit que la PHOTO des joueurs de ses catégories (appel)
    or (doc_type = 'photo' and replaced_at is null and public.can_view_member(member_id))
  );
create policy "documents: dépôt par le titulaire" on public.member_documents for insert to authenticated
  with check (
    public.is_admin()
    or (public.owns_member(member_id)
        and split_part(storage_path, '/', 1) = auth.uid()::text
        and split_part(storage_path, '/', 2) = member_id::text)
  );
create policy "documents: revue admin" on public.member_documents for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ─── training_sessions ──────────────────────────────────────────────────────
create policy "sessions: lecture" on public.training_sessions for select to authenticated
  using (
    public.is_admin()
    or (deleted_at is null and (
          category is null
       or category in (select public.my_categories())
       or public.coach_has_category(category)))
  );
create policy "sessions: création staff" on public.training_sessions for insert to authenticated
  with check (public.is_admin() or (category is not null and public.coach_has_category(category)));
create policy "sessions: modification staff" on public.training_sessions for update to authenticated
  using (public.is_admin() or (category is not null and public.coach_has_category(category)))
  with check (public.is_admin() or (category is not null and public.coach_has_category(category)));

-- ─── session_rsvps ──────────────────────────────────────────────────────────
create policy "rsvp: lecture" on public.session_rsvps for select to authenticated
  using (public.owns_member(member_id) or public.can_view_member(member_id));
create policy "rsvp: réponse du titulaire" on public.session_rsvps for insert to authenticated
  with check (public.owns_member(member_id) and exists (
    select 1 from public.training_sessions s where s.id = session_id and s.deleted_at is null and s.cancelled_at is null));
create policy "rsvp: modification du titulaire" on public.session_rsvps for update to authenticated
  using (public.owns_member(member_id)) with check (public.owns_member(member_id));
grant delete on public.session_rsvps to authenticated;
create policy "rsvp: retrait du titulaire" on public.session_rsvps for delete to authenticated using (public.owns_member(member_id));

-- ─── attendance (appel) ─────────────────────────────────────────────────────
create policy "attendance: lecture" on public.attendance for select to authenticated
  using (public.can_view_member(member_id));
create policy "attendance: appel staff" on public.attendance for insert to authenticated
  with check (public.is_admin() or exists (
    select 1 from public.members m where m.id = member_id and public.coach_has_category(m.category)));
create policy "attendance: correction staff" on public.attendance for update to authenticated
  using (public.is_admin() or exists (select 1 from public.members m where m.id = member_id and public.coach_has_category(m.category)))
  with check (public.is_admin() or exists (select 1 from public.members m where m.id = member_id and public.coach_has_category(m.category)));

-- ─── announcements ──────────────────────────────────────────────────────────
create policy "annonces: publiques" on public.announcements for select to anon, authenticated
  using (deleted_at is null and visibility = 'public' and published_at <= now());
create policy "annonces: membres" on public.announcements for select to authenticated
  using (
    public.is_admin()
    or (deleted_at is null and (
          public.is_staff() and (category is null or public.coach_has_category(category) or author_id = auth.uid())
       or (published_at <= now() and (category is null or category in (select public.my_categories())))))
  );
create policy "annonces: publication staff" on public.announcements for insert to authenticated
  with check (author_id = auth.uid() and (public.is_admin() or (public.is_coach() and (category is null or public.coach_has_category(category)))));
create policy "annonces: modification" on public.announcements for update to authenticated
  using (public.is_admin() or (public.is_coach() and author_id = auth.uid()))
  with check (public.is_admin() or (public.is_coach() and author_id = auth.uid() and (category is null or public.coach_has_category(category))));

create policy "lectures: les siennes" on public.announcement_reads for select to authenticated using (user_id = auth.uid());
create policy "lectures: marquer" on public.announcement_reads for insert to authenticated with check (user_id = auth.uid());
create policy "lectures: retirer" on public.announcement_reads for delete to authenticated using (user_id = auth.uid());

-- ─── gallery_photos ─────────────────────────────────────────────────────────
create policy "galerie: lecture publique" on public.gallery_photos for select to anon, authenticated
  using (deleted_at is null or public.is_admin());
create policy "galerie: ajout admin" on public.gallery_photos for insert to authenticated with check (public.is_admin());
create policy "galerie: modification admin" on public.gallery_photos for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ─── contact_messages ───────────────────────────────────────────────────────
create policy "contact: envoi public" on public.contact_messages for insert to anon, authenticated
  with check (handled_at is null and handled_by is null and deleted_at is null);
create policy "contact: lecture admin" on public.contact_messages for select to authenticated using (public.is_admin());
create policy "contact: traitement admin" on public.contact_messages for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ─── audit_log & export_runs : lecture admin, écriture serveur uniquement ──
create policy "audit: lecture admin" on public.audit_log for select to authenticated using (public.is_admin());
create policy "exports: lecture admin" on public.export_runs for select to authenticated using (public.is_admin());

-- ─── Exécution des fonctions ───────────────────────────────────────────────
revoke execute on function public.admin_hard_delete_member(uuid) from public, anon;
grant execute on function public.admin_hard_delete_member(uuid) to authenticated; -- vérifie is_admin() en interne
revoke execute on function public.member_missing_requirements(uuid) from public, anon;
grant execute on function public.member_missing_requirements(uuid) to authenticated;
grant execute on function public.attendance_stats(text, date, date) to authenticated;
