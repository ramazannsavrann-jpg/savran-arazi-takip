-- "Bugün", yurt dışındaki kullanıcıda kendi saat dilimine göre (KARARLAR 106).
-- Uygulama yurt dışında her veritabanı isteğine x-time-zone başlığı ekler (ör. America/Sao_Paulo). Başlık yoksa ya da
-- tanınmıyorsa Europe/Istanbul: Türkiye'de ve eski sürümlerde hiçbir şey değişmez.
-- Yalnız liste, özet ve rapor günlerini etkiler. Abonelik günleri istanbul_today() ile aynen kalır (başlıkla uzatılamaz).

create or replace function private.viewer_time_zone()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_zone text;
begin
  v_zone := nullif(current_setting('request.headers', true), '')::json ->> 'x-time-zone';
  if v_zone is null then
    return 'Europe/Istanbul';
  end if;
  perform now() at time zone v_zone; -- tanınmayan ad hata verir
  return v_zone;
exception when others then
  return 'Europe/Istanbul';
end;
$$;
revoke execute on function private.viewer_time_zone() from public, anon;
grant execute on function private.viewer_time_zone() to authenticated;

-- Adı eski; artık isteği yapanın takvim günü. Liste ve rapor fonksiyonları bunu çağırdığı için adı değiştirilmedi.
create or replace function public.istanbul_day_range(day date)
returns tstzrange
language sql
stable
set search_path = ''
as $$
  select tstzrange(day::timestamp at time zone z.zone, (day + 1)::timestamp at time zone z.zone, '[)')
  from (select private.viewer_time_zone() as zone) z;
$$;
comment on function public.istanbul_day_range(date) is
  'Takvim gününün UTC aralığı: isteği yapanın saat dilimi (x-time-zone), yoksa İstanbul.';

create or replace function public.dealer_dashboard(p_dealer_id uuid, p_stale_days integer default 7)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with
    d as (
      select public.istanbul_day_range(t.today) as today_range,
             lower(public.istanbul_day_range(date_trunc('month', t.today)::date)) as month_start
      from (select (now() at time zone private.viewer_time_zone())::date as today) t
    ),
    plans as (
      select p.id, p.created_at,
             (select v.locked_at is null from public.plan_versions v
               where v.plan_id = p.id order by v.version_no desc limit 1) as last_is_draft
      from public.fertilization_plans p
      where p.dealer_id = p_dealer_id and p.status = 'active'
    ),
    last_visit as (
      select f.id, max(v.visited_at) as at
      from public.fields f
      left join public.visits v on v.field_id = f.id and v.dealer_id = f.dealer_id
      where f.dealer_id = p_dealer_id
      group by f.id
    )
  select jsonb_build_object(
    'farmers', (select count(*) from public.farmers where dealer_id = p_dealer_id),
    'linked_farmers', (select count(distinct farmer_id) from public.farmer_links where dealer_id = p_dealer_id),
    'fields', (select count(*) from last_visit),
    'plans_today', (select count(*) from plans, d where plans.created_at <@ d.today_range),
    'plans_month', (select count(*) from plans, d where plans.created_at >= d.month_start),
    'drafts', (select count(*) from plans where last_is_draft),
    'sent_today', (
      select count(distinct s.plan_id) from public.plan_shares s
      join plans on plans.id = s.plan_id, d
      where s.dealer_id = p_dealer_id and s.shared_at <@ d.today_range
    ),
    'never_visited', (select count(*) from last_visit where at is null),
    'stale_fields', (select count(*) from last_visit where at < now() - make_interval(days => greatest(coalesce(p_stale_days, 7), 1)))
  );
$$;
