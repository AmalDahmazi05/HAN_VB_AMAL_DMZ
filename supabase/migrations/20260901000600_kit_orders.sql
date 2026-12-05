-- ════════════════════════════════════════════════════════════════════════════
-- HANVB — Commandes de tenues
--   • tout membre inscrit (dossier envoyé, non refusé, non archivé) peut commander
--   • pas de prix, pas de numéro au choix ; paiement / remise gérés au club
--   • le titulaire voit et annule (tant qu'elle est « en attente ») ses commandes ;
--     l'administrateur voit tout et fait évoluer le statut
-- ════════════════════════════════════════════════════════════════════════════

create type public.kit_order_status as enum ('pending', 'confirmed', 'ready', 'delivered', 'cancelled');

create table public.kit_orders (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  account_id uuid references auth.users (id) on delete set null,
  kit text not null check (char_length(kit) between 1 and 40),     -- clé de src/config/club.ts → kits
  size text not null check (char_length(size) between 1 and 20),
  quantity int not null default 1 check (quantity between 1 and 5),
  note text check (char_length(note) <= 300),
  status public.kit_order_status not null default 'pending',
  status_changed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index kit_orders_member_idx on public.kit_orders (member_id);
create index kit_orders_status_idx on public.kit_orders (status, created_at desc);

-- Garde-fou : un membre ne choisit ni le statut ni le titulaire ; il peut seulement annuler une commande en attente.
create or replace function public.tg_kit_orders_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      if not exists (select 1 from public.members m where m.id = new.member_id and m.account_id = auth.uid()
                     and m.deleted_at is null and m.status in ('pending', 'validated', 'incomplete')) then
        raise exception 'member not registered' using errcode = '42501';
      end if;
      new.account_id := auth.uid();
      new.status := 'pending';
      new.status_changed_at := null;
    end if;
    return new;
  end if;

  if not public.is_admin() then
    if new.member_id is distinct from old.member_id or new.account_id is distinct from old.account_id
       or new.kit is distinct from old.kit or new.size is distinct from old.size
       or new.quantity is distinct from old.quantity or new.note is distinct from old.note
       or new.created_at is distinct from old.created_at
       or not (old.status = 'pending' and new.status = 'cancelled') then
      raise exception 'forbidden change' using errcode = '42501';
    end if;
  end if;
  if new.status is distinct from old.status then new.status_changed_at := now(); end if;
  return new;
end;
$$;

create trigger kit_orders_guard before insert or update on public.kit_orders
  for each row execute function public.tg_kit_orders_guard();
create trigger touch_kit_orders before update on public.kit_orders
  for each row execute function public.tg_touch_updated_at();
create trigger audit_kit_orders after insert or update on public.kit_orders
  for each row execute function public.tg_audit();

alter table public.kit_orders enable row level security;
grant select, insert, update on public.kit_orders to authenticated;

create policy "tenues: lecture" on public.kit_orders for select to authenticated
  using (public.is_admin() or public.owns_member(member_id));
create policy "tenues: commande" on public.kit_orders for insert to authenticated
  with check (public.is_admin() or public.owns_member(member_id));
create policy "tenues: mise à jour" on public.kit_orders for update to authenticated
  using (public.is_admin() or public.owns_member(member_id))
  with check (public.is_admin() or public.owns_member(member_id));
-- Aucune suppression : une commande s'annule (statut « cancelled »).
