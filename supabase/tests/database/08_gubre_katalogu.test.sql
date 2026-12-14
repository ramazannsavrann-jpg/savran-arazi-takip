-- Faz 6: merkezi gübre kataloğu (seed) — ortak test verisinden ÖNCE, migration sonrası haliyle.
begin;
select * from no_plan();

select is((select count(*)::int from public.products where dealer_id is null), 63, 'Merkezi katalogda 63 ürün (KARARLAR 66, 72)');
select is(
  (select array_agg(category || ':' || n order by category) from (
    select category, count(*) n from public.products where dealer_id is null group by category) x),
  array['acid:4', 'biostimulant:4', 'calcium_boron:3', 'fruit_set:2', 'growth_stopper:1', 'humic:4',
    'micro:13', 'microbial:1', 'npk:24', 'ph:1', 'phosphorus:2', 'potassium:1', 'rooting:2', 'salinity:1'],
  'Kategori dağılımı GUBRE_KATALOGU.md ile aynı');
select ok(not exists (select 1 from public.products where category in ('single_nutrient', 'other') and dealer_id is null),
  'Merkezi katalogda eski "Tek besinli" / "Diğer" kategorisi kalmadı');
select is((select display_name from public.products where dealer_id is null and search_text like '%yogurt%'),
  'Yoğurt kalsiyum', '"yoğurt" araması Yoğurt kalsiyumu bulur');
select is((select category from public.products where display_name = 'Magnezyum sülfat' and dealer_id is null), 'npk',
  'Magnezyum NPK ve saf gübrelerde (ikincil element, iz element değil)');
select is((select category from public.products where display_name = 'Silisyum' and dealer_id is null), 'npk',
  'Silisyum NPK ve saf gübrelerde (Ramazan, 2026-12-14)');
select is((select category from public.products where display_name = 'Sitokinin' and dealer_id is null), 'fruit_set',
  'Sitokinin Tutum kategorisinde');
select ok(exists (select 1 from public.products where display_name = 'Bor' and dealer_id is null), '"Bor" var (Bot değil)');
select ok(not exists (select 1 from public.products where display_name ilike 'bot'), '"Bot" yok');
select is((select display_name from public.products where dealer_id is null and search_text like '%amonyum sulfat%'),
  'Şeker gübre (Amonyum sülfat)', '"amonyum sülfat" araması Şeker gübreyi bulur');
select is((select display_name from public.products where dealer_id is null and search_text like '%12-61-0%'),
  'MAP (Monoamonyum fosfat)', 'Formülle arama (12-61-0 → MAP)');
select is((select default_unit from public.products where display_name = 'Humik asit'), 'L', 'Sıvı biyostimülan birimi L');
select is((select default_unit from public.products where display_name = '20-20-20' and dealer_id is null), 'kg', 'NPK birimi kg');
select is((select count(*)::int from public.products where dealer_id is null and not is_active), 0, 'Hepsi aktif');

insert into public.products (dealer_id, category, display_name) values (null, 'single_nutrient', 'Eski APK deneme');
insert into public.products (dealer_id, category, display_name) values (null, 'silicon', 'Eski APK silisyum');
select is((select category from public.products where display_name = 'Eski APK silisyum'), 'npk',
  'Eski APK "Silisyum" gönderirse ürün NPK ve saf gübrelere yazılır');
select is((select category from public.products where display_name = 'Eski APK deneme'), 'npk',
  'Eski APK "Tek ve iki besinli" gönderirse ürün NPK ve saf gübrelere yazılır');

select * from finish();
rollback;
