-- ════════════════════════════════════════════════════════════════════════════
-- HANVB — 1/5 : SCHÉMA
-- Principes :
--   • Données permanentes : aucune expiration, aucune purge automatique.
--   • Suppression LOGIQUE uniquement (deleted_at) ; suppression définitive
--     réservée à l'admin via une fonction journalisée (voir 0300).
--   • Identifiants membres stables HANVB-AAAA-0001, jamais réutilisés.
-- ════════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto with schema extensions;

-- ─── Types énumérés ─────────────────────────────────────────────────────────
create type public.app_role as enum ('member', 'coach', 'admin');
create type public.member_status as enum ('draft', 'pending', 'validated', 'incomplete', 'refused');
create type public.sex as enum ('M', 'F');
create type public.doc_type as enum ('photo', 'cin_front', 'cin_back', 'birth_certificate', 'parental_authorization', 'medical_certificate');
create type public.doc_status as enum ('pending', 'accepted', 'rejected');
create type public.session_type as enum ('training', 'match', 'tournament', 'meeting');
create type public.attendance_status as enum ('present', 'absent', 'late', 'excused');
create type public.rsvp_response as enum ('present', 'absent');
create type public.announcement_visibility as enum ('public', 'members');

-- ─── Profils (1 par compte) ─────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  email text,
  phone text check (char_length(phone) <= 30),
  locale text not null default 'fr' check (locale in ('fr', 'ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'Profil du compte (titulaire). Un compte peut gérer plusieurs dossiers joueurs (lui-même + enfants).';

-- ─── Rôles (table séparée, jamais dans profiles) ───────────────────────────
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create index user_roles_user_idx on public.user_roles (user_id);

-- Catégories confiées à un entraîneur (codes de src/config/club.ts → categories)
create table public.coach_categories (
  coach_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (char_length(category) between 1 and 40),
  created_at timestamptz not null default now(),
  primary key (coach_id, category)
);

-- ─── Compteur des identifiants membres (jamais décrémenté) ─────────────────
create table public.member_code_counters (
  year int primary key,
  last_value int not null default 0
);

-- ─── Dossiers joueurs ───────────────────────────────────────────────────────
create table public.members (
  id uuid primary key default gen_random_uuid(),
  member_code text not null unique,
  -- Compte titulaire (le joueur adulte ou le parent). SET NULL : le dossier
  -- n'est jamais perdu, même si le compte est supprimé.
  account_id uuid references auth.users (id) on delete set null,
  season text not null default '2026/2027',

  first_name text check (char_length(first_name) <= 80),
  last_name text check (char_length(last_name) <= 80),
  sex public.sex,
  birth_date date check (birth_date > date '1930-01-01'),
  category text check (char_length(category) <= 40),
  height_cm smallint check (height_cm between 80 and 230),
  position text check (char_length(position) <= 40),
  email text check (char_length(email) <= 160),
  phone text check (char_length(phone) <= 30),
  address text check (char_length(address) <= 250),
  city text check (char_length(city) <= 80),
  has_cin boolean not null default true,

  guardian_name text check (char_length(guardian_name) <= 120),
  guardian_relation text check (char_length(guardian_relation) <= 40),
  guardian_phone text check (char_length(guardian_phone) <= 30),
  guardian_cin text check (char_length(guardian_cin) <= 20),

  status public.member_status not null default 'draft',
  status_reason text check (char_length(status_reason) <= 1000),
  status_changed_at timestamptz,
  status_changed_by uuid references auth.users (id) on delete set null,
  submitted_at timestamptz,
  validated_at timestamptz,

  consent_rules boolean not null default false,
  consent_data boolean not null default false,
  consent_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references auth.users (id) on delete set null
);
create index members_account_idx on public.members (account_id);
create index members_category_idx on public.members (category) where deleted_at is null;
create index members_status_idx on public.members (status) where deleted_at is null;
comment on column public.members.member_code is 'Identifiant stable HANVB-AAAA-0001, attribué à la création, jamais réutilisé.';

-- ─── Pièces justificatives (fichiers dans le bucket privé member-documents) ─
create table public.member_documents (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  doc_type public.doc_type not null,
  storage_path text not null unique,
  file_name text check (char_length(file_name) <= 200),
  mime_type text check (mime_type in ('image/jpeg', 'image/png', 'application/pdf', 'image/webp')),
  size_bytes int check (size_bytes > 0 and size_bytes <= 5242880),
  status public.doc_status not null default 'pending',
  review_note text check (char_length(review_note) <= 500),
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  replaced_at timestamptz, -- version remplacée : conservée (historique), jamais effacée
  deleted_at timestamptz
);
create unique index member_documents_active_uidx on public.member_documents (member_id, doc_type) where replaced_at is null and deleted_at is null;
create index member_documents_member_idx on public.member_documents (member_id);

-- ─── Planning ───────────────────────────────────────────────────────────────
create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  type public.session_type not null default 'training',
  category text check (char_length(category) <= 40), -- NULL = tout le club
  starts_at timestamptz not null,
  ends_at timestamptz,
  location_key text not null check (char_length(location_key) <= 60),
  location_other text check (char_length(location_other) <= 160),
  notes text check (char_length(notes) <= 1000),
  recurrence_group uuid, -- séances générées ensemble (récurrence hebdomadaire)
  cancelled_at timestamptz,
  cancel_reason text check (char_length(cancel_reason) <= 300),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (ends_at is null or ends_at > starts_at)
);
create index training_sessions_start_idx on public.training_sessions (starts_at) where deleted_at is null;
create index training_sessions_cat_idx on public.training_sessions (category);
create index training_sessions_group_idx on public.training_sessions (recurrence_group);

-- Réponse anticipée du membre (Présent / Absent)
create table public.session_rsvps (
  session_id uuid not null references public.training_sessions (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  response public.rsvp_response not null,
  updated_at timestamptz not null default now(),
  primary key (session_id, member_id)
);

-- Appel fait par l'entraîneur
create table public.attendance (
  session_id uuid not null references public.training_sessions (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  status public.attendance_status not null,
  marked_by uuid references auth.users (id) on delete set null,
  marked_at timestamptz not null default now(),
  primary key (session_id, member_id)
);
create index attendance_member_idx on public.attendance (member_id);

-- ─── Annonces ───────────────────────────────────────────────────────────────
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title_fr text check (char_length(title_fr) <= 160),
  title_ar text check (char_length(title_ar) <= 160),
  body_fr text check (char_length(body_fr) <= 8000),
  body_ar text check (char_length(body_ar) <= 8000),
  image_path text,
  category text check (char_length(category) <= 40), -- NULL = tout le club
  visibility public.announcement_visibility not null default 'members',
  important boolean not null default false,
  pinned boolean not null default false,
  notify_email boolean not null default false,
  author_id uuid references auth.users (id) on delete set null,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (coalesce(title_fr, title_ar) is not null),
  check (visibility = 'members' or category is null) -- une annonce publique concerne tout le club
);
create index announcements_pub_idx on public.announcements (published_at desc) where deleted_at is null;

create table public.announcement_reads (
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

-- ─── Galerie (bucket public « gallery ») ────────────────────────────────────
create table public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  caption_fr text check (char_length(caption_fr) <= 200),
  caption_ar text check (char_length(caption_ar) <= 200),
  sort_order int not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- ─── Messages du formulaire de contact ─────────────────────────────────────
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (char_length(phone) <= 30),
  subject text check (char_length(subject) <= 160),
  message text not null check (char_length(message) between 5 and 4000),
  locale text not null default 'fr' check (locale in ('fr', 'ar')),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid references auth.users (id) on delete set null,
  deleted_at timestamptz
);

-- ─── Journal d'audit (qui, quoi, quand) — en ajout seul ─────────────────────
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid, -- pas de FK : le journal survit à la suppression des comptes
  actor_email text,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_entity_idx on public.audit_log (entity, entity_id);

-- ─── Historique des exports automatiques ───────────────────────────────────
create table public.export_runs (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'weekly' check (kind in ('weekly', 'manual')),
  status text not null default 'running' check (status in ('running', 'done', 'error')),
  xlsx_path text,
  zip_path text,
  members_count int,
  files_count int,
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
