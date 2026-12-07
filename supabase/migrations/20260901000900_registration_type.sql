-- ═══════════════════════════════════════════════════════════════════════════
-- Type d'inscription : nouvelle inscription ou réinscription (ancien joueur).
-- Une réinscription n'exige que le certificat médical ; une nouvelle
-- inscription garde toutes les pièces (photo, CIN ou acte de naissance,
-- autorisation parentale pour les mineurs, certificat médical).
-- ═══════════════════════════════════════════════════════════════════════════
create type public.registration_type as enum ('new', 'renewal');
alter table public.members add column registration_type public.registration_type not null default 'new';

create or replace function public.member_docs_complete(_member_id uuid, _has_cin boolean, _birth date, _type public.registration_type)
returns boolean language sql stable security definer set search_path = ''
as $$
  with d as (
    select array_agg(doc_type) a from public.member_documents
    where member_id = _member_id and replaced_at is null and deleted_at is null
  )
  select coalesce(
    'medical_certificate' = any (d.a)
    and (_type = 'renewal' or (
      'photo' = any (d.a)
      and (case when _has_cin then 'cin_front' = any (d.a) and 'cin_back' = any (d.a) else 'birth_certificate' = any (d.a) end)
      and (case when _birth > (current_date - interval '18 years')::date then 'parental_authorization' = any (d.a) else true end))),
  false) from d;
$$;

create or replace function public.tg_documents_after_insert()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare m public.members;
begin
  select * into m from public.members where id = new.member_id;
  if m.status = 'incomplete' and public.member_docs_complete(m.id, m.has_cin, m.birth_date, m.registration_type) then
    perform set_config('hanvb.bypass_guard', 'on', true);
    update public.members set status = 'pending', submitted_at = now() where id = m.id;
    perform set_config('hanvb.bypass_guard', 'off', true);
    perform public.write_audit('auto_resubmit', 'members', m.id::text, jsonb_build_object('from', 'incomplete', 'to', 'pending', 'member_code', m.member_code));
  end if;
  return new;
end;
$$;

-- L'ancienne signature n'est plus utilisée
drop function public.member_docs_complete(uuid, boolean, date);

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

  if m.registration_type = 'new' then
    if not ('photo' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:photo'); end if;
    if m.has_cin then
      if not ('cin_front' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:cin_front'); end if;
      if not ('cin_back' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:cin_back'); end if;
    else
      if not ('birth_certificate' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:birth_certificate'); end if;
    end if;
    if v_minor and not ('parental_authorization' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:parental_authorization'); end if;
  end if;
  if not ('medical_certificate' = any (v_docs)) then v_missing := array_append(v_missing, 'doc:medical_certificate'); end if;

  return v_missing;
end;
$$;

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
      or new.category is distinct from old.category
      or new.registration_type is distinct from old.registration_type) then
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
    if not public.member_docs_complete(new.id, new.has_cin, new.birth_date, new.registration_type) then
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
