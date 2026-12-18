-- KARARLAR 83 (Ramazan, 2026-12-18): 2 Şubat 2027 dahil herkes ücretsiz; 3 Şubat 2027'den (İstanbul günü)
-- itibaren abonelik kontrolü kendiliğinden açılır. Kimsenin düğmeye basması gerekmez.
-- Etkin kontrol = subscriptions_enforced (elle açık) VEYA bugün >= subscriptions_enforced_from.
-- Yönetici tarihi değiştirerek erteleyebilir / öne alabilir ya da null yaparak otomatik açılışı kaldırabilir.

alter table public.app_settings add column subscriptions_enforced_from date;
grant update (subscriptions_enforced_from) on public.app_settings to authenticated;
update public.app_settings set subscriptions_enforced_from = date '2027-02-03' where id;

create or replace function private.subscriptions_enforced_now()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select s.subscriptions_enforced
      or (s.subscriptions_enforced_from is not null and public.istanbul_today() >= s.subscriptions_enforced_from)
    from public.app_settings s where s.id
  ), false);
$$;

create or replace function private.dealer_subscription_ok(p_dealer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not private.subscriptions_enforced_now()
    or exists (
      select 1 from public.dealer_subscriptions s
      where s.dealer_id = p_dealer_id
        and s.starts_on <= public.istanbul_today()
        and s.ends_on >= public.istanbul_today()
    );
$$;

-- 'enforced' artık etkin durum; 'enforced_from' otomatik açılış günü (uyarı için).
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
  v_current record;
  v_last date;
  v_next date;
begin
  if not ((select private.is_dealer_member(p_dealer_id)) or (select private.is_admin())) then
    perform private.fail('not_allowed');
  end if;
  select subscriptions_enforced_from into v_from from public.app_settings where id;
  select kind, ends_on into v_current from public.dealer_subscriptions
  where dealer_id = p_dealer_id and starts_on <= v_today and ends_on >= v_today
  order by ends_on desc limit 1;
  select max(ends_on) into v_last from public.dealer_subscriptions
  where dealer_id = p_dealer_id and ends_on < v_today;
  select min(starts_on) into v_next from public.dealer_subscriptions
  where dealer_id = p_dealer_id and starts_on > v_today;
  return jsonb_build_object(
    'enforced', private.subscriptions_enforced_now(),
    'enforced_from', v_from,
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
revoke execute on function private.subscriptions_enforced_now() from public, anon;
grant execute on function private.subscriptions_enforced_now() to authenticated;
