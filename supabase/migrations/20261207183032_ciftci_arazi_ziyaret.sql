-- Faz 1 / 2 — Çiftçi (bayi kaydı), çiftçi hesabı bağlantısı, bağlantı kodları, arazi, sezon, ziyaret.
--
-- Tenant: her satırda dealer_id var. Alt tablolarda (arazi, sezon, ziyaret) dealer_id, üst kaydın
-- dealer_id'si ile bileşik yabancı anahtarla bağlanır → bir bayinin arazisi başka bayinin
-- çiftçisine bağlanamaz. Silme yok (kayıtlar korunur).

-- ---------------------------------------------------------------------------
-- Çiftçi (bayinin tuttuğu kayıt)
-- ---------------------------------------------------------------------------

create table public.farmers (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  phone text not null check (char_length(trim(phone)) between 7 and 32),
  village text check (char_length(village) <= 80),
  district text check (char_length(district) <= 80),
  search_name text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, dealer_id)
);
comment on table public.farmers is
  'Bayinin çiftçi kaydı. Aynı telefon farklı bayilerde olabilir; bayiler birbirininkini göremez.';
comment on column public.farmers.search_name is 'tr_fold(full_name): Türkçe karaktersiz arama anahtarı.';

create index farmers_dealer_idx on public.farmers (dealer_id);
create index farmers_search_trgm_idx on public.farmers using gin (search_name extensions.gin_trgm_ops);

create or replace function private.farmers_search()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.search_name := public.tr_fold(new.full_name);
  return new;
end;
$$;

create trigger farmers_search before insert or update of full_name on public.farmers
  for each row execute function private.farmers_search();
create trigger farmers_created_by before insert on public.farmers
  for each row execute function private.set_created_by();
create trigger farmers_updated_at before update on public.farmers
  for each row execute function private.set_updated_at();
create trigger farmers_immutable before update on public.farmers
  for each row execute function private.forbid_column_change('id', 'dealer_id', 'created_by', 'created_at');

