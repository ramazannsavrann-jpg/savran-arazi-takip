-- Katalog kategorileri (Ramazan, 2026-12-14; KARARLAR 66).
-- Yalnız damla sulamada verilen ürünler; katalog markasız (genel ürün adı).
-- Eski 5 kategori yeni listeye taşınır. Plan kalemleri ürün kopyası tuttuğu için eski planlar değişmez.
--
-- Yeni kategoriler (ekrandaki sıra istemcide, packages/supabase-client/src/products.ts):
--   npk            NPK ve saf gübreler (eski npk + single_nutrient; magnezyum burada — ikincil element)
--   micro          İz elementler (tekli + piyasadaki kombinasyonlar)
--   calcium_boron  Kalsiyum ve bor
--   humic          Hümik-fülvik asit
--   biostimulant   Amino asit ve deniz yosunu
--   rooting        Köklendirici
--   growth_stopper Durdurucu
--   fruit_set      Tutum
--   ph             pH düzenleyici
--   acid           Asitler
--   salinity       Tuzluluk giderici
--   microbial      Mikrobiyal gübre
--   silicon        Silisyum
--   potassium      Sıvı potasyum
--   phosphorus     Fosfor ve fosfit
--   other          Diğer ürünler (yalnız bayinin sınıflamadığı ürünler; boşsa ekranda görünmez)
--
-- 'single_nutrient' eski APK'lar ürün eklerken gönderebilir: kısıtta kalır, trigger 'npk'ya çevirir.

alter table public.products drop constraint if exists products_category_check;
alter table public.products add constraint products_category_check check (category in (
  'npk', 'micro', 'calcium_boron', 'humic', 'biostimulant', 'rooting', 'growth_stopper', 'fruit_set',
  'ph', 'acid', 'salinity', 'microbial', 'silicon', 'potassium', 'phosphorus', 'other',
  'single_nutrient'));

create or replace function private.products_legacy_category()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.category = 'single_nutrient' then
    new.category := 'npk';
  end if;
  return new;
end;
$$;

create trigger products_legacy_category before insert or update of category on public.products
  for each row execute function private.products_legacy_category();

-- 1) Mevcut merkezi kalemleri taşı ------------------------------------------------------------
-- Saf gübreler NPK formüllerinin arkasında dursun.
update public.products set category = 'npk', sort_order = sort_order + 200
  where dealer_id is null and category = 'single_nutrient';
-- Bayi ürünleri (varsa) de taşınır.
update public.products set category = 'npk' where dealer_id is not null and category = 'single_nutrient';

update public.products set aliases = array['kombine', 'kombine iz element', 'mikro element']
  where dealer_id is null and display_name = 'İz element';
update public.products set aliases = array['demir', 'şelat', 'eddha', 'edta']
  where dealer_id is null and display_name = 'Şelatlı demir';

update public.products set category = 'humic', sort_order = 10
  where dealer_id is null and display_name = 'Humik asit';
update public.products set category = 'humic', sort_order = 20
  where dealer_id is null and display_name = 'Fulvik asit';
update public.products set sort_order = 10 where dealer_id is null and display_name = 'Amino asit';
update public.products set sort_order = 40 where dealer_id is null and display_name = 'Deniz yosunu';

-- Eski "Diğer ürünler"deki belirsiz kalemler (KARARLAR 11) kendi kategorilerine.
update public.products set category = 'potassium', display_name = 'Sıvı potasyum', default_unit = 'L',
    aliases = array['potasyum', 'kova potasyum', 'jel potasyum'], sort_order = 10
  where dealer_id is null and display_name = 'Potasyum';
update public.products set category = 'phosphorus', aliases = array['sıvı fosfor'], sort_order = 10
  where dealer_id is null and display_name = 'Fosfor';
update public.products set category = 'calcium_boron', aliases = array['sıvı kalsiyum'], sort_order = 10
  where dealer_id is null and display_name = 'Kalsiyum';
update public.products set category = 'fruit_set', sort_order = 20
  where dealer_id is null and display_name = 'Sitokinin';

