-- Çiftçiyi pasife al / aktif yap (ISTEKLER 31, KARARLAR 94). Pasif çiftçi (inactive_at dolu):
--  * bayinin çiftçi listesinden, haritadan ve Ziyaret ekranından kalkar (çiftçi detayında görünmeye devam eder),
--  * ona YENİ gübreleme planı yazılamaz (save_plan_draft → farmer_inactive),
--  * eski planlar ve ziyaretler silinmez; bağlı çiftçi eski planlarını görmeye devam eder (çiftçi tarafı değişmez),
--  * "Pasif çiftçiler" bölümünden "Aktif yap" ile geri alınır.
-- Pasife alma zamanı sunucuda yazılır (istemci saati değil).

alter table public.farmers add column inactive_at timestamptz;
comment on column public.farmers.inactive_at is
  'Dolu ise çiftçi pasif (ISTEKLER 31): listede/haritada yok, yeni plan yazılmaz; eski kayıtlar durur.';
create index farmers_dealer_active_idx on public.farmers (dealer_id) where inactive_at is null;

grant update (inactive_at) on public.farmers to authenticated;

create or replace function private.farmers_inactive_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.inactive_at is not null and old.inactive_at is null then
    new.inactive_at := now();
  elsif new.inactive_at is not null then
    new.inactive_at := old.inactive_at;
  end if;
  return new;
end;
$$;
create trigger farmers_inactive_at before update of inactive_at on public.farmers
  for each row execute function private.farmers_inactive_at();

