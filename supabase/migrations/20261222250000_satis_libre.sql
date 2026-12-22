-- Çiftçi satışlarında libre (Ramazan, 2026-12-22; KARARLAR 109). Uygulama yalnız libre kullanan ülkelerde gösterir.
alter table public.sales drop constraint sales_unit_check;
alter table public.sales add constraint sales_unit_check check (unit in ('kg', 'lb', 'kasa', 'adet'));
