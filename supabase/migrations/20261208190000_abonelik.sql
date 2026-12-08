-- Faz 15 — Abonelik (KARARLAR 47) + push tekrar gönderim engeli.
--
-- Ödeme uygulamada alınmaz (ücretli ödeme servisi yok): Ramazan ödemeyi kendisi alır, yönetici panelinden
-- bayiye abonelik dönemi tanımlar (aylık / yıllık / ücretsiz). Dönemler geçmiş olarak saklanır.
-- "Abonelik kontrolü" anahtarı (app_settings.subscriptions_enforced) varsayılan KAPALI (pilot):
-- kapalıyken hiçbir bayi etkilenmez. Açıkken bugünü (İstanbul) kapsayan dönemi olmayan bayi salt okunur olur:
-- yazma politikalarının tek kaynağı private.my_active_dealer_ids() bunu denetler. Okuma ve çiftçi erişimi değişmez.

-- ---------------------------------------------------------------------------
-- Ayar: tek satır
-- ---------------------------------------------------------------------------
create table public.app_settings (
  id boolean primary key default true check (id),
  subscriptions_enforced boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (true);

alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to authenticated;
grant update (subscriptions_enforced) on public.app_settings to authenticated;

create policy app_settings_select on public.app_settings for select to authenticated using (true);
create policy app_settings_update on public.app_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create trigger app_settings_updated_at before update on public.app_settings
  for each row execute function private.set_updated_at();
create trigger app_settings_audit after update on public.app_settings
  for each row execute function private.log_admin_change();

-- ---------------------------------------------------------------------------
-- Abonelik dönemleri
-- ---------------------------------------------------------------------------
create table public.dealer_subscriptions (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id),
  kind text not null check (kind in ('monthly', 'yearly', 'free')),
  starts_on date not null,
  ends_on date not null,
  amount_try numeric(12, 2) check (amount_try is null or (amount_try >= 0 and amount_try < 10000000)),
  note text check (note is null or char_length(note) <= 500),
  created_by uuid references public.profiles (id) default auth.uid(),
  created_at timestamptz not null default now(),
  constraint dealer_subscriptions_dates check (ends_on >= starts_on and ends_on - starts_on <= 3700),
  constraint dealer_subscriptions_free_amount check (kind <> 'free' or amount_try is null)
);
create index dealer_subscriptions_dealer_idx on public.dealer_subscriptions (dealer_id, ends_on desc);
create index dealer_subscriptions_created_by_idx on public.dealer_subscriptions (created_by);

alter table public.dealer_subscriptions enable row level security;
revoke all on public.dealer_subscriptions from anon, authenticated;
grant select, delete on public.dealer_subscriptions to authenticated;
grant insert (dealer_id, kind, starts_on, ends_on, amount_try, note) on public.dealer_subscriptions to authenticated;

-- Yönetici her şeyi görür ve yazar; bayi sahibi kendi dönemlerini görür (çalışan tutarı görmez,
-- durumu my_dealer_subscription() ile alır). Dönem değiştirilmez: yanlışsa yönetici siler, yenisini ekler.
create policy dealer_subscriptions_select on public.dealer_subscriptions for select to authenticated
  using ((select private.is_admin()) or (select private.is_dealer_owner(dealer_id)));
create policy dealer_subscriptions_insert on public.dealer_subscriptions for insert to authenticated
  with check ((select private.is_admin()));
create policy dealer_subscriptions_delete on public.dealer_subscriptions for delete to authenticated
  using ((select private.is_admin()));

-- created_by sunucuda doldurulur (istemci başkası adına yazamaz).
create trigger dealer_subscriptions_created_by before insert on public.dealer_subscriptions
  for each row execute function private.set_created_by();
create trigger dealer_subscriptions_audit after insert or delete on public.dealer_subscriptions
  for each row execute function private.log_admin_change();