-- ---------------------------------------------------------------------------
-- Çiftçi hesabı ↔ bayi kaydı bağlantısı (Faz 10'da bağlantı koduyla kurulur)
-- ---------------------------------------------------------------------------

create table public.farmer_links (
  farmer_id uuid primary key,
  dealer_id uuid not null,
  user_id uuid not null references public.profiles (id),
  linked_at timestamptz not null default now(),
  foreign key (farmer_id, dealer_id) references public.farmers (id, dealer_id),
  unique (dealer_id, user_id)
);
comment on table public.farmer_links is
  'Çiftçinin hesabı bir bayideki çiftçi kaydına bağlı. Bir çiftçi birden çok bayiye bağlanabilir. '
  'İstemci doğrudan yazamaz (bağlantı kodu fonksiyonu ile).';
create index farmer_links_user_idx on public.farmer_links (user_id);

-- Bağlantı kodları: süreli, tek kullanımlık; kodun kendisi değil özeti (hash) saklanır.
create table public.link_codes (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null,
  farmer_id uuid not null,
  code_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles (id),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  foreign key (farmer_id, dealer_id) references public.farmers (id, dealer_id),
  check (expires_at > created_at),
  check ((used_at is null) = (used_by is null))
);
create index link_codes_farmer_idx on public.link_codes (farmer_id);

-- Çiftçi rolündeki kullanıcının bağlı olduğu çiftçi kayıtları ve bayiler.
create or replace function private.my_farmer_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select farmer_id from public.farmer_links where user_id = (select auth.uid());
$$;

create or replace function private.my_linked_dealer_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select dealer_id from public.farmer_links where user_id = (select auth.uid());
$$;

-- Çiftçi, bağlı olduğu bayilerin bilgisini (adını) görür: Profil → bağlı bayiler.
drop policy dealers_select on public.dealers;
create policy dealers_select on public.dealers for select to authenticated
  using (
    id in (select private.my_dealer_ids())
    or id in (select private.my_linked_dealer_ids())
    or (select private.is_admin())
  );

-- ---------------------------------------------------------------------------
-- Arazi / sera ve sezonlar
-- ---------------------------------------------------------------------------

create table public.fields (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null,
  farmer_id uuid not null,
  name text not null check (char_length(trim(name)) between 1 and 120),
  area_decare numeric(10, 2) check (area_decare > 0),
  crop text check (char_length(crop) <= 80),
  variety text check (char_length(variety) <= 80),
  planted_on date,
  -- Konum: tek nokta, yalnızca bayi araziye gidince telefondan işaretler (sürekli takip yok).
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  location_accuracy_m numeric(8, 1) check (location_accuracy_m >= 0),
  location_set_at timestamptz,
  location_set_by uuid references public.profiles (id),
  notes text check (char_length(notes) <= 2000),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (farmer_id, dealer_id) references public.farmers (id, dealer_id),
  unique (id, dealer_id),
  check ((latitude is null) = (longitude is null))
);
create index fields_dealer_idx on public.fields (dealer_id);
create index fields_farmer_idx on public.fields (farmer_id);

-- Konum değişince kim/ne zaman bilgisini sunucu doldurur.
create or replace function private.fields_location_meta()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.latitude is distinct from old.latitude
     or new.longitude is distinct from old.longitude then
    if new.latitude is null then
      new.location_set_at := null;
      new.location_set_by := null;
      new.location_accuracy_m := null;
    else
      new.location_set_at := now();
      new.location_set_by := auth.uid();
    end if;
  end if;
  return new;
end;
$$;

create trigger fields_location_meta before insert or update on public.fields
  for each row execute function private.fields_location_meta();
create trigger fields_created_by before insert on public.fields
  for each row execute function private.set_created_by();
create trigger fields_updated_at before update on public.fields
  for each row execute function private.set_updated_at();
create trigger fields_immutable before update on public.fields
  for each row execute function private.forbid_column_change(
    'id', 'dealer_id', 'farmer_id', 'created_by', 'created_at');

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null,
  field_id uuid not null,
  name text not null check (char_length(trim(name)) between 1 and 80),
  crop text check (char_length(crop) <= 80),
  variety text check (char_length(variety) <= 80),
  started_on date,
  ended_on date,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (field_id, dealer_id) references public.fields (id, dealer_id),
  check (ended_on is null or started_on is null or ended_on >= started_on)
);
create index seasons_field_idx on public.seasons (field_id);
create index seasons_dealer_idx on public.seasons (dealer_id);

create trigger seasons_created_by before insert on public.seasons
  for each row execute function private.set_created_by();
create trigger seasons_updated_at before update on public.seasons
  for each row execute function private.set_updated_at();
create trigger seasons_immutable before update on public.seasons
  for each row execute function private.forbid_column_change(
    'id', 'dealer_id', 'field_id', 'created_by', 'created_at');

-- ---------------------------------------------------------------------------
-- Ziyaretler
-- ---------------------------------------------------------------------------

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null,
  field_id uuid not null,
  visited_at timestamptz not null default now(),
  visited_by uuid references public.profiles (id),
  note text check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  foreign key (field_id, dealer_id) references public.fields (id, dealer_id)
);
create index visits_field_idx on public.visits (field_id, visited_at desc);
create index visits_dealer_idx on public.visits (dealer_id, visited_at desc);

-- Ziyareti yapan: oturumdaki kullanıcı.
create or replace function private.visits_set_visitor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.visited_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger visits_set_visitor before insert on public.visits
  for each row execute function private.visits_set_visitor();
create trigger visits_immutable before update on public.visits
  for each row execute function private.forbid_column_change(
    'id', 'dealer_id', 'field_id', 'visited_by', 'created_at');

grant execute on all functions in schema private to authenticated;
revoke execute on function private.next_member_no(), private.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Yetkiler + RLS
-- ---------------------------------------------------------------------------

alter table public.farmers enable row level security;
alter table public.farmer_links enable row level security;
alter table public.link_codes enable row level security;
alter table public.fields enable row level security;
alter table public.seasons enable row level security;
alter table public.visits enable row level security;

