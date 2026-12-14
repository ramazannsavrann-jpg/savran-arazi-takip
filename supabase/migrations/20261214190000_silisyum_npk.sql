-- Silisyum ayrı kategori değil, "NPK ve saf gübreler"de (Ramazan, 2026-12-14; KARARLAR 66).
-- 'silicon' kısıtta kalır (eski APK'lar gönderebilir); trigger 'npk'ya çevirir.

create or replace function private.products_legacy_category()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.category in ('single_nutrient', 'silicon') then
    new.category := 'npk';
  end if;
  return new;
end;
$$;

update public.products set category = 'npk', sort_order = 310 where category = 'silicon' and dealer_id is null;
update public.products set category = 'npk' where category = 'silicon' and dealer_id is not null;
