-- Sık kullanılanlar (Ramazan, 2026-12-13): gübre seçme ekranının üstünde bayinin SON 30 GÜNDE planlarda
-- en çok yazdığı gübreler. Dönemseldir: liste kendiliğinden değişir, bayi bir şey ayarlamaz.
-- Sayım: aynı gübre aynı planın birden çok sürümünde/sulamasında geçse de plan başına 1 sayılır.
-- Kayıtsız çiftçi planları da sayılır (bayi yazmıştır); iptal edilen planlar ve pasif ürünler sayılmaz. Yetki: security invoker → RLS (bayi yalnız kendi planlarını görür).
create or replace function public.dealer_frequent_products(
  p_dealer_id uuid,
  p_days integer default 30,
  p_limit integer default 3
)
returns table (
  id uuid,
  dealer_id uuid,
  category text,
  display_name text,
  formula text,
  default_unit text,
  is_active boolean,
  use_count integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.id, p.dealer_id, p.category, p.display_name, p.formula, p.default_unit, p.is_active,
         count(distinct fp.id)::integer as use_count
  from public.plan_items i
  join public.plan_versions v on v.id = i.version_id
  join public.fertilization_plans fp on fp.id = v.plan_id
  join public.products p on p.id = i.product_id
  where i.dealer_id = p_dealer_id
    and fp.status = 'active'
    and p.is_active
    and v.created_at >= now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365))
  group by p.id
  order by count(distinct fp.id) desc, max(v.created_at) desc, p.display_name
  limit least(greatest(coalesce(p_limit, 3), 1), 20);
$$;

comment on function public.dealer_frequent_products(uuid, integer, integer) is
  'Gübre seçiminde "Sık kullanılanlar": bayinin son p_days günde en çok plan yazdığı gübreler (plan başına 1).';

revoke execute on function public.dealer_frequent_products(uuid, integer, integer) from public, anon;
grant execute on function public.dealer_frequent_products(uuid, integer, integer) to authenticated;
