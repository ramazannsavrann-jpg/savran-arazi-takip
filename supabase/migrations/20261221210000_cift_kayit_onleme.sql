-- Aynı plan iki kez kaydedilmesin (ISTEKLER 40, KARARLAR 98): kayıt sunucuya ulaşıp cevap telefona dönmezse bayi
-- yeniden "Kaydet"e basıyordu ve ikinci plan açılıyordu. Yeni plan ekranı tek bir işlem numarası (request_id) gönderir;
-- aynı numarayla gelen ikinci kayıt yeni plan açmaz, ilk planı son yazılanla günceller.
-- Eski uygulama sürümleri numara göndermez (varsayılan null): davranışları değişmez.

alter table public.fertilization_plans add column request_id uuid;
comment on column public.fertilization_plans.request_id is
  'Yeni plan ekranının işlem numarası: aynı kaydın iki kez açılmasını önler (eski sürümlerde boş).';
create unique index plans_request_uq on public.fertilization_plans (dealer_id, request_id)
  where request_id is not null;
grant insert (request_id) on public.fertilization_plans to authenticated;

-- Parametre eklendiği için eski imzalar kaldırılır (ikisi birlikte dursa çağrı belirsiz kalırdı).
drop function public.save_guest_plan_draft(uuid, uuid, integer, text, text, text, jsonb);
drop function public.save_plan_draft(uuid, uuid, uuid, integer, text, jsonb);

create function public.save_plan_draft(
  p_dealer_id uuid,
  p_field_id uuid,
  p_plan_id uuid,
  p_base_version_no integer,
  p_note text,
  p_stages jsonb,
  p_request_id uuid default null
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
    insert into public.fertilization_plans (dealer_id, farmer_id, field_id, crop, request_id)
    values (p_dealer_id, v_field.farmer_id, v_field.id, v_field.crop, p_request_id)
    on conflict do nothing
    returning * into v_plan;
    if not found then
      -- Aynı ekrandan ikinci "Kaydet": ilk kayıt duruyor, yeni plan açılmaz; içerik son yazılanla güncellenir.
      select * into v_plan from public.fertilization_plans
      where dealer_id = p_dealer_id and request_id = p_request_id and field_id = p_field_id
      for update;
      if not found then
        perform private.fail('not_found');
      end if;
      if v_plan.status = 'cancelled' then
        perform private.fail('plan_cancelled');
      end if;
      -- Bu arada başka bir ekrandan değiştirildiyse üzerine yazılmaz.
      if (select max(version_no) from public.plan_versions where plan_id = v_plan.id) is distinct from 1 then
        perform private.fail('plan_stale');
      end if;
    end if;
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
comment on function public.save_plan_draft(uuid, uuid, uuid, integer, text, jsonb, uuid) is
  'Planı taslak olarak kaydeder (yeni plan / taslağı günceller / gönderilmişse yeni sürüm). p_request_id: çift kayıt engeli.';

create function public.save_guest_plan_draft(
  p_dealer_id uuid,
  p_plan_id uuid,
  p_base_version_no integer,
  p_guest_name text,
  p_crop text,
  p_note text,
  p_stages jsonb,
  p_request_id uuid default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_plan_id uuid := p_plan_id;
  v_base integer := p_base_version_no;
  v_name text := nullif(btrim(coalesce(p_guest_name, '')), '');
  v_crop text := nullif(btrim(coalesce(p_crop, '')), '');
begin
  if char_length(v_name) > 120 or char_length(v_crop) > 80 then
    perform private.fail('invalid_item');
  end if;
  if v_plan_id is null then
    insert into public.fertilization_plans (dealer_id, farmer_id, field_id, crop, guest_name, request_id)
    values (p_dealer_id, null, null, v_crop, v_name, p_request_id)
    on conflict do nothing
    returning id into v_plan_id;
    if v_plan_id is null then
      -- Aynı ekrandan ikinci "Kaydet": ilk plan (Sürüm 1) güncellenir.
      select id into v_plan_id from public.fertilization_plans
      where dealer_id = p_dealer_id and request_id = p_request_id and farmer_id is null;
      v_base := 1;
      update public.fertilization_plans set guest_name = v_name, crop = v_crop
      where id = v_plan_id and status = 'active';
      if not found then
        perform private.fail('not_found');
      end if;
    end if;
  else
    update public.fertilization_plans set guest_name = v_name, crop = v_crop
    where id = v_plan_id and dealer_id = p_dealer_id and farmer_id is null and status = 'active';
    if not found then
      perform private.fail('not_found');
    end if;
  end if;
  return public.save_plan_draft(p_dealer_id, null, v_plan_id, v_base, p_note, p_stages);
end;
$$;

revoke execute on function public.save_plan_draft(uuid, uuid, uuid, integer, text, jsonb, uuid) from public, anon;
grant execute on function public.save_plan_draft(uuid, uuid, uuid, integer, text, jsonb, uuid) to authenticated;
revoke execute on function public.save_guest_plan_draft(uuid, uuid, integer, text, text, text, jsonb, uuid) from public, anon;
grant execute on function public.save_guest_plan_draft(uuid, uuid, integer, text, text, text, jsonb, uuid) to authenticated;
