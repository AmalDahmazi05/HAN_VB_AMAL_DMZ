-- ════════════════════════════════════════════════════════════════════════════
-- HANVB — Commande de tenues : l'acheteur précise s'il est membre du club
-- ou externe au club (obligatoire quand la commande n'est pas rattachée à un
-- dossier de joueur).
-- ════════════════════════════════════════════════════════════════════════════

alter table public.kit_orders
  add column buyer_external boolean,
  add constraint kit_orders_buyer_external_required check (member_id is not null or buyer_external is not null);

create or replace function public.tg_kit_orders_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- Commande rattachée à un dossier du club : l'acheteur n'est pas externe
    if new.member_id is not null then new.buyer_external := false; end if;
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
       or new.buyer_external is distinct from old.buyer_external
       or not (old.status = 'pending' and new.status = 'cancelled') then
      raise exception 'forbidden change' using errcode = '42501';
    end if;
  end if;
  if new.status is distinct from old.status then new.status_changed_at := now(); end if;
  return new;
end;
$$;