-- Ziyaret ekranı ve harita: bayinin bütün arazileri istenince pasif çiftçininkiler çıkar; tek çiftçi
-- (çiftçi detayı) istenince hepsi gelir. Geri kalanı 20261208032314_ziyaret_takibi ile aynı.
create or replace function public.list_field_visits(
  p_dealer_id uuid,
  p_filter text default 'all',
  p_query text default null,
  p_farmer_id uuid default null,
  p_stale_days integer default 30,
  p_limit integer default 300
)
returns table (
  field_id uuid,
  field_name text,
  crop text,
  area_decare numeric,
  farmer_id uuid,
  farmer_name text,
  last_visit_at timestamptz,
  last_visitor_name text,
  last_note text,
  visit_count integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (
    select nullif(replace(replace(replace(coalesce(public.tr_fold(p_query), ''), '\', '\\'), '%', '\%'), '_', '\_'), '')
      as pattern
  )
  select
    fl.id, fl.name, fl.crop, fl.area_decare, f.id, f.full_name,
    lv.visited_at, vp.full_name, lv.note, coalesce(c.n, 0)
  from public.fields fl
  cross join q
  join public.farmers f on f.id = fl.farmer_id
  left join lateral (
    select v.visited_at, v.visited_by, v.note from public.visits v
    where v.field_id = fl.id
    order by v.visited_at desc, v.created_at desc
    limit 1
  ) lv on true
  left join lateral (
    select count(*)::int as n from public.visits v where v.field_id = fl.id
  ) c on true
  left join public.profiles vp on vp.id = lv.visited_by
  where fl.dealer_id = p_dealer_id
    and fl.dealer_id in (select private.my_dealer_ids()) -- yalnız bayi üyeleri (çiftçi değil)
    and (p_farmer_id is null or fl.farmer_id = p_farmer_id)
    and (p_farmer_id is not null or f.inactive_at is null)
    and (q.pattern is null
         or f.search_name like '%' || q.pattern || '%'
         or public.tr_fold(fl.name) like '%' || q.pattern || '%')
    and (
      coalesce(p_filter, 'all') = 'all'
      or (p_filter = 'never' and lv.visited_at is null)
      or (p_filter = 'stale' and (lv.visited_at is null
            or lv.visited_at < now() - make_interval(days => greatest(coalesce(p_stale_days, 30), 1))))
    )
  order by lv.visited_at asc nulls first, f.full_name, fl.name
  limit least(greatest(coalesce(p_limit, 300), 1), 1000);
$$;

-- Yeni plan: pasif çiftçiye yazılmaz. Geri kalanı 20261220170100_birim_gram ile birebir aynı.
create or replace function public.save_plan_draft(
  p_dealer_id uuid,
  p_field_id uuid,
  p_plan_id uuid,
  p_base_version_no integer,
  p_note text,
  p_stages jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_plan public.fertilization_plans%rowtype;
  v_field record;
  v_version_id uuid;
  v_version_no integer;
  v_max_no integer;
  v_stage jsonb;
  v_item jsonb;
  v_stage_id uuid;
  v_stage_no integer := 0;
  v_pos integer;
  v_dose numeric;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  -- İçerik denetimi (istemciye güvenme).
  if p_stages is null or jsonb_typeof(p_stages) <> 'array' or jsonb_array_length(p_stages) = 0 then
    perform private.fail('plan_empty');
  end if;
  if jsonb_array_length(p_stages) > 50 then
    perform private.fail('invalid_item');
  end if;
  for v_stage in select value from jsonb_array_elements(p_stages) loop
    if jsonb_typeof(v_stage -> 'items') is distinct from 'array'
       or jsonb_array_length(v_stage -> 'items') = 0 then
      perform private.fail('stage_empty');
    end if;
    if jsonb_array_length(v_stage -> 'items') > 100 then
      perform private.fail('invalid_item');
    end if;
    for v_item in select value from jsonb_array_elements(v_stage -> 'items') loop
      if jsonb_typeof(v_item -> 'product_id') is distinct from 'string'
         or jsonb_typeof(v_item -> 'dose') is distinct from 'number'
         or (v_item ->> 'unit') is null
         or (v_item ->> 'unit') not in ('kg', 'L', 'g') then
        perform private.fail('invalid_item');
      end if;
      v_dose := (v_item ->> 'dose')::numeric;
      if v_dose <= 0 or v_dose >= 10000000 then
        perform private.fail('invalid_dose');
      end if;
    end loop;
  end loop;
  if char_length(v_note) > 2000 then
    perform private.fail('invalid_item');
  end if;

  if p_plan_id is null then
    select id, farmer_id, crop into v_field
    from public.fields where id = p_field_id and dealer_id = p_dealer_id;
    if not found then
      perform private.fail('not_found');
    end if;
    if exists (select 1 from public.farmers where id = v_field.farmer_id and inactive_at is not null) then
      perform private.fail('farmer_inactive');
    end if;
    insert into public.fertilization_plans (dealer_id, farmer_id, field_id, crop)
    values (p_dealer_id, v_field.farmer_id, v_field.id, v_field.crop)
    returning * into v_plan;
  else
    select * into v_plan from public.fertilization_plans
    where id = p_plan_id and dealer_id = p_dealer_id
    for update;
    if not found then
      perform private.fail('not_found');
    end if;
    if v_plan.status = 'cancelled' then
      perform private.fail('plan_cancelled');
    end if;
    select max(version_no) into v_max_no from public.plan_versions where plan_id = v_plan.id;
    if p_base_version_no is distinct from v_max_no then
      perform private.fail('plan_stale');
    end if;
  end if;

  select id, version_no into v_version_id, v_version_no
  from public.plan_versions where plan_id = v_plan.id and locked_at is null
  for update;

  if found then
    update public.plan_versions set note = v_note where id = v_version_id;
    delete from public.plan_stages where version_id = v_version_id;
  else
    insert into public.plan_versions (dealer_id, plan_id, note)
    values (p_dealer_id, v_plan.id, v_note)
    returning id, version_no into v_version_id, v_version_no;
  end if;

  for v_stage in select value from jsonb_array_elements(p_stages) loop
    v_stage_no := v_stage_no + 1;
    insert into public.plan_stages (dealer_id, version_id, stage_no)
    values (p_dealer_id, v_version_id, v_stage_no)
    returning id into v_stage_id;
    v_pos := 0;
    for v_item in select value from jsonb_array_elements(v_stage -> 'items') loop
      v_pos := v_pos + 1;
      -- product_name ürün kopyası trigger'ı tarafından katalogdan doldurulur.
      insert into public.plan_items (dealer_id, version_id, stage_id, position, product_id, product_name,
        brand, dose_per_decare, unit)
      values (p_dealer_id, v_version_id, v_stage_id, v_pos, (v_item ->> 'product_id')::uuid, '-',
        nullif(btrim(coalesce(v_item ->> 'brand', '')), ''), (v_item ->> 'dose')::numeric, v_item ->> 'unit');
    end loop;
  end loop;

  return jsonb_build_object('plan_id', v_plan.id, 'version_id', v_version_id, 'version_no', v_version_no);
end;
$$;
