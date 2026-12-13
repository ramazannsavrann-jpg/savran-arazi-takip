-- Kayıtsız çiftçi planı (Ramazan, 2026-12-13): planlama ekranında çiftçi seçiminin en üstünde "Kayıtsız çiftçi".
-- Çiftçi ve arazi kaydı olmadan gübreleme planı yazılır; isim ve ekili ürün isteğe bağlı; WhatsApp ile paylaşılır.
-- Uygulamaya gönderme yok (bağlı çiftçi yok). Sonradan bir çiftçiye bağlama yok (Ramazan: kime ait bilinmez).
-- Haritada ve ziyaret takibinde görünmez (arazi yok).

alter table public.fertilization_plans
  alter column farmer_id drop not null,
  alter column field_id drop not null,
  add column guest_name text check (char_length(guest_name) <= 120),
  -- Kayıtlı çiftçinin planı: çiftçi + arazi dolu, misafir adı boş. Kayıtsız: ikisi boş.
  add constraint plans_guest_check check (
    (farmer_id is not null and field_id is not null and guest_name is null)
    or (farmer_id is null and field_id is null)
  );

comment on column public.fertilization_plans.guest_name is
  'Kayıtsız çiftçi planında isteğe bağlı isim (çiftçi/arazi kaydı yok).';

-- Kayıtsız planda isim yazılır; düzenlemede isim/ürün değişebilir (RLS: yalnız kendi bayisi).
grant insert (guest_name) on public.fertilization_plans to authenticated;
grant update (guest_name, crop) on public.fertilization_plans to authenticated;

create index plans_guest_search_idx on public.fertilization_plans (dealer_id)
  where farmer_id is null;

-- Yeni plan = ziyaret; kayıtsız planda arazi olmadığı için ziyaret yazılmaz.
create or replace function private.new_plan_counts_as_visit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.field_id is null then
    return new;
  end if;
  insert into public.visits (dealer_id, field_id, visited_at)
  values (new.dealer_id, new.field_id, new.created_at);
  return new;
end;
$$;

-- Paylaşım denetimi: kayıtsız plan uygulamaya gönderilemez (yalnız WhatsApp).
create or replace function private.plan_shares_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.plan_is_cancelled(new.plan_id) then
    raise exception using errcode = 'check_violation', message = 'İptal edilen plan paylaşılamaz';
  end if;
  if new.channel = 'app'
     and exists (select 1 from public.fertilization_plans where id = new.plan_id and farmer_id is null) then
    raise exception using errcode = 'check_violation',
      message = 'Kayıtsız çiftçi planı uygulamaya gönderilemez; WhatsApp ile paylaşın';
  end if;
  if exists (
    select 1 from public.plan_versions
    where plan_id = new.plan_id and version_no > (select version_no from public.plan_versions where id = new.version_id)
  ) then
    raise exception using errcode = 'check_violation',
      message = 'Yalnızca planın son sürümü gönderilebilir/paylaşılabilir';
  end if;
  if not exists (select 1 from public.plan_items where version_id = new.version_id) then
    raise exception using errcode = 'check_violation',
      message = 'Boş plan gönderilemez/paylaşılamaz';
  end if;
  new.shared_at := now();
  if auth.uid() is not null then
    new.shared_by := auth.uid();
  end if;
  return new;
end;
$$;

-- Kayıtsız plan kaydet: ilk kayıtta plan açılır, sonra normal kaydetme (aynı işlem). Düzenlemede isim/ürün güncellenir.
create or replace function public.save_guest_plan_draft(
  p_dealer_id uuid,
  p_plan_id uuid,
  p_base_version_no integer,
  p_guest_name text,
  p_crop text,
  p_note text,
  p_stages jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_plan_id uuid := p_plan_id;
  v_name text := nullif(btrim(coalesce(p_guest_name, '')), '');
  v_crop text := nullif(btrim(coalesce(p_crop, '')), '');
begin
  if char_length(v_name) > 120 or char_length(v_crop) > 80 then
    perform private.fail('invalid_item');
  end if;
  if v_plan_id is null then
    insert into public.fertilization_plans (dealer_id, farmer_id, field_id, crop, guest_name)
    values (p_dealer_id, null, null, v_crop, v_name)
    returning id into v_plan_id;
  else
    update public.fertilization_plans set guest_name = v_name, crop = v_crop
    where id = v_plan_id and dealer_id = p_dealer_id and farmer_id is null and status = 'active';
    if not found then
      perform private.fail('not_found');
    end if;
  end if;
  return public.save_plan_draft(p_dealer_id, null, v_plan_id, p_base_version_no, p_note, p_stages);
end;
$$;

revoke execute on function public.save_guest_plan_draft(uuid, uuid, integer, text, text, text, jsonb) from public, anon;
grant execute on function public.save_guest_plan_draft(uuid, uuid, integer, text, text, text, jsonb) to authenticated;

-- Liste: kayıtsız planlar da görünür (farmer_id boş; farmer_name = isteğe bağlı isim). Arama isimde de çalışır.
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
    p.id, p.dealer_id, d.name, p.farmer_id, coalesce(f.full_name, p.guest_name), p.field_id, fl.name, p.crop,
    p.created_at,
    coalesce(vp.full_name, pp.full_name), p.cancelled_at, cp.full_name,
    v.id, v.version_no, v.created_at, v.locked_at, v.sent_at, v.whatsapp_shared_at,
    case
      when p_cancelled then p.cancelled_at
      when p_as_farmer then v.locked_at
      else v.created_at
    end as activity_at
  from public.fertilization_plans p
  cross join q
  left join public.farmers f on f.id = p.farmer_id
  left join public.fields fl on fl.id = p.field_id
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
    and (
      q.pattern is null
      or f.search_name like '%' || q.pattern || '%'
      or (p.farmer_id is null and public.tr_fold(coalesce(p.guest_name, '')) like '%' || q.pattern || '%')
    )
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
