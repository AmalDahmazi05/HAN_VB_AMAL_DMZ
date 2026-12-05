-- ════════════════════════════════════════════════════════════════════════════
-- HANVB — Commande de tenues ouverte à tous (demande du club)
--   • sans compte ni dossier : nom + téléphone obligatoires
--   • un membre connecté peut toujours rattacher la commande à l'un de ses joueurs
--   • un visiteur ne peut rien relire ; le titulaire d'un compte voit ses commandes
-- ════════════════════════════════════════════════════════════════════════════

alter table public.kit_orders alter column member_id drop not null;
alter table public.kit_orders
  add column buyer_name text check (char_length(buyer_name) between 2 and 120),
  add column buyer_phone text check (char_length(buyer_phone) between 6 and 30),
  add column buyer_email text check (char_length(buyer_email) <= 160),
  add constraint kit_orders_buyer_required check (member_id is not null or (buyer_name is not null and buyer_phone is not null));

create or replace function public.tg_kit_orders_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      -- Rattachement à un dossier : seulement l'un des siens
      if new.member_id is not null and not public.owns_member(new.member_id) then
        raise exception 'forbidden member' using errcode = '42501';
      end if;
      new.account_id := auth.uid(); -- NULL pour un visiteur sans compte
      new.status := 'pending';
      new.status_changed_at := null;
    end if;
    return new;
  end if;

  if not public.is_admin() then
    if new.member_id is distinct from old.member_id or new.account_id is distinct from old.account_id
       or new.kit is distinct from old.kit or new.size is distinct from old.size
       or new.quantity is distinct from old.quantity or new.note is distinct from old.note
       or new.buyer_name is distinct from old.buyer_name or new.buyer_phone is distinct from old.buyer_phone
       or new.buyer_email is distinct from old.buyer_email or new.created_at is distinct from old.created_at
       or not (old.status = 'pending' and new.status = 'cancelled') then
      raise exception 'forbidden change' using errcode = '42501';
    end if;
  end if;
  if new.status is distinct from old.status then new.status_changed_at := now(); end if;
  return new;
end;
$$;

grant insert on public.kit_orders to anon;

drop policy "tenues: lecture" on public.kit_orders;
drop policy "tenues: commande" on public.kit_orders;
drop policy "tenues: mise à jour" on public.kit_orders;

create policy "tenues: lecture" on public.kit_orders for select to authenticated
  using (public.is_admin() or account_id = auth.uid() or (member_id is not null and public.owns_member(member_id)));
create policy "tenues: commande" on public.kit_orders for insert to anon, authenticated
  with check (member_id is null or public.is_admin() or public.owns_member(member_id));
create policy "tenues: mise à jour" on public.kit_orders for update to authenticated
  using (public.is_admin() or account_id = auth.uid() or (member_id is not null and public.owns_member(member_id)))
  with check (public.is_admin() or account_id = auth.uid() or (member_id is not null and public.owns_member(member_id)));
