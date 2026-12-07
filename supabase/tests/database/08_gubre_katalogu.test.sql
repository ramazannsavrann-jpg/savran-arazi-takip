-- Faz 6: merkezi gübre kataloğu (seed) — ortak test verisinden ÖNCE, migration sonrası haliyle.
begin;
select * from no_plan();

select is((select count(*)::int from public.products where dealer_id is null), 32, 'Merkezi katalogda 32 ürün');
select is(
  (select array_agg(category || ':' || n order by category) from (
    select category, count(*) n from public.products where dealer_id is null group by category) x),
  array['biostimulant:4', 'micro:5', 'npk:11', 'other:4', 'single_nutrient:8'],
  'Kategori dağılımı GUBRE_KATALOGU.md ile aynı');
select ok(exists (select 1 from public.products where display_name = 'Bor' and dealer_id is null), '"Bor" var (Bot değil)');
select ok(not exists (select 1 from public.products where display_name ilike 'bot'), '"Bot" yok');
select is((select display_name from public.products where dealer_id is null and search_text like '%amonyum sulfat%'),
  'Şeker gübre (Amonyum sülfat)', '"amonyum sülfat" araması Şeker gübreyi bulur');
select is((select display_name from public.products where dealer_id is null and search_text like '%12-61-0%'),
  'MAP (Monoamonyum fosfat)', 'Formülle arama (12-61-0 → MAP)');
select is((select default_unit from public.products where display_name = 'Humik asit'), 'L', 'Sıvı biyostimülan birimi L');
select is((select default_unit from public.products where display_name = '20-20-20' and dealer_id is null), 'kg', 'NPK birimi kg');
select is((select count(*)::int from public.products where dealer_id is null and not is_active), 0, 'Hepsi aktif');

select * from finish();
rollback;
