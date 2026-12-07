-- Faz 6 — Merkezi gübre kataloğu (ilk liste: docs/GUBRE_KATALOGU.md).
-- Yönetici panelinden (Faz 14) düzenlenebilir başlangıç verisi. Tekrar çalıştırılırsa aynı adlar atlanır.
-- Varsayılan birim yalnız öneridir; planda kalem bazında değiştirilebilir.
-- "kg veya L" yazan kalemlerde: sıvı ürünler L, katılar kg (KARARLAR 32).

-- Aynı ad kuralı Türkçe harflere duyarlı olsun: lower('SIVI') = 'sivi' ≠ 'sıvı' sorunu (testte bulundu).
-- tr_fold ile: "Sıvı Kalsiyum" = "SIVI KALSIYUM" = "sivi kalsiyum" → aynı ürün sayılır.
drop index public.products_central_name_uq;
drop index public.products_dealer_name_uq;
create unique index products_central_name_uq on public.products (public.tr_fold(display_name)) where dealer_id is null;
create unique index products_dealer_name_uq on public.products (dealer_id, public.tr_fold(display_name))
  where dealer_id is not null;

insert into public.products (dealer_id, category, display_name, formula, aliases, default_unit, sort_order)
values
  -- 1. NPK – suda çözünen
  (null, 'npk', '18-18-18', '18-18-18', '{}', 'kg', 10),
  (null, 'npk', '20-20-20', '20-20-20', '{}', 'kg', 20),
  (null, 'npk', '20-10-20', '20-10-20', '{}', 'kg', 30),
  (null, 'npk', '17-7-21', '17-7-21', '{}', 'kg', 40),
  (null, 'npk', '16-8-24', '16-8-24', '{}', 'kg', 50),
  (null, 'npk', '15-30-15', '15-30-15', '{}', 'kg', 60),
  (null, 'npk', '30-10-10', '30-10-10', '{}', 'kg', 70),
  (null, 'npk', '10-40-10', '10-40-10', '{}', 'kg', 80),
  (null, 'npk', '10-52-10', '10-52-10', '{}', 'kg', 90),
  (null, 'npk', '12-0-40', '12-0-40', '{}', 'kg', 100),
  (null, 'npk', '15-15-15', '15-15-15', '{}', 'kg', 110),
  -- 2. Tek ve iki besinli suda çözünenler
  (null, 'single_nutrient', 'MAP (Monoamonyum fosfat)', '12-61-0', '{monoamonyum fosfat}', 'kg', 10),
  (null, 'single_nutrient', 'MKP (Monopotasyum fosfat)', '0-52-34', '{monopotasyum fosfat}', 'kg', 20),
  (null, 'single_nutrient', 'Potasyum nitrat', '13-0-46', '{}', 'kg', 30),
  (null, 'single_nutrient', 'Potasyum sülfat', '0-0-51', '{}', 'kg', 40),
  (null, 'single_nutrient', 'Kalsiyum nitrat', '15,5-0-0 + CaO', '{}', 'kg', 50),
  (null, 'single_nutrient', 'Magnezyum nitrat', null, '{}', 'kg', 60),
  (null, 'single_nutrient', 'Magnezyum sülfat', null, '{}', 'kg', 70),
  (null, 'single_nutrient', 'Şeker gübre (Amonyum sülfat)', '21-0-0 + S', '{amonyum sülfat,şeker gübre}', 'kg', 80),
  -- 3. Mikro elementler
  (null, 'micro', 'İz element', null, '{mikro element}', 'L', 10),
  (null, 'micro', 'Şelatlı demir', null, '{demir,şelat}', 'kg', 20),
  (null, 'micro', 'Çinko', null, '{}', 'L', 30),
  (null, 'micro', 'Çinko-Bor', null, '{çinko bor}', 'L', 40),
  (null, 'micro', 'Bor', null, '{}', 'L', 50),
  -- 4. Biyostimülan / organik
  (null, 'biostimulant', 'Humik asit', null, '{hümik asit}', 'L', 10),
  (null, 'biostimulant', 'Fulvik asit', null, '{}', 'L', 20),
  (null, 'biostimulant', 'Amino asit', null, '{aminoasit}', 'L', 30),
  (null, 'biostimulant', 'Deniz yosunu', null, '{yosun}', 'L', 40),
  -- 5. Listedeki haliyle kalan kalemler (KARARLAR 11)
  (null, 'other', 'Potasyum', null, '{}', 'kg', 10),
  (null, 'other', 'Fosfor', null, '{}', 'kg', 20),
  (null, 'other', 'Kalsiyum', null, '{}', 'kg', 30),
  (null, 'other', 'Sitokinin', null, '{}', 'kg', 40)
on conflict (public.tr_fold(display_name)) where dealer_id is null do nothing;

-- Katalog listesi: kategori + sıra.
create index products_category_sort_idx on public.products (category, sort_order, display_name);
