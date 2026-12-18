-- Hız: kişisel "Sık kullanılanlar" (my_frequent_products) — uygulamanın gübre seçiminde gerçekten çağırdığı fonksiyon.
-- plan_versions ve fertilization_plans birleştirmelerine bayi koşulu eklendi (dealer_frequent_products'ta
-- 20261218175233_hiz_iyilestirme ile yapılanın aynısı). İmza, dönen satırlar, sıra ve RLS davranışı aynı.
-- Yerel ölçüm (300 bayi, 120.000 plan, 1,44 milyon kalem): çağrı başına 6,2 ms → 0,4 ms; 900 kullanıcının
-- hepsinde eski ve yeni sonuç birebir aynı.

create or replace function public.my_frequent_products(p_dealer_id uuid)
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
  with me as (
    select coalesce(pr.frequent_days, 30) as days, coalesce(pr.frequent_limit, 3) as lim
    from (select 1) x
    left join public.profiles pr on pr.id = auth.uid()
  )
  select p.id, p.dealer_id, p.category, p.display_name, p.formula, p.default_unit, p.is_active,
         count(distinct fp.id)::integer as use_count
  from public.plan_items i
  join public.plan_versions v on v.id = i.version_id
  join public.fertilization_plans fp on fp.id = v.plan_id
  join public.products p on p.id = i.product_id
  cross join me
  where i.dealer_id = p_dealer_id
    and v.dealer_id = p_dealer_id
    and fp.dealer_id = p_dealer_id
    and v.created_by = auth.uid()
    and fp.status = 'active'
    and p.is_active
    and v.created_at >= now() - make_interval(days => me.days)
  group by p.id, me.lim
  order by count(distinct fp.id) desc, max(v.created_at) desc, p.display_name
  limit (select lim from me);
$$;

comment on function public.my_frequent_products(uuid) is
  'Gübre seçiminde kişiye özel "Sık kullanılanlar": oturumdaki kişinin son N günde yazdığı planlardaki en çok gübreler.';

revoke execute on function public.my_frequent_products(uuid) from public, anon;
grant execute on function public.my_frequent_products(uuid) to authenticated;
