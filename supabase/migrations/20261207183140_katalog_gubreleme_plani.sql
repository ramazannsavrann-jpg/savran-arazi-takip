-- Faz 1 / 3 — Gübre kataloğu ve gübreleme planlaması (sürüm, sulama aşamaları, kalemler, paylaşım).
--
-- Kurallar:
--   * Planda yalnızca DEKAR BAŞINA miktar ve birim saklanır; toplam miktar sütunu yoktur.
--   * Gönderilmiş/paylaşılmış sürüm (locked_at dolu) DEĞİŞTİRİLEMEZ ve SİLİNEMEZ; aşama ve kalemleri
--     de öyle. Değişiklik = yeni sürüm. Bu kural trigger ile veritabanında uygulanır.
--   * İptal edilen plan silinmez, geri alınamaz, yeni sürüm alamaz, paylaşılamaz.
--   * Kalemler ürünün o anki bilgisini kopyalar (snapshot); katalog değişse de eski plan değişmez.

-- ---------------------------------------------------------------------------
-- Gübre kataloğu (merkezi: dealer_id boş; bayiye özel: dealer_id dolu)
-- ---------------------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid references public.dealers (id),
  category text not null check (category in ('npk', 'single_nutrient', 'micro', 'biostimulant', 'other')),
  display_name text not null check (char_length(trim(display_name)) between 1 and 120),
  aliases text[] not null default '{}',
  formula text check (char_length(formula) <= 60),
  default_unit text not null default 'kg' check (default_unit in ('kg', 'g', 'L', 'ml')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  search_text text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.products is
  'Gübre kataloğu. dealer_id boş = merkezi (yönetici), dolu = yalnızca o bayi görür.';

create index products_dealer_idx on public.products (dealer_id);
create index products_search_trgm_idx on public.products using gin (search_text extensions.gin_trgm_ops);
create unique index products_central_name_uq on public.products (lower(display_name)) where dealer_id is null;
create unique index products_dealer_name_uq on public.products (dealer_id, lower(display_name))
  where dealer_id is not null;

create or replace function private.products_search()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.search_text := public.tr_fold(
    concat_ws(' ', new.display_name, new.formula, array_to_string(new.aliases, ' ')));
  return new;
end;
$$;

create trigger products_search before insert or update on public.products
  for each row execute function private.products_search();
create trigger products_created_by before insert on public.products
  for each row execute function private.set_created_by();
create trigger products_updated_at before update on public.products
  for each row execute function private.set_updated_at();
create trigger products_immutable before update on public.products
  for each row execute function private.forbid_column_change('id', 'dealer_id', 'created_by', 'created_at');
create trigger products_admin_audit after insert or update on public.products
  for each row execute function private.log_admin_change();

-- ---------------------------------------------------------------------------
-- Gübreleme planı
-- ---------------------------------------------------------------------------

alter table public.fields add constraint fields_id_farmer_dealer_key unique (id, farmer_id, dealer_id);

create table public.fertilization_plans (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null,
  farmer_id uuid not null,
  field_id uuid not null,
  crop text check (char_length(crop) <= 80),
  status text not null default 'active' check (status in ('active', 'cancelled')),
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles (id),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (field_id, farmer_id, dealer_id) references public.fields (id, farmer_id, dealer_id),
  unique (id, dealer_id),
  check ((status = 'cancelled') = (cancelled_at is not null))
);
comment on table public.fertilization_plans is
  'Gübreleme planı. İptal edilenler (status=cancelled) silinmez; normal listelerde gösterilmez.';

-- Planlar ekranı: bayinin günlük listesi (iptaller hariç) ve İptal Edilenler menüsü.
create index plans_dealer_active_created_idx on public.fertilization_plans (dealer_id, created_at desc)
  where status = 'active';
create index plans_dealer_cancelled_idx on public.fertilization_plans (dealer_id, cancelled_at desc)
  where status = 'cancelled';
create index plans_farmer_idx on public.fertilization_plans (farmer_id, created_at desc);
create index plans_field_idx on public.fertilization_plans (field_id);

create or replace function private.plans_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'cancelled' then
    raise exception using errcode = 'check_violation',
      message = 'İptal edilen plan değiştirilemez';
  end if;
  if new.status = 'cancelled' then
    new.cancelled_at := now();
    new.cancelled_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger plans_created_by before insert on public.fertilization_plans
  for each row execute function private.set_created_by();
create trigger plans_guard before update on public.fertilization_plans
  for each row execute function private.plans_guard();
create trigger plans_updated_at before update on public.fertilization_plans
  for each row execute function private.set_updated_at();
create trigger plans_immutable before update on public.fertilization_plans
  for each row execute function private.forbid_column_change(
    'id', 'dealer_id', 'farmer_id', 'field_id', 'crop', 'created_by', 'created_at');

-- ---------------------------------------------------------------------------
-- Plan sürümleri
-- ---------------------------------------------------------------------------

create table public.plan_versions (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null,
  plan_id uuid not null,
  version_no integer not null check (version_no > 0),
  note text check (char_length(note) <= 2000),
  -- İlk gönderim/paylaşımda dolar; doluysa sürüm kilitlidir.
  locked_at timestamptz,
  sent_at timestamptz,            -- uygulamadan çiftçiye gönderildi
  whatsapp_shared_at timestamptz, -- WhatsApp'ta paylaşıldı (ilk kez)
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (plan_id, dealer_id) references public.fertilization_plans (id, dealer_id),
  unique (plan_id, version_no),
  unique (id, dealer_id),
  unique (id, plan_id, dealer_id),
  check ((sent_at is null and whatsapp_shared_at is null) or locked_at is not null)
);
create index plan_versions_dealer_idx on public.plan_versions (dealer_id, created_at desc);
-- Bir planda aynı anda en fazla bir taslak sürüm.
create unique index plan_versions_one_draft_uq on public.plan_versions (plan_id) where locked_at is null;

-- Planın iptal edilmiş olup olmadığını RLS'den bağımsız kontrol eder.
create or replace function private.plan_is_cancelled(p_plan_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select status = 'cancelled' from public.fertilization_plans where id = p_plan_id), false);
$$;