revoke all on public.farmers, public.farmer_links, public.link_codes,
  public.fields, public.seasons, public.visits from anon, authenticated;

-- farmers: bayi üyeleri okur/ekler/günceller; bağlı çiftçi kendi kaydını okur. Silme yok.
grant select on public.farmers to authenticated;
grant insert (id, dealer_id, full_name, phone, village, district) on public.farmers to authenticated;
grant update (full_name, phone, village, district) on public.farmers to authenticated;

create policy farmers_select on public.farmers for select to authenticated
  using (
    dealer_id in (select private.my_dealer_ids())
    or id in (select private.my_farmer_ids())
  );
create policy farmers_insert on public.farmers for insert to authenticated
  with check (dealer_id in (select private.my_dealer_ids()));
create policy farmers_update on public.farmers for update to authenticated
  using (dealer_id in (select private.my_dealer_ids()))
  with check (dealer_id in (select private.my_dealer_ids()));

-- farmer_links: bayi üyeleri kendi bayisininkini, çiftçi kendisininkini görür. Yazma yok (fonksiyonla).
grant select on public.farmer_links to authenticated;
create policy farmer_links_select on public.farmer_links for select to authenticated
  using (dealer_id in (select private.my_dealer_ids()) or user_id = (select auth.uid()));

-- link_codes: yalnızca bayi üyeleri görür (kod üretme/kullanma Faz 10'da fonksiyonla).
grant select (id, dealer_id, farmer_id, expires_at, used_at, used_by, created_by, created_at)
  on public.link_codes to authenticated;
create policy link_codes_select on public.link_codes for select to authenticated
  using (dealer_id in (select private.my_dealer_ids()));

-- fields: bayi üyeleri okur/ekler/günceller; bağlı çiftçi kendi arazilerini okur.
grant select on public.fields to authenticated;
grant insert (id, dealer_id, farmer_id, name, area_decare, crop, variety, planted_on,
  latitude, longitude, location_accuracy_m, notes) on public.fields to authenticated;
grant update (name, area_decare, crop, variety, planted_on,
  latitude, longitude, location_accuracy_m, notes) on public.fields to authenticated;

create policy fields_select on public.fields for select to authenticated
  using (
    dealer_id in (select private.my_dealer_ids())
    or farmer_id in (select private.my_farmer_ids())
  );
create policy fields_insert on public.fields for insert to authenticated
  with check (dealer_id in (select private.my_dealer_ids()));
create policy fields_update on public.fields for update to authenticated
  using (dealer_id in (select private.my_dealer_ids()))
  with check (dealer_id in (select private.my_dealer_ids()));

-- seasons: fields ile aynı.
grant select on public.seasons to authenticated;
grant insert (id, dealer_id, field_id, name, crop, variety, started_on, ended_on)
  on public.seasons to authenticated;
grant update (name, crop, variety, started_on, ended_on) on public.seasons to authenticated;

create policy seasons_select on public.seasons for select to authenticated
  using (
    dealer_id in (select private.my_dealer_ids())
    or field_id in (
      select f.id from public.fields f where f.farmer_id in (select private.my_farmer_ids())
    )
  );
create policy seasons_insert on public.seasons for insert to authenticated
  with check (dealer_id in (select private.my_dealer_ids()));
create policy seasons_update on public.seasons for update to authenticated
  using (dealer_id in (select private.my_dealer_ids()))
  with check (dealer_id in (select private.my_dealer_ids()));

-- visits: yalnızca bayi üyeleri (çiftçi menüsünde ziyaret yok).
grant select on public.visits to authenticated;
grant insert (id, dealer_id, field_id, visited_at, note) on public.visits to authenticated;
grant update (visited_at, note) on public.visits to authenticated;

create policy visits_select on public.visits for select to authenticated
  using (dealer_id in (select private.my_dealer_ids()));
create policy visits_insert on public.visits for insert to authenticated
  with check (dealer_id in (select private.my_dealer_ids()));
create policy visits_update on public.visits for update to authenticated
  using (dealer_id in (select private.my_dealer_ids()))
  with check (dealer_id in (select private.my_dealer_ids()));
