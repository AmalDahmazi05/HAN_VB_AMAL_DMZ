-- ════════════════════════════════════════════════════════════════════════════
-- HANVB — 2/5 : FONCTIONS & DÉCLENCHEURS
-- Toutes les fonctions SECURITY DEFINER fixent search_path = '' (bonne pratique
-- Supabase) et qualifient chaque objet par son schéma.
-- ════════════════════════════════════════════════════════════════════════════

-- ─── Rôles ──────────────────────────────────────────────────────────────────
-- SECURITY DEFINER : évite la récursion RLS quand une politique consulte user_roles.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select public.has_role(auth.uid(), 'admin'); $$;

create or replace function public.is_coach()
returns boolean language sql stable security definer set search_path = ''
as $$ select public.has_role(auth.uid(), 'coach'); $$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = ''
as $$ select public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'coach'); $$;

-- L'entraîneur courant a-t-il cette catégorie en charge ?
create or replace function public.coach_has_category(_category text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.has_role(auth.uid(), 'coach')
     and exists (select 1 from public.coach_categories where coach_id = auth.uid() and category = _category);
$$;

-- Le compte courant est-il titulaire de ce dossier ?
create or replace function public.owns_member(_member_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.members where id = _member_id and account_id = auth.uid() and deleted_at is null);
$$;

-- Le compte courant peut-il voir ce dossier (titulaire, admin, entraîneur de la catégorie) ?
create or replace function public.can_view_member(_member_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1 from public.members m
    where m.id = _member_id and m.deleted_at is null
      and (m.account_id = auth.uid() or public.coach_has_category(m.category))
  );
$$;

-- Catégories des dossiers du compte courant (pour planning et annonces)
create or replace function public.my_categories()
returns setof text language sql stable security definer set search_path = ''
as $$
  select distinct category from public.members
  where account_id = auth.uid() and deleted_at is null and category is not null;
$$;

create or replace function public.try_uuid(_t text)
returns uuid language plpgsql immutable set search_path = ''
as $$ begin return _t::uuid; exception when others then return null; end; $$;

-- ─── Audit ──────────────────────────────────────────────────────────────────
create or replace function public.write_audit(_action text, _entity text, _entity_id text, _details jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_email text;
begin
  select email into v_email from public.profiles where id = auth.uid();
  insert into public.audit_log (actor_id, actor_email, action, entity, entity_id, details)
  values (auth.uid(), v_email, _action, _entity, _entity_id, coalesce(_details, '{}'::jsonb));
end;
$$;
revoke execute on function public.write_audit(text, text, text, jsonb) from public, anon, authenticated;

-- Déclencheur d'audit générique : enregistre l'opération et la LISTE des colonnes
-- modifiées (pas leurs valeurs : aucune donnée personnelle dans le journal),
-- sauf les champs de statut, utiles au suivi.
create or replace function public.tg_audit()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_id text;
  v_changed text[];
  v_details jsonb := '{}'::jsonb;
  v_action text;
begin
  if tg_op = 'DELETE' then
    v_id := (to_jsonb(old) ->> 'id');
    v_action := 'delete';
  else
    v_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'session_id', to_jsonb(new) ->> 'user_id');
    v_action := lower(tg_op);
  end if;

  if tg_op = 'UPDATE' then
    select array_agg(n.key order by n.key) into v_changed
    from jsonb_each(to_jsonb(new)) n
    join jsonb_each(to_jsonb(old)) o using (key)
    where n.value is distinct from o.value and n.key not in ('updated_at');
    if v_changed is null then return new; end if;
    v_details := jsonb_build_object('changed', v_changed);
    if 'deleted_at' = any (v_changed) then
      v_action := case when (to_jsonb(new) ->> 'deleted_at') is null then 'restore' else 'archive' end;
    end if;
    if 'status' = any (v_changed) then
      v_details := v_details || jsonb_build_object('from', to_jsonb(old) ->> 'status', 'to', to_jsonb(new) ->> 'status');
    end if;
  end if;

  if tg_table_name = 'user_roles' or tg_table_name = 'coach_categories' then
    v_details := v_details || jsonb_build_object(
      'user', coalesce(to_jsonb(new) ->> 'user_id', to_jsonb(old) ->> 'user_id', to_jsonb(new) ->> 'coach_id', to_jsonb(old) ->> 'coach_id'),
      'value', coalesce(to_jsonb(new) ->> 'role', to_jsonb(old) ->> 'role', to_jsonb(new) ->> 'category', to_jsonb(old) ->> 'category'));
  elsif tg_table_name = 'member_documents' then
    v_details := v_details || jsonb_build_object('member_id', coalesce(to_jsonb(new) ->> 'member_id', to_jsonb(old) ->> 'member_id'),
      'doc_type', coalesce(to_jsonb(new) ->> 'doc_type', to_jsonb(old) ->> 'doc_type'));
  elsif tg_table_name = 'members' then
    v_details := v_details || jsonb_build_object('member_code', coalesce(to_jsonb(new) ->> 'member_code', to_jsonb(old) ->> 'member_code'));
  end if;

  perform public.write_audit(v_action, tg_table_name, v_id, v_details);
  return coalesce(new, old);
end;
$$;

-- ─── updated_at automatique ────────────────────────────────────────────────
create or replace function public.tg_touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end; $$;

-- ─── Création de compte : profil + rôle « membre » ─────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, locale)
  values (
    new.id,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), ''),
    new.email,
    case when new.raw_user_meta_data ->> 'locale' = 'ar' then 'ar' else 'fr' end
  )
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'member') on conflict do nothing;
  return new;