-- 2) Yeni markasız kalemler -------------------------------------------------------------------
insert into public.products (dealer_id, category, display_name, formula, aliases, default_unit, sort_order)
values
  -- NPK ve saf gübreler
  (null, 'npk', '15-5-30', '15-5-30', '{}', 'kg', 115),
  (null, 'npk', 'Üre', '46-0-0', '{}', 'kg', 290),
  (null, 'npk', 'Sıvı NPK (kova / jel)', null, '{kova gübre,jel gübre,süspansiyon}', 'kg', 300),
  -- İz elementler: tekliler + piyasada damla için satılan kombinasyonlar (katalog-arastirma, 2026-12-14)
  (null, 'micro', 'Mangan', null, '{}', 'L', 60),
  (null, 'micro', 'Bakır', null, '{}', 'L', 70),
  (null, 'micro', 'Demir-Mangan-Çinko', null, '{demir mangan çinko}', 'L', 80),
  (null, 'micro', 'Çinko-Mangan', null, '{çinko mangan}', 'L', 90),
  (null, 'micro', 'Bakır-Mangan-Çinko', null, '{bakır mangan çinko}', 'L', 100),
  (null, 'micro', 'Çinko-Bor-Molibden', null, '{çinko bor molibden,molibden}', 'L', 110),
  (null, 'micro', 'Bor-Demir-Çinko', null, '{bor demir çinko}', 'L', 120),
  (null, 'micro', 'Humatlı demir', null, '{demir humat}', 'kg', 130),
  -- Kalsiyum ve bor
  (null, 'calcium_boron', 'Yoğurt kalsiyum', null, '{yoğurt,jel kalsiyum}', 'kg', 20),
  (null, 'calcium_boron', 'Kalsiyum-Bor', null, '{kalsiyum bor}', 'L', 30),
  -- Hümik-fülvik asit
  (null, 'humic', 'Humik-fulvik asit', null, '{hümik fülvik}', 'L', 30),
  (null, 'humic', 'Potasyum humat', null, '{humat}', 'kg', 40),
  -- Amino asit ve deniz yosunu
  (null, 'biostimulant', 'Amino asit (hayvansal)', null, '{aminoasit}', 'L', 20),
  (null, 'biostimulant', 'Amino asit (bitkisel)', null, '{aminoasit}', 'L', 30),
  -- Köklendirici
  (null, 'rooting', 'Köklendirici (sıvı)', null, '{köklendirici,kök}', 'L', 10),
  (null, 'rooting', 'Köklendirici (toz)', null, '{köklendirici,kök}', 'kg', 20),
  -- Durdurucu
  (null, 'growth_stopper', 'Durdurucu', null, '{boğum kısaltıcı,generatif}', 'L', 10),
  -- Tutum
  (null, 'fruit_set', 'Çiçek-meyve tutumu', null, '{tutum,çiçek tutumu,meyve tutumu}', 'L', 10),
  -- pH düzenleyici
  (null, 'ph', 'pH düzenleyici', null, '{ph düşürücü}', 'L', 10),
  -- Asitler
  (null, 'acid', 'Karboksilik asit', null, '{}', 'L', 10),
  (null, 'acid', 'Fosforik asit', null, '{}', 'L', 20),
  (null, 'acid', 'Nitrik asit', null, '{}', 'L', 30),
  (null, 'acid', 'Sülfürik asit', null, '{}', 'L', 40),
  -- Tuzluluk giderici
  (null, 'salinity', 'Tuzluluk giderici', null, '{tuz çözücü,tuz giderici}', 'L', 10),
  -- Mikrobiyal gübre
  (null, 'microbial', 'Mikrobiyal gübre', null, '{bakteri,bakterili gübre}', 'L', 10),
  -- Silisyum
  (null, 'silicon', 'Silisyum', null, '{silis}', 'L', 10),
  -- Fosfor ve fosfit
  (null, 'phosphorus', 'Fosfit', null, '{potasyum fosfit}', 'L', 20)
on conflict (public.tr_fold(display_name)) where dealer_id is null do nothing;