-- ---------------------------------------------------------------------------
-- Yazma izni: onaylı bayi + (kontrol kapalı veya bugünü kapsayan dönem var)
-- ---------------------------------------------------------------------------
create or replace function private.dealer_subscription_ok(p_dealer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not coalesce((select subscriptions_enforced from public.app_settings where id), false)
    or exists (
      select 1 from public.dealer_subscriptions s
      where s.dealer_id = p_dealer_id
        and s.starts_on <= public.istanbul_today()
        and s.ends_on >= public.istanbul_today()
    );
$$;

create or replace function private.my_active_dealer_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.dealer_id from public.dealer_members m
  join public.dealers d on d.id = m.dealer_id
  where m.user_id = (select auth.uid()) and m.is_active and d.status = 'active'
    and private.dealer_subscription_ok(m.dealer_id);
$$;

-- Bayi üyesi (sahip + çalışan) ve yönetici için abonelik durumu (tutar yok).
-- ends_on: bugünü kapsayan dönemlerin en geç bitişi (yoksa null); last_ends_on: geçmişteki en son bitiş;
-- next_starts_on: ileride başlayacak en yakın dönem.
create or replace function public.my_dealer_subscription(p_dealer_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := public.istanbul_today();
  v_enforced boolean;
  v_current record;
  v_last date;
  v_next date;
begin
  if not ((select private.is_dealer_member(p_dealer_id)) or (select private.is_admin())) then
    perform private.fail('not_allowed');
  end if;
  select subscriptions_enforced into v_enforced from public.app_settings where id;
  select kind, ends_on into v_current from public.dealer_subscriptions
  where dealer_id = p_dealer_id and starts_on <= v_today and ends_on >= v_today
  order by ends_on desc limit 1;
  select max(ends_on) into v_last from public.dealer_subscriptions
  where dealer_id = p_dealer_id and ends_on < v_today;
  select min(starts_on) into v_next from public.dealer_subscriptions
  where dealer_id = p_dealer_id and starts_on > v_today;
  return jsonb_build_object(
    'enforced', coalesce(v_enforced, false),
    'today', v_today,
    'active', v_current.ends_on is not null,
    'kind', v_current.kind,
    'ends_on', v_current.ends_on,
    'last_ends_on', v_last,
    'next_starts_on', v_next
  );
end;
$$;
revoke execute on function public.my_dealer_subscription(uuid) from public, anon;
grant execute on function public.my_dealer_subscription(uuid) to authenticated;

-- Yönetici paneli: her bayinin güncel durumu tek sorguda.
create or replace function public.admin_dealer_subscriptions()
returns table (dealer_id uuid, kind text, ends_on date, last_ends_on date, next_starts_on date)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := public.istanbul_today();
begin
  if not (select private.is_admin()) then
    perform private.fail('not_allowed');
  end if;
  return query
  select d.id,
    (select s.kind from public.dealer_subscriptions s
      where s.dealer_id = d.id and s.starts_on <= v_today and s.ends_on >= v_today
      order by s.ends_on desc limit 1),
    (select max(s.ends_on) from public.dealer_subscriptions s
      where s.dealer_id = d.id and s.starts_on <= v_today and s.ends_on >= v_today),
    (select max(s.ends_on) from public.dealer_subscriptions s where s.dealer_id = d.id and s.ends_on < v_today),
    (select min(s.starts_on) from public.dealer_subscriptions s where s.dealer_id = d.id and s.starts_on > v_today)
  from public.dealers d;
end;
$$;
revoke execute on function public.admin_dealer_subscriptions() from public, anon;
grant execute on function public.admin_dealer_subscriptions() to authenticated;

-- Bayinin telefonu, dönem eklenince / ayar değişince yenilemeden güncellensin (RLS'e uyar).
alter publication supabase_realtime add table public.dealer_subscriptions, public.app_settings;

-- ---------------------------------------------------------------------------
-- Push tekrar gönderim engeli (Faz 11 açık maddesi)
-- ---------------------------------------------------------------------------
-- Aynı anda iki gönderim çağrısı (art arda iki bildirim → iki pg_net isteği) aynı bekleyen kaydı okuyup
-- iki kez gönderebiliyordu. Artık her çağrı kayıtları kilitleyerek "üstlenir" (FOR UPDATE SKIP LOCKED);
-- üstlenilen kayıt 2 dakika başka çağrıya verilmez. Gönderilince/başarısız olunca üstlenme kalkar.
alter table public.notifications add column claimed_until timestamptz;

create or replace function public.claim_push_notifications(p_limit integer, p_max_attempts integer)
returns table (id uuid, user_id uuid, title text, body text, plan_id uuid, attempts integer)
language sql
security definer
set search_path = ''
as $$
  update public.notifications n
  set claimed_until = now() + interval '2 minutes'
  where n.id in (
    select c.id from public.notifications c
    where c.sent_at is null
      and c.attempts < p_max_attempts
      and (c.claimed_until is null or c.claimed_until < now())
    order by c.created_at
    limit least(greatest(p_limit, 1), 100)
    for update skip locked
  )
  returning n.id, n.user_id, n.title, n.body, n.plan_id, n.attempts;
$$;
revoke execute on function public.claim_push_notifications(integer, integer) from public, anon, authenticated;
grant execute on function public.claim_push_notifications(integer, integer) to service_role;

revoke execute on function private.dealer_subscription_ok(uuid) from public, anon;
grant execute on function private.dealer_subscription_ok(uuid) to authenticated;