end;
$$;

create or replace function public.handle_user_email_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email, updated_at = now() where id = new.id;
  end if;
  return new;
end;
$$;

-- ─── Identifiant membre HANVB-AAAA-0001 ────────────────────────────────────
create or replace function public.next_member_code()
returns text language plpgsql security definer set search_path = ''
as $$
declare
  v_year int := extract(year from now())::int;
  v_n int;
begin
  insert into public.member_code_counters as c (year, last_value) values (v_year, 1)
  on conflict (year) do update set last_value = c.last_value + 1
  returning last_value into v_n;
  return 'HANVB-' || v_year || '-' || lpad(v_n::text, 4, '0');
end;
$$;
revoke execute on function public.next_member_code() from public, anon, authenticated;

-- ─── Complétude d'un dossier (contrôle serveur, utilisé à l'envoi) ─────────
-- Renvoie la liste des éléments manquants (codes stables, traduits côté client).
create or replace function public.member_missing_requirements(_member_id uuid)
returns text[] language plpgsql stable security definer set search_path = ''
as $$
declare
  m public.members;
  v_missing text[] := '{}';
  v_minor boolean;
  v_docs public.doc_type[];
begin
  select * into m from public.members where id = _member_id;
  if not found then return array['not_found']; end if;
  if not (public.is_admin() or m.account_id = auth.uid() or auth.uid() is null) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if coalesce(trim(m.first_name), '') = '' then v_missing := array_append(v_missing, 'first_name'); end if;
  if coalesce(trim(m.last_name), '') = '' then v_missing := array_append(v_missing, 'last_name'); end if;
  if m.sex is null then v_missing := array_append(v_missing, 'sex'); end if;
  if m.birth_date is null then v_missing := array_append(v_missing, 'birth_date'); end if;
  if m.category is null then v_missing := array_append(v_missing, 'category'); end if;
  if m.height_cm is null then v_missing := array_append(v_missing, 'height_cm'); end if;
  if coalesce(trim(m.email), '') = '' then v_missing := array_append(v_missing, 'email'); end if;
  if coalesce(trim(m.phone), '') = '' then v_missing := array_append(v_missing, 'phone'); end if;
  if coalesce(trim(m.address), '') = '' then v_missing := array_append(v_missing, 'address'); end if;
  if coalesce(trim(m.city), '') = '' then v_missing := array_append(v_missing, 'city'); end if;

  v_minor := m.birth_date is not null and m.birth_date > (current_date - interval '18 years')::date;
  if v_minor then
    if coalesce(trim(m.guardian_name), '') = '' then v_missing := array_append(v_missing, 'guardian_name'); end if;
    if coalesce(trim(m.guardian_relation), '') = '' then v_missing := array_append(v_missing, 'guardian_relation'); end if;
    if coalesce(trim(m.guardian_phone), '') = '' then v_missing := array_append(v_missing, 'guardian_phone'); end if;
    if coalesce(trim(m.guardian_cin), '') = '' then v_missing := array_append(v_missing, 'guardian_cin'); end if;
  end if;

  select coalesce(array_agg(doc_type), '{}') into v_docs
  from public.member_documents
  where member_id = _member_id and replaced_at is null and deleted_at is null;

  if not ('photo' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:photo'); end if;
  if m.has_cin then
    if not ('cin_front' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:cin_front'); end if;
    if not ('cin_back' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:cin_back'); end if;
  else
    if not ('birth_certificate' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:birth_certificate'); end if;
  end if;
  if v_minor and not ('parental_authorization' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:parental_authorization'); end if;
  if not ('medical_certificate' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:medical_certificate'); end if;

  return v_missing;
end;
$$;

-- ─── Garde-fou sur les dossiers ────────────────────────────────────────────
-- Un membre (non admin) :
--   • crée toujours un dossier « brouillon » rattaché à SON compte ;
--   • ne peut pas modifier l'identifiant, le compte, les champs de décision admin ;
--   • ne peut changer le statut que : brouillon → en attente (envoi, si complet)
--     ou incomplet → en attente (renvoi après complément) ;
--   • ne peut plus modifier identité / catégorie une fois le dossier validé.
create or replace function public.tg_members_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_admin boolean := public.is_admin();
  v_bypass boolean := coalesce(current_setting('hanvb.bypass_guard', true), '') = 'on';
begin
  if tg_op = 'INSERT' then
    if new.member_code is null or not v_admin then
      new.member_code := public.next_member_code();
    end if;
    if not v_admin then
      new.account_id := auth.uid();
      new.status := 'draft';
      new.status_reason := null; new.status_changed_at := null; new.status_changed_by := null;
      new.submitted_at := null; new.validated_at := null; new.deleted_at := null; new.deleted_by := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if v_bypass then return new; end if;

  if new.member_code is distinct from old.member_code then
    raise exception 'member_code is immutable' using errcode = '42501';
  end if;

  if not v_admin then
    if new.account_id is distinct from old.account_id
       or new.status_reason is distinct from old.status_reason
       or new.status_changed_at is distinct from old.status_changed_at
       or new.status_changed_by is distinct from old.status_changed_by
       or new.validated_at is distinct from old.validated_at
       or new.deleted_at is distinct from old.deleted_at
       or new.deleted_by is distinct from old.deleted_by
       or new.created_at is distinct from old.created_at
       or new.season is distinct from old.season then
      raise exception 'forbidden column change' using errcode = '42501';
    end if;

    if old.status in ('validated', 'refused') and (
         new.first_name is distinct from old.first_name or new.last_name is distinct from old.last_name
      or new.birth_date is distinct from old.birth_date or new.sex is distinct from old.sex
      or new.category is distinct from old.category) then
      raise exception 'identity locked after validation' using errcode = '42501';
    end if;

    if new.status is distinct from old.status then
      if not ((old.status = 'draft' and new.status = 'pending') or (old.status = 'incomplete' and new.status = 'pending')) then
        raise exception 'forbidden status transition' using errcode = '42501';
      end if;
    end if;
  end if;

  -- Envoi / renvoi du dossier : contrôle de complétude + consentements
  if new.status = 'pending' and old.status in ('draft', 'incomplete') then
    if not (new.consent_rules and new.consent_data) then
      raise exception 'consent required' using errcode = '23514';
    end if;
    -- on évalue les champs de NEW (la ligne n'est pas encore écrite)
    if coalesce(trim(new.first_name), '') = '' or coalesce(trim(new.last_name), '') = '' or new.sex is null
       or new.birth_date is null or new.category is null or new.height_cm is null
       or coalesce(trim(new.email), '') = '' or coalesce(trim(new.phone), '') = ''
       or coalesce(trim(new.address), '') = '' or coalesce(trim(new.city), '') = '' then
      raise exception 'incomplete: fields' using errcode = '23514';
    end if;
    if new.birth_date > (current_date - interval '18 years')::date and (
         coalesce(trim(new.guardian_name), '') = '' or coalesce(trim(new.guardian_relation), '') = ''
      or coalesce(trim(new.guardian_phone), '') = '' or coalesce(trim(new.guardian_cin), '') = '') then
      raise exception 'incomplete: guardian' using errcode = '23514';
    end if;
    -- pièces : recalculées avec has_cin / birth_date de NEW
    if not public.member_docs_complete(new.id, new.has_cin, new.birth_date) then
      raise exception 'incomplete: documents' using errcode = '23514';
    end if;
    new.submitted_at := now();
    new.consent_at := coalesce(new.consent_at, now());
    new.status_reason := case when v_admin then new.status_reason else old.status_reason end;
  end if;

  -- Décision de l'administrateur
  if v_admin and new.status is distinct from old.status then
    if new.status in ('incomplete', 'refused') and coalesce(trim(new.status_reason), '') = '' then
      raise exception 'reason required' using errcode = '23514';
    end if;
    if new.status = 'validated' then
      new.validated_at := now();
      new.status_reason := null;
    end if;
    new.status_changed_at := now();
    new.status_changed_by := auth.uid();
  end if;

  return new;
end;
$$;

create or replace function public.member_docs_complete(_member_id uuid, _has_cin boolean, _birth date)
returns boolean language sql stable security definer set search_path = ''
as $$
  with d as (
    select array_agg(doc_type) a from public.member_documents
    where member_id = _member_id and replaced_at is null and deleted_at is null
  )
  select coalesce(
    'photo' = any (d.a) and 'medical_certificate' = any (d.a)
    and (case when _has_cin then 'cin_front' = any (d.a) and 'cin_back' = any (d.a) else 'birth_certificate' = any (d.a) end)
    and (case when _birth > (current_date - interval '18 years')::date then 'parental_authorization' = any (d.a) else true end),
  false) from d;
$$;

-- ─── Pièces : remplacement & retour « en attente » ─────────────────────────
-- Avant insertion : l'ancienne pièce du même type est marquée « remplacée »
-- (conservée en historique, jamais effacée).
create or replace function public.tg_documents_before_insert()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    new.uploaded_by := auth.uid();
    new.status := 'pending';
    new.review_note := null;
    new.replaced_at := null;
    new.deleted_at := null;
  end if;
  update public.member_documents
     set replaced_at = now()
   where member_id = new.member_id and doc_type = new.doc_type and replaced_at is null and deleted_at is null;
  return new;
end;
$$;

-- Après insertion : un dossier « Incomplet » repasse « En attente » s'il est complet.
create or replace function public.tg_documents_after_insert()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare m public.members;
begin
  select * into m from public.members where id = new.member_id;
  if m.status = 'incomplete' and public.member_docs_complete(m.id, m.has_cin, m.birth_date) then
    perform set_config('hanvb.bypass_guard', 'on', true);
    update public.members set status = 'pending', submitted_at = now() where id = m.id;
    perform set_config('hanvb.bypass_guard', 'off', true);
    perform public.write_audit('auto_resubmit', 'members', m.id::text, jsonb_build_object('from', 'incomplete', 'to', 'pending', 'member_code', m.member_code));
  end if;
  return new;
end;
$$;

-- ─── Statistiques publiques (accueil) : uniquement des agrégats ────────────
create or replace function public.public_stats()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'members', (select count(*) from public.members where status = 'validated' and deleted_at is null),
    'categories', (select count(distinct category) from public.members where status = 'validated' and deleted_at is null)
  );
$$;

-- ─── Suppression définitive (admin uniquement, journalisée) ────────────────
-- Renvoie les chemins de fichiers à effacer du Storage par le client admin.
create or replace function public.admin_hard_delete_member(_member_id uuid)
returns text[] language plpgsql security definer set search_path = ''
as $$
declare
  v_paths text[];
  v_code text;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select member_code into v_code from public.members where id = _member_id;
  if v_code is null then raise exception 'not found' using errcode = 'P0002'; end if;
  select coalesce(array_agg(storage_path), '{}') into v_paths from public.member_documents where member_id = _member_id;
  perform public.write_audit('hard_delete', 'members', _member_id::text, jsonb_build_object('member_code', v_code, 'files', coalesce(array_length(v_paths, 1), 0)));
  delete from public.members where id = _member_id;
  return v_paths;
end;
$$;

-- ─── Statistiques de présence (RLS de l'appelant appliquées) ───────────────
create or replace function public.attendance_stats(_category text default null, _from date default null, _to date default null)
returns table (member_id uuid, member_code text, first_name text, last_name text, category text,
               sessions bigint, present bigint, late bigint, excused bigint, absent bigint, rate numeric)
language sql stable security invoker set search_path = ''
as $$
  select m.id, m.member_code, m.first_name, m.last_name, m.category,
         count(a.*),
         count(*) filter (where a.status = 'present'),
         count(*) filter (where a.status = 'late'),
         count(*) filter (where a.status = 'excused'),
         count(*) filter (where a.status = 'absent'),
         case when count(a.*) = 0 then null
              else round(100.0 * count(*) filter (where a.status in ('present', 'late')) / count(a.*), 1) end
  from public.members m
  join public.attendance a on a.member_id = m.id
  join public.training_sessions s on s.id = a.session_id and s.deleted_at is null and s.cancelled_at is null
  where m.deleted_at is null
    and (_category is null or m.category = _category)
    and (_from is null or s.starts_at >= _from)
    and (_to is null or s.starts_at < (_to + 1))
  group by m.id
  order by m.last_name, m.first_name;
$$;

-- ═══ Déclencheurs ═══════════════════════════════════════════════════════════
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function public.handle_user_email_change();

create trigger members_guard before insert or update on public.members
  for each row execute function public.tg_members_guard();
create trigger documents_before_insert before insert on public.member_documents
  for each row execute function public.tg_documents_before_insert();
create trigger documents_after_insert after insert on public.member_documents
  for each row execute function public.tg_documents_after_insert();

create trigger touch_profiles before update on public.profiles for each row execute function public.tg_touch_updated_at();
create trigger touch_members before update on public.members for each row execute function public.tg_touch_updated_at();
create trigger touch_sessions before update on public.training_sessions for each row execute function public.tg_touch_updated_at();
create trigger touch_announcements before update on public.announcements for each row execute function public.tg_touch_updated_at();

create trigger audit_members after insert or update or delete on public.members for each row execute function public.tg_audit();
create trigger audit_documents after insert or update on public.member_documents for each row execute function public.tg_audit();
create trigger audit_roles after insert or delete on public.user_roles for each row execute function public.tg_audit();
create trigger audit_coach_categories after insert or delete on public.coach_categories for each row execute function public.tg_audit();
create trigger audit_announcements after insert or update or delete on public.announcements for each row execute function public.tg_audit();
create trigger audit_sessions after insert or update or delete on public.training_sessions for each row execute function public.tg_audit();
create trigger audit_gallery after insert or update or delete on public.gallery_photos for each row execute function public.tg_audit();
create trigger audit_contact after update or delete on public.contact_messages for each row execute function public.tg_audit();
