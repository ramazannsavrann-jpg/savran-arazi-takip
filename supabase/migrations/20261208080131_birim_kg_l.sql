-- Toplu düzeltme (Ramazan, 2026-12-08; KARARLAR 36): dekar başına birimler yalnız kg ve L.
-- g ve ml kaldırılır. Yeni kalemde birim her zaman kg gelir (uygulama); bayi isterse L seçer.
-- Ürünün "varsayılan birimi" artık planda kullanılmaz (ürünlerin birimi bilinmiyor); sütun kalır.

-- Katalog: g → kg, ml → L (birim yalnız bilgi amaçlı kalır).
update public.products set default_unit = 'kg' where default_unit = 'g';
update public.products set default_unit = 'L' where default_unit = 'ml';
alter table public.products drop constraint products_default_unit_check;
alter table public.products add constraint products_default_unit_check check (default_unit in ('kg', 'L'));

-- Plan kalemleri: yeni kayıtlarda yalnız kg / L. Gönderilmiş eski planlar değiştirilemez (sürüm kilidi),
-- bu yüzden kısıt eski satırları denetlemez (NOT VALID); yeni ve güncellenen her satırda geçerlidir.
alter table public.plan_items drop constraint plan_items_unit_check;
alter table public.plan_items add constraint plan_items_unit_check check (unit in ('kg', 'L')) not valid;

-- Planı kaydet: birim denetimi kg / L (geri kalanı Faz 7 ile aynı).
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
         or (v_item ->> 'unit') not in ('kg', 'L') then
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

