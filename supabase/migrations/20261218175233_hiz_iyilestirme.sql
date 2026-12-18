-- Yük testi düzeltmeleri (2026-12-18, rapor: docs/ILERLEME.md 2026-12-18 notu).
-- Fonksiyonların imzası, dönen satırları, sırası ve RLS davranışı aynı kalır; yalnız sorgular bayinin
-- (ya da çiftçinin) kendi satırlarından başlayacak biçimde yazıldı. Eskiden her çağrı bütün bayilerin
-- planlarını tarıyordu, veri büyüdükçe her bayi için yavaşlayacaktı.

-- ---------------------------------------------------------------------------
-- 1) list_plans: bayi / çiftçi / iptal kolları ayrı sorgu.
--    Eski tek sorgudaki "(çiftçi ve ...) or (bayi ve ...)" ve "status = case ..." yüzünden
--    plans_dealer_active_created_idx / plans_dealer_cancelled_idx / plans_farmer_idx kullanılamıyordu.
--    Her çağrıda, o çağrıya uyan koşullarla sorgu kurulur (EXECUTE), böylece plan değerlere göre seçilir.
--    security invoker: RLS eskisi gibi uygulanır.
-- ---------------------------------------------------------------------------
create or replace function public.list_plans(
  p_dealer_id uuid default null,
  p_day date default null,
  p_query text default null,
  p_cancelled boolean default false,
  p_as_farmer boolean default false,
  p_limit integer default 200,
  p_field_id uuid default null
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
    v_where := v_where || format(' and %s <@ public.istanbul_day_range($2)', v_activity);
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
  using p_dealer_id, p_day, v_pattern, p_field_id, least(greatest(coalesce(p_limit, 200), 1), 500);
end;
$fn$;

-- ---------------------------------------------------------------------------
-- 2) dealer_frequent_products: bayi koşulu yalnız plan_items'taydı; plan_versions ve fertilization_plans
--    bütünüyle taranıyordu. Kalemin sürümü ve planı yabancı anahtarla zaten aynı bayiye ait, sonuç değişmez.
-- ---------------------------------------------------------------------------
create or replace function public.dealer_frequent_products(
  p_dealer_id uuid,
  p_days integer default 30,
  p_limit integer default 3
)
returns table (
  id uuid,
  dealer_id uuid,
  category text,
  display_name text,
  formula text,
  default_unit text,
  is_active boolean,
  use_count integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.id, p.dealer_id, p.category, p.display_name, p.formula, p.default_unit, p.is_active,
         count(distinct fp.id)::integer as use_count
  from public.plan_items i
  join public.plan_versions v on v.id = i.version_id and v.dealer_id = p_dealer_id
  join public.fertilization_plans fp on fp.id = v.plan_id and fp.dealer_id = p_dealer_id
  join public.products p on p.id = i.product_id
  where i.dealer_id = p_dealer_id
    and fp.status = 'active'
    and p.is_active
    and v.created_at >= now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365))
  group by p.id
  order by count(distinct fp.id) desc, max(v.created_at) desc, p.display_name
  limit least(greatest(coalesce(p_limit, 3), 1), 20);
$$;

-- ---------------------------------------------------------------------------
-- 3) dealer_report: çiftçi ve arazi birleştirmelerine bayi koşulu (farmers / fields tam taranıyordu).
--    Plan → arazi → çiftçi yabancı anahtarla aynı bayiye bağlı, sonuç değişmez.
-- ---------------------------------------------------------------------------
create or replace function public.dealer_report(p_dealer_id uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_range tstzrange;
begin
  if p_dealer_id not in (select private.my_dealer_ids()) then
    perform private.fail('not_allowed');
  end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 366 then
    perform private.fail('invalid_range');
  end if;
  v_range := tstzrange(lower(public.istanbul_day_range(p_from)), upper(public.istanbul_day_range(p_to)), '[)');
  return jsonb_build_object(
    'people', (
      select coalesce(jsonb_agg(jsonb_build_object('id', m.user_id, 'name', pr.full_name, 'active', m.is_active)
        order by m.is_active desc, pr.full_name), '[]'::jsonb)
      from public.dealer_members m left join public.profiles pr on pr.id = m.user_id
      where m.dealer_id = p_dealer_id
    ),
    'fields', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', f.id, 'name', f.name, 'farmer_id', f.farmer_id, 'farmer', fa.full_name,
        'crop', f.crop, 'area', f.area_decare, 'created_at', f.created_at,
        'last_visit', (select max(v.visited_at) from public.visits v where v.field_id = f.id)
      ) order by fa.full_name, f.name), '[]'::jsonb)
      from public.fields f join public.farmers fa on fa.id = f.farmer_id and fa.dealer_id = p_dealer_id
      where f.dealer_id = p_dealer_id and f.created_at < upper(v_range)
    ),
    'visits', (
      select coalesce(jsonb_agg(jsonb_build_object('field_id', v.field_id, 'at', v.visited_at, 'by', v.visited_by)
        order by v.visited_at desc), '[]'::jsonb)
      from public.visits v
      where v.dealer_id = p_dealer_id and v.visited_at <@ v_range
    ),
    'plans', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'farmer', coalesce(fa.full_name, p.guest_name), 'field', f.name, 'guest', p.farmer_id is null,
        'at', p.created_at, 'by', p.created_by,
        'written', p.status = 'active' and p.created_at <@ v_range,
        'shared_by', (
          select jsonb_agg(distinct s.shared_by) from public.plan_shares s
          where p.status = 'active' and s.plan_id = p.id and s.shared_at <@ v_range
        ),
        'cancelled', p.status = 'cancelled' and p.cancelled_at <@ v_range, 'cancelled_by', p.cancelled_by,
        'products', case when p.status = 'active' and p.created_at <@ v_range then (
          select coalesce(jsonb_agg(distinct i.product_name), '[]'::jsonb) from public.plan_items i
          where i.version_id = (
            select v.id from public.plan_versions v where v.plan_id = p.id order by v.version_no desc limit 1)
        ) else '[]'::jsonb end
      ) order by p.created_at desc), '[]'::jsonb)
      from public.fertilization_plans p
      left join public.farmers fa on fa.id = p.farmer_id and fa.dealer_id = p_dealer_id
      left join public.fields f on f.id = p.field_id and f.dealer_id = p_dealer_id
      where p.dealer_id = p_dealer_id and (
        (p.status = 'active' and (p.created_at <@ v_range or exists (
          select 1 from public.plan_shares s
          where s.plan_id = p.id and s.dealer_id = p_dealer_id and s.shared_at <@ v_range)))
        or (p.status = 'cancelled' and p.cancelled_at <@ v_range)
      )
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 4) İndeksler.
--    plan_shares(plan_id): bayi raporu her plan için paylaşımları plan_id ile arıyordu ve bu sütunda
--    indeks yoktu (her plan için bütün paylaşım tablosu taranıyordu; test kopyasında rapor ~4 sn).
--    notifications(plan_id / version_id): yabancı anahtar indeksleri (plan / sürüm silinince tam tarama olmasın).
-- ---------------------------------------------------------------------------
create index if not exists plan_shares_plan_idx on public.plan_shares (plan_id, shared_at desc);
create index if not exists notifications_plan_idx on public.notifications (plan_id);
create index if not exists notifications_version_idx on public.notifications (version_id);
