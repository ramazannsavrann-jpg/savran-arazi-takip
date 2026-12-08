-- Bayi ana sayfası (Ramazan, 2026-12-08/09 — KARARLAR 55): açılış ekranındaki özet sayılar.
-- "Uzun süredir gidilmeyen" varsayılan 7 gün (seracılık; Ramazan), bayi değiştirebilir.
-- security invoker: sayımlar çağıranın RLS'iyle yapılır (yalnız kendi bayisinin kayıtları; başka bayinin
-- kimliği verilirse hepsi 0 döner). Günler İstanbul takvim gününe göre; iptal edilen planlar sayılmaz.
create or replace function public.dealer_dashboard(p_dealer_id uuid, p_stale_days integer default 7)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with
    d as (
      select public.istanbul_today() as today,
             public.istanbul_day_range(public.istanbul_today()) as today_range,
             (date_trunc('month', public.istanbul_today()::timestamp) at time zone 'Europe/Istanbul') as month_start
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
      select count(distinct s.plan_id) from public.plan_shares s, d
      where s.dealer_id = p_dealer_id and s.shared_at <@ d.today_range
    ),
    'never_visited', (select count(*) from last_visit where at is null),
    'stale_fields', (select count(*) from last_visit where at < now() - make_interval(days => greatest(coalesce(p_stale_days, 7), 1)))
  );
$$;
revoke execute on function public.dealer_dashboard(uuid, integer) from public, anon;
grant execute on function public.dealer_dashboard(uuid, integer) to authenticated;
