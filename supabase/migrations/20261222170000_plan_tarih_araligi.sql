-- Planlar ekranında tarih aralığı (Ramazan, 2026-12-22): p_day ilk gün, p_day_to son gün (ikisi de dahil).
-- p_day_to verilmezse davranış aynıdır; eski uygulama sürümleri çalışmaya devam eder. İkisi aynı işlemde
-- yapılır, arada fonksiyonsuz an olmaz. security invoker: RLS eskisi gibi uygulanır.
drop function public.list_plans(uuid, date, text, boolean, boolean, integer, uuid);

create function public.list_plans(
  p_dealer_id uuid default null,
  p_day date default null,
  p_query text default null,
  p_cancelled boolean default false,
  p_as_farmer boolean default false,
  p_limit integer default 200,
  p_field_id uuid default null,
  p_day_to date default null
)
returns table (
  plan_id uuid,
  dealer_id uuid,
  dealer_name text,
  farmer_id uuid,
  farmer_name text,
  field_id uuid,
  field_name text,
  crop text,
  plan_created_at timestamptz,
  author_name text,
  cancelled_at timestamptz,
  cancelled_by_name text,
  version_id uuid,
  version_no integer,
  version_created_at timestamptz,
  locked_at timestamptz,
  sent_at timestamptz,
  whatsapp_shared_at timestamptz,
  activity_at timestamptz
)
language plpgsql
stable
security invoker
set search_path = ''
as $fn$
declare
  v_farmer boolean := coalesce(p_as_farmer, false);
  v_cancelled boolean := coalesce(p_cancelled, false);
  v_pattern text := nullif(
    replace(replace(replace(coalesce(public.tr_fold(p_query), ''), '\', '\\'), '%', '\%'), '_', '\_'), '');
  v_activity text;
  v_where text;
begin
  -- Eski sorguda bayi kolunda p.dealer_id = null hiçbir satır döndürmüyordu.
  if not v_farmer and p_dealer_id is null then
    return;
  end if;

  v_activity := case
    when v_cancelled then 'p.cancelled_at'
    when v_farmer then 'v.locked_at'
    else 'v.created_at'
  end;

  v_where := format('p.status = %L', case when v_cancelled then 'cancelled' else 'active' end)
    || case
         when v_farmer then ' and p.farmer_id = any (array(select private.my_farmer_ids()))'
         else ' and p.dealer_id = $1'
       end;
  if v_pattern is not null then
    v_where := v_where || ' and (f.search_name like ''%'' || $3 || ''%'''
      || ' or (p.farmer_id is null and public.tr_fold(coalesce(p.guest_name, '''')) like ''%'' || $3 || ''%''))';
  end if;
  if p_field_id is not null then
    v_where := v_where || ' and p.field_id = $4';
  end if;
  if p_day is not null and v_pattern is null and p_field_id is null then
    if p_day_to is not null and p_day_to <> p_day then
      v_where := v_where || format(
        ' and %1$s >= lower(public.istanbul_day_range(least($2, $6)))'
        ' and %1$s < upper(public.istanbul_day_range(greatest($2, $6)))', v_activity);
    else
      v_where := v_where || format(' and %s <@ public.istanbul_day_range($2)', v_activity);
    end if;
  end if;

  return query execute format(
    $q$
    select
      p.id, p.dealer_id, d.name, p.farmer_id, coalesce(f.full_name, p.guest_name), p.field_id, fl.name, p.crop,
      p.created_at,
      case when v.created_by is null then null else coalesce(vp.full_name, pp.full_name) end,
      p.cancelled_at, cp.full_name,
      v.id, v.version_no, v.created_at, v.locked_at, v.sent_at, v.whatsapp_shared_at,
      %1$s as activity_at
    from public.fertilization_plans p
    left join public.farmers f on f.id = p.farmer_id
    left join public.fields fl on fl.id = p.field_id
    left join public.dealers d on d.id = p.dealer_id
    join lateral (
      select * from public.plan_versions v
      where v.plan_id = p.id %2$s
      order by v.version_no desc
      limit 1
    ) v on true
    left join public.profiles vp on vp.id = v.created_by
    left join public.profiles pp on pp.id = p.created_by
    left join public.profiles cp on cp.id = p.cancelled_by
    where %3$s
    order by activity_at desc
    limit $5
    $q$,
    v_activity,
    case when v_farmer then 'and v.locked_at is not null' else '' end,
    v_where
  )
  using p_dealer_id, p_day, v_pattern, p_field_id, least(greatest(coalesce(p_limit, 200), 1), 500), p_day_to;
end;
$fn$;

comment on function public.list_plans(uuid, date, text, boolean, boolean, integer, uuid, date) is
  'Plan listesi: p_day..p_day_to İstanbul günleri (arama varsa tarih yok sayılır). RLS uygulanır.';
revoke execute on function public.list_plans(uuid, date, text, boolean, boolean, integer, uuid, date) from public, anon;
grant execute on function public.list_plans(uuid, date, text, boolean, boolean, integer, uuid, date) to authenticated, service_role;
