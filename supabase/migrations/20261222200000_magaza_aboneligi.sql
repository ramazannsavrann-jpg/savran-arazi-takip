-- Build 10 (KARARLAR 90, 101): App Store / Google Play aboneliği.
-- Edge Function "abonelik" satın almayı mağazanın kendi sunucusundan doğrular, sonucu yalnız service_role ile buraya yazar.
-- Her ödenen dönem dealer_subscriptions'a bir satır olur; yazma izni, uyarılar ve yönetici paneli aynı tabloyu okur.

-- 6 aylık paket + mağaza dönemi bilgisi (istemci ekleme izni bu iki sütunu kapsamaz).
alter table public.dealer_subscriptions drop constraint dealer_subscriptions_kind_check;
alter table public.dealer_subscriptions add constraint dealer_subscriptions_kind_check
  check (kind in ('monthly', 'halfyear', 'yearly', 'free'));
alter table public.dealer_subscriptions
  add column store text check (store in ('apple', 'google')),
  add column store_transaction_id text,
  add constraint dealer_subscriptions_store_pair check ((store is null) = (store_transaction_id is null)),
  add constraint dealer_subscriptions_store_tx_key unique (store, store_transaction_id);

-- Mağazadaki abonelik (bir satır = bir abonelik; yenilemeler aynı satırda). İstemciye kapalı.
create table public.store_subscriptions (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  store text not null check (store in ('apple', 'google')),
  -- Apple: originalTransactionId; Google: purchaseToken
  original_id text not null check (char_length(original_id) between 1 and 2000),
  product_id text not null,
  kind text not null check (kind in ('monthly', 'halfyear', 'yearly')),
  expires_at timestamptz not null,
  auto_renew boolean not null default false,
  revoked boolean not null default false,
  sandbox boolean not null default false,
  created_at timestamptz not null default now(),
  checked_at timestamptz not null default now(),
  unique (store, original_id)
);
create index store_subscriptions_dealer_idx on public.store_subscriptions (dealer_id, expires_at desc);
alter table public.store_subscriptions enable row level security;
revoke all on public.store_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.store_subscriptions to service_role;
comment on table public.store_subscriptions is
  'Mağaza abonelikleri. Yalnız "abonelik" Edge Function yazar/okur (service_role); istemciye kapalı.';

-- Doğrulanmış mağaza bilgisini işler. p_user/p_dealer: uygulamadan gelen istek (satın alan bayi yetkilisi olmalı);
-- ikisi de null: mağaza bildirimi (abonelik daha önce bağlandıysa ya da satın alırken yazılan bayi kimliği geçerliyse).
create function public.apply_store_subscription(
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
      where dealer_id = p_dealer and user_id = p_user and is_active and role = 'owner'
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
revoke execute on function public.apply_store_subscription(
  text, text, text, text, text, timestamptz, timestamptz, boolean, boolean, boolean, uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.apply_store_subscription(
  text, text, text, text, text, timestamptz, timestamptz, boolean, boolean, boolean, uuid, uuid, uuid)
  to service_role;

-- Bildirim kaçtıysa: bayinin kayıtlı mağaza aboneliklerini yeniden sorgulamak için (bayinin her üyesi isteyebilir).
-- Aynı abonelik dakikada en çok bir kez sorgulanır.
create function public.claim_store_refresh(p_user uuid, p_dealer uuid)
returns table (store text, original_id text)
language sql
security definer
set search_path = ''
as $$
  update public.store_subscriptions s set checked_at = now()
  where s.id in (
    select x.id from public.store_subscriptions x
    where x.dealer_id = p_dealer and not x.revoked and x.checked_at < now() - interval '1 minute'
      and exists (
        select 1 from public.dealer_members m
        where m.dealer_id = p_dealer and m.user_id = p_user and m.is_active
      )
    order by x.expires_at desc limit 3
    for update skip locked
  )
  returning s.store, s.original_id;
$$;
revoke execute on function public.claim_store_refresh(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_store_refresh(uuid, uuid) to service_role;

-- Durum: süren mağaza aboneliği de bildirilir (hangi mağaza, kendiliğinden yenilenecek mi).
create or replace function public.my_dealer_subscription(p_dealer_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := public.istanbul_today();
  v_from date;
  v_country text;
  v_rule record;
  v_current record;
  v_last date;
  v_next date;
  v_trial boolean;
  v_store jsonb;
begin
  if not ((select private.is_dealer_member(p_dealer_id)) or (select private.is_admin())) then
    perform private.fail('not_allowed');
  end if;
  select subscriptions_enforced_from into v_from from public.app_settings where id;
  select country into v_country from public.dealers where id = p_dealer_id;
  select r.enforced, r.trial_ends_on into v_rule from private.dealer_subscription_rule(p_dealer_id) r;
  select kind, ends_on into v_current from public.dealer_subscriptions
  where dealer_id = p_dealer_id and starts_on <= v_today and ends_on >= v_today
  order by ends_on desc limit 1;
  select max(ends_on) into v_last from public.dealer_subscriptions
  where dealer_id = p_dealer_id and ends_on < v_today;
  select min(starts_on) into v_next from public.dealer_subscriptions
  where dealer_id = p_dealer_id and starts_on > v_today;
  select jsonb_build_object('store', s.store, 'auto_renew', s.auto_renew, 'product_id', s.product_id, 'kind', s.kind)
  into v_store from public.store_subscriptions s
  where s.dealer_id = p_dealer_id and not s.revoked and s.expires_at > now()
  order by s.expires_at desc limit 1;
  v_trial := v_current.ends_on is null and coalesce(v_rule.enforced, false)
    and coalesce(v_today <= v_rule.trial_ends_on, false);
  return jsonb_build_object(
    'enforced', coalesce(v_rule.enforced, false),
    'enforced_from', case when v_country = 'TR' then v_from end,
    'today', v_today,
    'country', v_country,
    'trial', v_trial,
    'trial_ends_on', v_rule.trial_ends_on,
    'active', v_current.ends_on is not null or v_trial,
    'kind', case when v_trial then 'free' else v_current.kind end,
    'ends_on', case when v_trial then v_rule.trial_ends_on else v_current.ends_on end,
    'last_ends_on', v_last,
    'next_starts_on', v_next,
    'store', v_store
  );
end;
$$;