create or replace function private.plan_versions_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Aynı plana eşzamanlı iki sürüm açılmasın diye plan satırı kilitlenir.
  perform 1 from public.fertilization_plans where id = new.plan_id for update;
  if private.plan_is_cancelled(new.plan_id) then
    raise exception using errcode = 'check_violation',
      message = 'İptal edilen plana yeni sürüm eklenemez';
  end if;
  select coalesce(max(version_no), 0) + 1 into new.version_no
  from public.plan_versions where plan_id = new.plan_id;
  new.locked_at := null;
  new.sent_at := null;
  new.whatsapp_shared_at := null;
  if auth.uid() is not null then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

-- Kilitli sürümde yalnızca gönderim/paylaşım zamanlarının ilk kez dolmasına izin verilir.
create or replace function private.plan_versions_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  frozen text[] := array['sent_at', 'whatsapp_shared_at', 'locked_at', 'updated_at'];
begin
  if tg_op = 'DELETE' then
    if old.locked_at is not null then
      raise exception using errcode = 'check_violation',
        message = 'Gönderilmiş/paylaşılmış sürüm silinemez';
    end if;
    return old;
  end if;

  if (to_jsonb(new) - frozen) is distinct from (to_jsonb(old) - frozen) then
    if old.locked_at is not null then
      raise exception using errcode = 'check_violation',
        message = 'Gönderilmiş/paylaşılmış sürüm değiştirilemez; yeni sürüm oluşturun';
    end if;
    if private.plan_is_cancelled(old.plan_id) then
      raise exception using errcode = 'check_violation',
        message = 'İptal edilen plan değiştirilemez';
    end if;
  end if;

  -- Kilit ve gönderim zamanları bir kez dolar, geri alınamaz.
  if (old.locked_at is not null and new.locked_at is distinct from old.locked_at)
     or (old.sent_at is not null and new.sent_at is distinct from old.sent_at)
     or (old.whatsapp_shared_at is not null
         and new.whatsapp_shared_at is distinct from old.whatsapp_shared_at) then
    raise exception using errcode = 'check_violation',
      message = 'Gönderim/paylaşım kaydı değiştirilemez';
  end if;
  return new;
end;
$$;

create trigger plan_versions_before_insert before insert on public.plan_versions
  for each row execute function private.plan_versions_before_insert();
create trigger plan_versions_guard before update or delete on public.plan_versions
  for each row execute function private.plan_versions_guard();
create trigger plan_versions_updated_at before update on public.plan_versions
  for each row execute function private.set_updated_at();
