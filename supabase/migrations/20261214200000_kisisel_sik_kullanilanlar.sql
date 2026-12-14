-- Kişiye özel "Sık kullanılanlar" (Ramazan, 2026-12-14; KARARLAR 70).
-- Her çalışan kendi yazdığı planlara göre kendi listesini görür (ör. biri sezona 18-18-18 ile, biri 16-8-24 ile
-- başlar). Gün (7/15/30/60) ve adet (3/5) kişinin hesabında; varsayılan 30 gün, 3 gübre.
-- Yeni başlayanın listesi boştur, plan yazdıkça dolar. Eski APK'lar için dealer_frequent_products değişmedi.

alter table public.profiles
  add column frequent_days smallint not null default 30 check (frequent_days in (7, 15, 30, 60)),
  add column frequent_limit smallint not null default 3 check (frequent_limit in (3, 5));
comment on column public.profiles.frequent_days is 'Sık kullanılanlar: son kaç günde yazılan planlara bakılır (kişisel ayar).';
comment on column public.profiles.frequent_limit is 'Sık kullanılanlar: en fazla kaç gübre gösterilir (kişisel ayar).';

grant update (frequent_days, frequent_limit) on public.profiles to authenticated;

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
