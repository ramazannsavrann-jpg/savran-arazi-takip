-- Build 10: "Ortak" rolü (Ramazan, 2026-12-22; ISTEKLER 42, KARARLAR 103).
-- Ortak sahip gibi çalışan ekler/çıkarır, bilgileri ve harita renklerini değiştirir, abonelik alır. Yapamaz: sahibi ya da
-- başka ortağı çıkarmak, birini ortak yapmak, bayiyi silmek. Sahip hesabını silerse bayi en eski ortağa geçer.
-- Bir bayide tek 'owner' kalır (dealer_members_one_owner_uq); eski uygulama 'partner'ı çalışan gibi gösterir.

alter table public.dealer_members drop constraint dealer_members_role_check;
alter table public.dealer_members
  add constraint dealer_members_role_check check (role in ('owner', 'partner', 'employee')),
  add column partner_since timestamptz;
comment on column public.dealer_members.partner_since is 'Ortak olduğu an; sahip ayrılınca bayi en eski ortağa geçer. Trigger yazar.';

-- Ayrılan / çıkarılan ortak ortaklığını kaybeder; yeniden davet edilirse çalışan olarak başlar.
create function private.dealer_members_partner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role = 'partner' and not new.is_active then new.role := 'employee'; end if;
  if new.role <> 'partner' then
    new.partner_since := null;
  elsif tg_op = 'INSERT' or old.role <> 'partner' then
    new.partner_since := now();
  else
    new.partner_since := old.partner_since;
  end if;
  return new;
end;
$$;
create trigger dealer_members_partner before insert or update on public.dealer_members
  for each row execute function private.dealer_members_partner();

-- Sahip ya da ortak. Yalnız asıl sahibin yapabildikleri: set_dealer_partner, ortağı çıkarmak.
create or replace function private.is_dealer_owner(p_dealer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.dealer_members
    where dealer_id = p_dealer_id and user_id = (select auth.uid()) and is_active and role in ('owner', 'partner')
  );
$$;

create or replace function private.assert_active_owner(p_dealer_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.dealer_members m join public.dealers d on d.id = m.dealer_id
    where m.dealer_id = p_dealer_id and m.user_id = auth.uid() and m.is_active and m.role in ('owner', 'partner')
  ) then
    perform private.fail('not_owner');
  end if;
  if (select status from public.dealers where id = p_dealer_id) <> 'active' then
    perform private.fail('dealer_not_active');
  end if;
end;
$$;

create or replace function public.dealer_pending_invitations(p_dealer_id uuid)
returns table (id uuid, member_no text, created_at timestamptz, expires_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.dealer_members m
                 where m.dealer_id = p_dealer_id and m.user_id = auth.uid() and m.is_active and m.role in ('owner', 'partner')) then
    perform private.fail('not_owner');
  end if;
  return query
    select i.id, p.member_no, i.created_at, i.expires_at
    from public.dealer_invitations i join public.profiles p on p.id = i.user_id
    where i.dealer_id = p_dealer_id and i.status = 'pending' and i.expires_at > now()
    order by i.created_at;
end;
$$;

create or replace function public.cancel_dealer_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dealer uuid;
begin
  select dealer_id into v_dealer from public.dealer_invitations where id = p_invitation_id and status = 'pending';
  if v_dealer is null then perform private.fail('invitation_not_found'); end if;
  if not exists (select 1 from public.dealer_members m
                 where m.dealer_id = v_dealer and m.user_id = auth.uid() and m.is_active and m.role in ('owner', 'partner')) then
    perform private.fail('not_owner');
  end if;
  update public.dealer_invitations set status = 'cancelled', responded_at = now() where id = p_invitation_id;
end;
$$;

drop policy dealer_invitations_select on public.dealer_invitations;
create policy dealer_invitations_select on public.dealer_invitations for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.dealer_members m
      where m.dealer_id = dealer_invitations.dealer_id and m.user_id = (select auth.uid())
        and m.is_active and m.role in ('owner', 'partner')
    )
  );

