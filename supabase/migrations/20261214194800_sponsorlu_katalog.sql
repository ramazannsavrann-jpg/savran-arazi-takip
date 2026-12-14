-- Sponsorlu firma kataloğu (Ramazan, 2026-12-14; KARARLAR 71).
-- Gübre seçiminde katalogun en üstünde bir kez "<Firma> ürünleri · Sponsorlu" satırı; dokununca firmanın ürünleri
-- açılır, bayi isterse plana yazar. Genel katalog markasız kalır. İlaç tarafında reklam yok.
-- Şimdilik yönetici (Ramazan) web panelinden firmayı ekler, ürünlerini yazar, "Sponsor" anahtarını açıp kapatır.
-- Uygulama içi abonelikle ödeme (Google Play / App Store) mağaza yayınından sonra eklenecek: o zaman görünürlük
-- ödemeye bağlanır (ödeme alınamazsa 1 gün sonra kalkar).

create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  is_active boolean not null default false,
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.sponsors is
  'Sponsor firmalar. is_active: yönetici "Sponsor" anahtarı; açıkken ürünleri katalogun üstünde görünür.';

create unique index sponsors_name_uq on public.sponsors (public.tr_fold(name));

create trigger sponsors_created_by before insert on public.sponsors
  for each row execute function private.set_created_by();
create trigger sponsors_updated_at before update on public.sponsors
  for each row execute function private.set_updated_at();
create trigger sponsors_immutable before update on public.sponsors
  for each row execute function private.forbid_column_change('id', 'created_by', 'created_at');
create trigger sponsors_admin_audit after insert or update on public.sponsors
  for each row execute function private.log_admin_change();

alter table public.sponsors enable row level security;

grant select on public.sponsors to authenticated;
grant insert (name, is_active, sort_order) on public.sponsors to authenticated;
grant update (name, is_active, sort_order) on public.sponsors to authenticated;

-- Herkes yalnız aktif sponsoru görür; yönetici hepsini.
create policy sponsors_select on public.sponsors for select to authenticated
  using (is_active or (select private.is_admin()));
create policy sponsors_insert on public.sponsors for insert to authenticated
  with check ((select private.is_admin()));
create policy sponsors_update on public.sponsors for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Sponsor ürünleri products tablosunda (plan kalemi ürün kopyası tuttuğu için plana diğer gübreler gibi yazılır).
alter table public.products add column sponsor_id uuid references public.sponsors (id);
create index products_sponsor_idx on public.products (sponsor_id) where sponsor_id is not null;

alter table public.products drop constraint if exists products_category_check;
alter table public.products add constraint products_category_check check (category in (
  'npk', 'micro', 'calcium_boron', 'humic', 'biostimulant', 'rooting', 'growth_stopper', 'fruit_set',
  'ph', 'acid', 'salinity', 'microbial', 'silicon', 'potassium', 'phosphorus', 'other', 'sponsor',
  'single_nutrient'));

-- Sponsor ürünü yalnız merkezi ürün olabilir, kategorisi 'sponsor' olur; sponsorsuz ürün 'sponsor' olamaz.
alter table public.products add constraint products_sponsor_check check (
  (sponsor_id is null and category <> 'sponsor')
  or (sponsor_id is not null and dealer_id is null and category = 'sponsor'));

grant insert (sponsor_id) on public.products to authenticated;
grant update (sponsor_id) on public.products to authenticated;

-- Kapalı sponsorun ürünleri bayilere görünmez (yönetici görür).
alter policy products_select on public.products
  using (
    (dealer_id is null and (
      sponsor_id is null
      or exists (select 1 from public.sponsors s where s.id = sponsor_id and s.is_active)
    ))
    or dealer_id in (select private.my_dealer_ids())
    or (select private.is_admin())
  );

alter publication supabase_realtime add table public.sponsors;