create trigger plan_versions_immutable before update on public.plan_versions
  for each row execute function private.forbid_column_change(
    'id', 'dealer_id', 'plan_id', 'version_no', 'created_by', 'created_at');

-- ---------------------------------------------------------------------------
-- Sulama aşamaları (1. Sulama, 2. Sulama, …) ve kalemler
-- ---------------------------------------------------------------------------

create table public.plan_stages (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null,
  version_id uuid not null,
  stage_no smallint not null check (stage_no between 1 and 50),
  created_at timestamptz not null default now(),
  -- Taslak sürüm silinirse aşamaları da silinir (kilitli sürüm zaten silinemez).
  foreign key (version_id, dealer_id) references public.plan_versions (id, dealer_id) on delete cascade,
  unique (version_id, stage_no),
  unique (id, version_id, dealer_id)
);
comment on column public.plan_stages.stage_no is 'Arayüzde "{stage_no}. Sulama" olarak gösterilir.';
create index plan_stages_dealer_idx on public.plan_stages (dealer_id);

create table public.plan_items (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null,
  version_id uuid not null,
  stage_id uuid not null,
  position smallint not null default 1 check (position between 1 and 100),
  product_id uuid references public.products (id),
  -- Ürün kopyası (snapshot): katalog değişse de plan değişmez.
  product_name text not null check (char_length(trim(product_name)) between 1 and 120),
  product_category text,
  product_formula text,
  brand text check (char_length(brand) <= 80),
  -- Yalnızca DEKAR BAŞINA miktar (ör. 2,5 kg/dekar). Toplam miktar tutulmaz.
  dose_per_decare numeric(10, 3) not null check (dose_per_decare > 0),
  unit text not null check (unit in ('kg', 'g', 'L', 'ml')),
  created_at timestamptz not null default now(),
  foreign key (stage_id, version_id, dealer_id)
    references public.plan_stages (id, version_id, dealer_id) on delete cascade
);
create index plan_items_stage_idx on public.plan_items (stage_id, position);
create index plan_items_version_idx on public.plan_items (version_id);
create index plan_items_dealer_idx on public.plan_items (dealer_id);
create index plan_items_product_idx on public.plan_items (product_id);