create or replace function public.remove_dealer_employee(p_dealer_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  perform private.assert_active_owner(p_dealer_id);
  select role into v_role from public.dealer_members
  where dealer_id = p_dealer_id and user_id = p_user_id and is_active;
  if v_role is null then perform private.fail('employee_not_found'); end if;
  if v_role = 'owner' then perform private.fail('cannot_remove_owner'); end if;
  if v_role = 'partner' and not exists (
    select 1 from public.dealer_members
    where dealer_id = p_dealer_id and user_id = auth.uid() and is_active and role = 'owner'
  ) then
    perform private.fail('owner_only');
  end if;
  update public.dealer_members set is_active = false, removed_at = now()
  where dealer_id = p_dealer_id and user_id = p_user_id;
end;
$$;

-- Asıl sahip: çalışanı ortak yapar ya da yeniden çalışana çevirir.
create function public.set_dealer_partner(p_dealer_id uuid, p_user_id uuid, p_partner boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  -- Hesap silmedeki sahiplik devriyle aynı anda çalışmasın.
  perform 1 from public.dealers where id = p_dealer_id for update;
  perform private.assert_active_owner(p_dealer_id);
  if not exists (
    select 1 from public.dealer_members
    where dealer_id = p_dealer_id and user_id = auth.uid() and is_active and role = 'owner'
  ) then
    perform private.fail('owner_only');
  end if;
  select role into v_role from public.dealer_members
  where dealer_id = p_dealer_id and user_id = p_user_id and is_active;
  if v_role is null or v_role = 'owner' then perform private.fail('employee_not_found'); end if;
  update public.dealer_members set role = case when p_partner then 'partner' else 'employee' end
  where dealer_id = p_dealer_id and user_id = p_user_id;
end;
$$;
revoke execute on function public.set_dealer_partner(uuid, uuid, boolean) from public, anon;
grant execute on function public.set_dealer_partner(uuid, uuid, boolean) to authenticated;

-- Sahip hesabını silerse bayi kime geçer (en eski ortak); yoksa null.
create function private.dealer_successor(p_dealer_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select user_id from public.dealer_members
  where dealer_id = p_dealer_id and is_active and role = 'partner'
  order by partner_since, created_at, user_id
  limit 1;
$$;
revoke execute on function private.dealer_successor(uuid) from public, anon;

-- Hesapla birlikte silinecek bayiler: sahibi olduğu ve devredilecek ortağı olmayanlar.
create or replace function private.solely_owned_dealers(p_user uuid)
returns table (dealer_id uuid, dealer_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.name
  from public.dealer_members m join public.dealers d on d.id = m.dealer_id
  where m.user_id = p_user and m.role = 'owner'
    and not exists (
      select 1 from public.dealer_members o
      where o.dealer_id = m.dealer_id and o.user_id <> p_user and o.role = 'owner' and o.is_active
    )
    and private.dealer_successor(m.dealer_id) is null
  order by m.is_active desc, d.created_at desc;
$$;

-- successor: bayi bu ortağa geçecek (kind 'employee' kalır: eski uygulamanın "kayıtlar kalır" yazısı da doğru olsun).
-- store_renews: süren mağaza aboneliği var; kişi mağazadan kendisi iptal etmeli.
create or replace function public.account_deletion_info()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_dealer uuid;
  v_role text;
  v_renews boolean;
  v_successor text;
begin
  if v_uid is null then perform private.fail('not_signed_in'); end if;
  if exists (select 1 from public.platform_admins where user_id = v_uid) then
    return jsonb_build_object('kind', 'admin', 'dealer_name', null);
  end if;
  select m.dealer_id, m.role into v_dealer, v_role from public.dealer_members m
  where m.user_id = v_uid and m.is_active limit 1;
  v_renews := v_role in ('owner', 'partner') and exists (
    select 1 from public.store_subscriptions s
    where s.dealer_id = v_dealer and s.auto_renew and not s.revoked and s.expires_at > now()
  );
  select dealer_name into v_name from private.solely_owned_dealers(v_uid) limit 1;
  if v_name is not null then
    return jsonb_build_object('kind', 'owner', 'dealer_name', v_name, 'store_renews', coalesce(v_renews, false));
  end if;
  select d.name into v_name from public.dealer_members m join public.dealers d on d.id = m.dealer_id
  where m.user_id = v_uid and m.is_active limit 1;
  if v_name is not null then
    if v_role = 'owner' then
      select coalesce(p.full_name, p.member_no) into v_successor from public.profiles p
      where p.id = private.dealer_successor(v_dealer);
    end if;
    return jsonb_build_object('kind', 'employee', 'dealer_name', v_name, 'successor', v_successor,
      'store_renews', coalesce(v_renews, false));
  end if;
  return jsonb_build_object('kind', 'farmer', 'dealer_name', null);
end;
$$;

create or replace function public.delete_my_account(p_confirm_name text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_kind text;
  r record;
  v_heirs jsonb;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid) then
    perform private.fail('not_signed_in');
  end if;
  if exists (select 1 from public.platform_admins where user_id = v_uid) then
    perform private.fail('admin_cannot_delete');
  end if;
  -- Aynı anda iki silme ya da sahiplik değişikliği olmasın.
  perform 1 from public.dealers d where d.id in
    (select m.dealer_id from public.dealer_members m where m.user_id = v_uid and m.role = 'owner')
    order by d.id for update;

  v_kind := public.account_deletion_info() ->> 'kind';
  select jsonb_object_agg(m.dealer_id, private.dealer_successor(m.dealer_id)) into v_heirs
  from public.dealer_members m
  where m.user_id = v_uid and m.role = 'owner' and private.dealer_successor(m.dealer_id) is not null;
  if v_heirs is not null and v_kind = 'employee' then v_kind := 'owner_transferred'; end if;
  select dealer_name into v_name from private.solely_owned_dealers(v_uid) limit 1;
  if v_name is not null and public.tr_fold(p_confirm_name) is distinct from public.tr_fold(v_name) then
    perform private.fail('confirm_name_mismatch');
  end if;

  perform set_config('app.account_erasure', 'on', true);

  for r in select dealer_id from private.solely_owned_dealers(v_uid) loop
    perform private.erase_dealer(r.dealer_id);
  end loop;

  delete from public.link_codes where used_by = v_uid;
  delete from public.farmer_links where user_id = v_uid;
  delete from public.dealer_invitations where user_id = v_uid or invited_by = v_uid;
  delete from public.dealer_members where user_id = v_uid;
  -- Bayi en eski ortağa geçer (önce eski sahibin satırı silinir: bayi başına tek sahip).
  for r in select key::uuid as dealer_id, value::uuid as heir from jsonb_each_text(coalesce(v_heirs, '{}'::jsonb)) loop
    update public.dealer_members set role = 'owner' where dealer_id = r.dealer_id and user_id = r.heir and is_active;
  end loop;
  update public.admin_audit_log set details = '{}'::jsonb
  where target_id = v_uid::text or details::text like '%' || v_uid::text || '%';
  -- profiles, bildirimler, bildirim jetonları, oturumlar buna bağlı olarak silinir.
  delete from auth.users where id = v_uid;

  insert into public.admin_audit_log (admin_id, action, target_table, details)
  values (null, 'account_deleted', 'profiles', jsonb_build_object('kind', v_kind));

  perform set_config('app.account_erasure', '', true);
end;
$$;

-- Yönetici paneli: ortak, çalışanlarla birlikte "(ortak)" ekiyle listelenir.
create or replace function public.admin_users()
returns table (
  user_id uuid,
  email text,
  full_name text,
  member_no text,
  created_at timestamptz,
  last_used_at timestamptz,
  push_enabled boolean,
  is_admin boolean,
  owner_of text[],
  employee_of text[],
  farmer_of text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    perform private.fail('not_allowed');
  end if;
  return query
  select u.id,
    u.email::text,
    p.full_name::text,
    p.member_no::text,
    u.created_at,
    greatest(u.last_sign_in_at, (select max(s.updated_at) from auth.sessions s where s.user_id = u.id)),
    exists (select 1 from public.push_tokens t where t.user_id = u.id and t.disabled_at is null),
    exists (select 1 from public.platform_admins a where a.user_id = u.id),
    array(select d.name::text from public.dealer_members m join public.dealers d on d.id = m.dealer_id
      where m.user_id = u.id and m.is_active and m.role = 'owner' order by d.name),
    array(select d.name::text || case when m.role = 'partner' then ' (ortak)' else '' end
      from public.dealer_members m join public.dealers d on d.id = m.dealer_id
      where m.user_id = u.id and m.is_active and m.role in ('employee', 'partner') order by d.name),
    array(select distinct d.name::text from public.farmer_links l join public.dealers d on d.id = l.dealer_id
      where l.user_id = u.id order by 1)
  from auth.users u
  left join public.profiles p on p.id = u.id
  order by u.created_at desc, u.id
  limit 500;
end;
$$;

create or replace function public.apply_store_subscription(
  p_store text,
  p_original_id text,
  p_transaction_id text,
  p_product_id text,
  p_kind text,
  p_starts_at timestamptz,
  p_expires_at timestamptz,
  p_auto_renew boolean,
  p_revoked boolean,
  p_sandbox boolean,
  p_dealer_hint uuid,
  p_user uuid,
  p_dealer uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dealer uuid;
  v_hint uuid;
  v_starts date := (p_starts_at at time zone 'Europe/Istanbul')::date;
  v_ends date := (p_expires_at at time zone 'Europe/Istanbul')::date;
begin
  -- Aynı abonelik için aynı anda gelen iki istek (uygulama + bildirim) sırayla işlenir.
  perform pg_advisory_xact_lock(hashtextextended(p_store || ':' || p_original_id, 0));

  select dealer_id into v_dealer from public.store_subscriptions
  where store = p_store and original_id = p_original_id;
  select id into v_hint from public.dealers where id = p_dealer_hint;

  if p_user is not null then
    if p_dealer is null or not exists (
      select 1 from public.dealer_members
      where dealer_id = p_dealer and user_id = p_user and is_active and role in ('owner', 'partner')
    ) then
      return jsonb_build_object('ok', false, 'error', 'not_allowed');
    end if;
    -- Bir mağaza aboneliği tek bayiye bağlıdır; başka bayide kullanılamaz.
    if coalesce(v_dealer, v_hint, p_dealer) <> p_dealer then
      return jsonb_build_object('ok', false, 'error', 'other_dealer');
    end if;
    v_dealer := p_dealer;
  else
    v_dealer := coalesce(v_dealer, v_hint);
    if v_dealer is null then
      return jsonb_build_object('ok', false, 'error', 'unmatched');
    end if;
  end if;

  insert into public.store_subscriptions as s
    (dealer_id, store, original_id, product_id, kind, expires_at, auto_renew, revoked, sandbox)
  values (v_dealer, p_store, p_original_id, p_product_id, p_kind, p_expires_at, p_auto_renew, p_revoked, p_sandbox)
  on conflict (store, original_id) do update set
    product_id = excluded.product_id, kind = excluded.kind, expires_at = excluded.expires_at,
    auto_renew = excluded.auto_renew, revoked = excluded.revoked, sandbox = excluded.sandbox, checked_at = now();

  if p_revoked then
    -- Para iadesi: o dönem hiç alınmamış sayılır.
    delete from public.dealer_subscriptions
    where store = p_store and store_transaction_id = p_transaction_id;
  else
    insert into public.dealer_subscriptions as d (dealer_id, kind, starts_on, ends_on, store, store_transaction_id)
    values (v_dealer, p_kind, least(v_starts, v_ends), v_ends, p_store, p_transaction_id)
    on conflict (store, store_transaction_id) do update set kind = excluded.kind, ends_on = excluded.ends_on
    where (d.kind, d.ends_on) is distinct from (excluded.kind, excluded.ends_on);
  end if;

  return jsonb_build_object('ok', true, 'dealer_id', v_dealer,
    'active', not p_revoked and p_expires_at > now());
end;
$$;
