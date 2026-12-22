-- Sponsor yalnız seçilen ülkelerdeki bayilerde görünür (KARARLAR 84, 108). Ülke, bayinin kayıtlı ülkesidir.
-- Mevcut sponsorlar Türkiye'de kalır.

create or replace function private.valid_countries(p text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select cardinality(p) > 0 and coalesce(bool_and(c ~ '^[A-Z]{2}$'), false) from unnest(p) c;
$$;

alter table public.sponsors
  add column countries text[] not null default '{TR}' check (private.valid_countries(countries));
comment on column public.sponsors.countries is
  'Gösterileceği ülkeler (ISO, iki harf). En az bir ülke; bayinin dealers.country değeri burada olmalı.';
grant insert (countries) on public.sponsors to authenticated;
grant update (countries) on public.sponsors to authenticated;

create or replace function private.my_dealer_countries()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(distinct d.country), '{}')
  from public.dealer_members m
  join public.dealers d on d.id = m.dealer_id
  where m.user_id = (select auth.uid()) and m.is_active;
$$;
revoke execute on function private.my_dealer_countries() from public, anon;
grant execute on function private.my_dealer_countries() to authenticated;
revoke execute on function private.valid_countries(text[]) from public, anon;
grant execute on function private.valid_countries(text[]) to authenticated;

alter policy sponsors_select on public.sponsors
  using (
    (is_active and countries && (select private.my_dealer_countries()))
    or (select private.is_admin())
  );

-- products_select sponsoru public.sponsors üzerinden denetler; oradaki kural (ülke dahil) kullanıcı adına uygulandığı için
-- başka ülkenin sponsor ürünü de görünmez (test: 40_sponsor_ulkeleri).
