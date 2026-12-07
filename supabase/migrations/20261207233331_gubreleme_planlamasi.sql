-- Faz 7 — Gübreleme planlaması: planı tek seferde kaydetme (taslak / yeni sürüm) ve Planlar listesi.
--
-- İki fonksiyon da SECURITY INVOKER: çağıran kullanıcının RLS'i, sütun izinleri ve Faz 1'deki
-- trigger'lar (sürüm kilidi, iptal, ürün kopyası) aynen uygulanır. Yeni bir yetki açılmaz.
--
-- Kurallar (CLAUDE.md §3, KARARLAR 6/16/17):
--   * Yalnız DEKAR BAŞINA miktar saklanır; toplam hesaplanmaz.
--   * Gönderilmiş/paylaşılmış sürüm değişmez; düzenleme = yeni (taslak) sürüm.
--   * İptal edilen plan normal listede ve aramada görünmez; yalnız "İptal Edilenler"de.

-- ---------------------------------------------------------------------------
-- Planı kaydet
--   p_plan_id boş  → yeni plan (arazinin çiftçisi ve ekili ürünü alınır) + Sürüm 1 (taslak).
--   p_plan_id dolu → planın taslak sürümü varsa içeriği değiştirilir; yoksa yeni taslak sürüm açılır.
--   p_base_version_no: düzenleme ekranının açıldığı sürüm. Bu arada başka cihaz yeni sürüm açtıysa
--   'plan_stale' (sessizce üzerine yazılmaz). Yeni planda boş.
--   p_stages: [{"items":[{"product_id":uuid,"dose":2.5,"unit":"kg","brand":"..."}]}]
--   Sıra = sulama no (1. Sulama, 2. Sulama…). Her sulamada en az bir gübre olmalı.
-- ---------------------------------------------------------------------------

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
         or (v_item ->> 'unit') not in ('kg', 'g', 'L', 'ml') then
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

comment on function public.save_plan_draft(uuid, uuid, uuid, integer, text, jsonb) is
  'Gübreleme planını taslak olarak kaydeder (yeni plan, taslağı değiştir veya yeni sürüm). RLS uygulanır.';

-- ---------------------------------------------------------------------------
-- Planlar listesi (bayi: Planlar ekranı / İptal Edilenler; çiftçi: Planlarım)
--   Bayi: p_dealer_id; p_day (İstanbul günü; son işlem zamanına göre) veya p_query (çiftçi adı,
--   Türkçe karaktersiz; eski tarihler dahil). p_cancelled=false iken iptaller HİÇ gelmez.
--   Çiftçi: p_as_farmer=true → yalnız bağlı olduğu kayıtların gönderilmiş/paylaşılmış sürümleri.
--   p_field_id: arazi detayındaki "Gübreleme planları" (tarih yok sayılır).
--   Satırdaki sürüm: bayi için son sürüm (taslak olabilir), çiftçi için son gönderilen sürüm.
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
    p.id, p.dealer_id, d.name, p.farmer_id, f.full_name, p.field_id, fl.name, p.crop, p.created_at,
    coalesce(vp.full_name, pp.full_name), p.cancelled_at, cp.full_name,
    v.id, v.version_no, v.created_at, v.locked_at, v.sent_at, v.whatsapp_shared_at,
    case
      when p_cancelled then p.cancelled_at
      when p_as_farmer then v.locked_at
      else v.created_at
    end as activity_at
  from public.fertilization_plans p
  cross join q
  join public.farmers f on f.id = p.farmer_id
  join public.fields fl on fl.id = p.field_id
  left join public.dealers d on d.id = p.dealer_id
  join lateral (
    select * from public.plan_versions v
    where v.plan_id = p.id and (not p_as_farmer or v.locked_at is not null)
    order by v.version_no desc
    limit 1
  ) v on true
  left join public.profiles vp on vp.id = v.created_by
  left join public.profiles pp on pp.id = p.created_by
  left join public.profiles cp on cp.id = p.cancelled_by
  where p.status = case when p_cancelled then 'cancelled' else 'active' end
    and (
      (p_as_farmer and p.farmer_id in (select private.my_farmer_ids()))
      or (not p_as_farmer and p.dealer_id = p_dealer_id)
    )
    and (q.pattern is null or f.search_name like '%' || q.pattern || '%')
    and (p_field_id is null or p.field_id = p_field_id)
    and (
      p_day is null or q.pattern is not null or p_field_id is not null
      or (case
            when p_cancelled then p.cancelled_at
            when p_as_farmer then v.locked_at
            else v.created_at
          end) <@ public.istanbul_day_range(p_day)
    )
  order by activity_at desc
  limit least(greatest(coalesce(p_limit, 200), 1), 500);
$$;

comment on function public.list_plans(uuid, date, text, boolean, boolean, integer, uuid) is
  'Planlar ekranı / İptal Edilenler / Planlarım listesi. RLS uygulanır; iptaller yalnız p_cancelled ile.';

revoke execute on function public.save_plan_draft(uuid, uuid, uuid, integer, text, jsonb),
  public.list_plans(uuid, date, text, boolean, boolean, integer, uuid) from public, anon;
grant execute on function public.save_plan_draft(uuid, uuid, uuid, integer, text, jsonb),
  public.list_plans(uuid, date, text, boolean, boolean, integer, uuid) to authenticated;