-- Aşama/kalem yalnızca taslak sürümde ve iptal edilmemiş planda değişebilir.
create or replace function private.assert_version_editable(p_version_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v record;
begin
  select locked_at, plan_id into v from public.plan_versions where id = p_version_id;
  if found and v.locked_at is not null then
    raise exception using errcode = 'check_violation',
      message = 'Gönderilmiş/paylaşılmış sürüm değiştirilemez; yeni sürüm oluşturun';
  end if;
  if found and private.plan_is_cancelled(v.plan_id) then
    raise exception using errcode = 'check_violation',
      message = 'İptal edilen plan değiştirilemez';
  end if;
end;
$$;

create or replace function private.plan_children_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    perform private.assert_version_editable(old.version_id);
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    perform private.assert_version_editable(new.version_id);
    return new;
  end if;
  return old;
end;
$$;

create trigger plan_stages_guard before insert or update or delete on public.plan_stages
  for each row execute function private.plan_children_guard();
create trigger plan_items_guard before insert or update or delete on public.plan_items
  for each row execute function private.plan_children_guard();
create trigger plan_stages_immutable before update on public.plan_stages
  for each row execute function private.forbid_column_change('id', 'dealer_id', 'version_id', 'created_at');
create trigger plan_items_immutable before update on public.plan_items
  for each row execute function private.forbid_column_change(
    'id', 'dealer_id', 'version_id', 'stage_id', 'created_at');

-- Ürün seçildiyse adı/kategorisi/formülü katalogdan kopyalanır; ürün bu bayiye ait ya da merkezi olmalı.
create or replace function private.plan_items_snapshot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  p record;
begin
  if new.product_id is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.product_id is not distinct from old.product_id then
    return new;
  end if;
  select display_name, category, formula, default_unit, dealer_id into p
  from public.products where id = new.product_id;
  if not found or (p.dealer_id is not null and p.dealer_id <> new.dealer_id) then
    raise exception using errcode = 'foreign_key_violation', message = 'Ürün bulunamadı';
  end if;
  new.product_name := p.display_name;
  new.product_category := p.category;
  new.product_formula := p.formula;
  new.unit := coalesce(new.unit, p.default_unit);
  return new;
end;
$$;

create trigger plan_items_snapshot before insert or update on public.plan_items
  for each row execute function private.plan_items_snapshot();

-- ---------------------------------------------------------------------------
-- Paylaşım / gönderim kaydı (uygulamaya gönderim + WhatsApp)
-- ---------------------------------------------------------------------------

create table public.plan_shares (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null,
  plan_id uuid not null,
  version_id uuid not null,
  channel text not null check (channel in ('app', 'whatsapp')),
  shared_by uuid references public.profiles (id),
  shared_at timestamptz not null default now(),
  foreign key (version_id, plan_id, dealer_id) references public.plan_versions (id, plan_id, dealer_id)
);
comment on table public.plan_shares is
  'Plan sürümünün gönderim/paylaşım kayıtları. WhatsApp mesajının gerçekten gittiği doğrulanamaz.';
create index plan_shares_version_idx on public.plan_shares (version_id, shared_at desc);
create index plan_shares_dealer_idx on public.plan_shares (dealer_id, shared_at desc);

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

-- Paylaşım → sürüm kilitlenir (bundan sonra değiştirilemez).
create or replace function private.plan_shares_lock_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.plan_versions set
    locked_at = coalesce(locked_at, new.shared_at),
    sent_at = case when new.channel = 'app' then coalesce(sent_at, new.shared_at) else sent_at end,
    whatsapp_shared_at = case when new.channel = 'whatsapp'
      then coalesce(whatsapp_shared_at, new.shared_at) else whatsapp_shared_at end
  where id = new.version_id;
  return new;
end;
$$;

create trigger plan_shares_before_insert before insert on public.plan_shares
  for each row execute function private.plan_shares_before_insert();
create trigger plan_shares_lock_version after insert on public.plan_shares
  for each row execute function private.plan_shares_lock_version();

-- ---------------------------------------------------------------------------
-- Çiftçinin görebildiği planlar: bağlı olduğu kaydın en az bir sürümü gönderilmiş/paylaşılmış planlar.
-- (security definer → politikalar arasında döngü olmaz)
-- ---------------------------------------------------------------------------

create or replace function private.my_farmer_plan_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.fertilization_plans p
  where p.farmer_id in (select private.my_farmer_ids())
    and exists (select 1 from public.plan_versions v where v.plan_id = p.id and v.locked_at is not null);
$$;

create or replace function private.my_farmer_version_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select v.id from public.plan_versions v
  join public.fertilization_plans p on p.id = v.plan_id
  where p.farmer_id in (select private.my_farmer_ids()) and v.locked_at is not null;
$$;

grant execute on all functions in schema private to authenticated;
revoke execute on function private.next_member_no(), private.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Yetkiler + RLS
-- ---------------------------------------------------------------------------

alter table public.products enable row level security;
alter table public.fertilization_plans enable row level security;
alter table public.plan_versions enable row level security;
alter table public.plan_stages enable row level security;
alter table public.plan_items enable row level security;
alter table public.plan_shares enable row level security;

revoke all on public.products, public.fertilization_plans, public.plan_versions,
  public.plan_stages, public.plan_items, public.plan_shares from anon, authenticated;

-- products: herkes (giriş yapmış) merkezi kataloğu, bayi üyeleri kendi ürünlerini görür.
-- Bayi kendi ürününü ekler/düzenler; merkezi ürünü yalnızca yönetici (kayıt altına alınır).
grant select on public.products to authenticated;
grant insert (id, dealer_id, category, display_name, aliases, formula, default_unit, is_active, sort_order)
  on public.products to authenticated;
grant update (category, display_name, aliases, formula, default_unit, is_active, sort_order)
  on public.products to authenticated;

create policy products_select on public.products for select to authenticated
  using (
    dealer_id is null
    or dealer_id in (select private.my_dealer_ids())
    or (select private.is_admin())
  );
create policy products_insert on public.products for insert to authenticated
  with check (
    (dealer_id is null and (select private.is_admin()))
    or dealer_id in (select private.my_dealer_ids())
  );
create policy products_update on public.products for update to authenticated
  using (
    (dealer_id is null and (select private.is_admin()))
    or dealer_id in (select private.my_dealer_ids())
  )
  with check (
    (dealer_id is null and (select private.is_admin()))
    or dealer_id in (select private.my_dealer_ids())
  );

-- fertilization_plans: bayi üyeleri tüm planları görür/oluşturur/iptal eder; çiftçi gönderilmişleri görür.
grant select on public.fertilization_plans to authenticated;
grant insert (id, dealer_id, farmer_id, field_id, crop) on public.fertilization_plans to authenticated;
grant update (status) on public.fertilization_plans to authenticated;

create policy plans_select on public.fertilization_plans for select to authenticated
  using (
    dealer_id in (select private.my_dealer_ids())
    or id in (select private.my_farmer_plan_ids())
  );
create policy plans_insert on public.fertilization_plans for insert to authenticated
  with check (dealer_id in (select private.my_dealer_ids()) and status = 'active');
create policy plans_update on public.fertilization_plans for update to authenticated
  using (dealer_id in (select private.my_dealer_ids()))
  with check (dealer_id in (select private.my_dealer_ids()));

-- plan_versions: bayi üyeleri; çiftçi yalnızca kilitli (gönderilmiş/paylaşılmış) sürümleri görür.
grant select on public.plan_versions to authenticated;
grant insert (id, dealer_id, plan_id, note) on public.plan_versions to authenticated;
grant update (note) on public.plan_versions to authenticated;
grant delete on public.plan_versions to authenticated;

create policy plan_versions_select on public.plan_versions for select to authenticated
  using (
    dealer_id in (select private.my_dealer_ids())
    or id in (select private.my_farmer_version_ids())
  );
create policy plan_versions_insert on public.plan_versions for insert to authenticated
  with check (dealer_id in (select private.my_dealer_ids()));
create policy plan_versions_update on public.plan_versions for update to authenticated
  using (dealer_id in (select private.my_dealer_ids()))
  with check (dealer_id in (select private.my_dealer_ids()));
-- Yalnızca taslak sürüm silinebilir (trigger kilitliyi engeller).
create policy plan_versions_delete on public.plan_versions for delete to authenticated
  using (dealer_id in (select private.my_dealer_ids()) and locked_at is null);

-- plan_stages / plan_items: taslakta bayi üyeleri düzenler; çiftçi kilitli sürümünkileri görür.
grant select, delete on public.plan_stages, public.plan_items to authenticated;
grant insert (id, dealer_id, version_id, stage_no) on public.plan_stages to authenticated;
grant update (stage_no) on public.plan_stages to authenticated;
grant insert (id, dealer_id, version_id, stage_id, position, product_id, product_name, brand,
  dose_per_decare, unit) on public.plan_items to authenticated;
grant update (position, product_id, product_name, brand, dose_per_decare, unit)
  on public.plan_items to authenticated;

create policy plan_stages_select on public.plan_stages for select to authenticated
  using (
    dealer_id in (select private.my_dealer_ids())
    or version_id in (select private.my_farmer_version_ids())
  );
create policy plan_stages_insert on public.plan_stages for insert to authenticated
  with check (dealer_id in (select private.my_dealer_ids()));
create policy plan_stages_update on public.plan_stages for update to authenticated
  using (dealer_id in (select private.my_dealer_ids()))
  with check (dealer_id in (select private.my_dealer_ids()));
create policy plan_stages_delete on public.plan_stages for delete to authenticated
  using (dealer_id in (select private.my_dealer_ids()));

create policy plan_items_select on public.plan_items for select to authenticated
  using (
    dealer_id in (select private.my_dealer_ids())
    or version_id in (select private.my_farmer_version_ids())
  );
create policy plan_items_insert on public.plan_items for insert to authenticated
  with check (dealer_id in (select private.my_dealer_ids()));
create policy plan_items_update on public.plan_items for update to authenticated
  using (dealer_id in (select private.my_dealer_ids()))
  with check (dealer_id in (select private.my_dealer_ids()));
create policy plan_items_delete on public.plan_items for delete to authenticated
  using (dealer_id in (select private.my_dealer_ids()));

-- plan_shares: yalnızca bayi üyeleri; yalnızca ekleme (kayıt değiştirilemez/silinemez).
grant select on public.plan_shares to authenticated;
grant insert (id, dealer_id, plan_id, version_id, channel) on public.plan_shares to authenticated;

create policy plan_shares_select on public.plan_shares for select to authenticated
  using (dealer_id in (select private.my_dealer_ids()));
create policy plan_shares_insert on public.plan_shares for insert to authenticated
  with check (dealer_id in (select private.my_dealer_ids()));
