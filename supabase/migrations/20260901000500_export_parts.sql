-- HANVB — Exports : le ZIP des pièces peut être découpé en plusieurs parties
-- (mémoire limitée des Edge Functions). zip_path reste la première partie.
alter table public.export_runs add column if not exists zip_parts text[] not null default '{}';
