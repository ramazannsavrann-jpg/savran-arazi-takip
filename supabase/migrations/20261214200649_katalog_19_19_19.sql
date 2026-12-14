-- 19-19-19 kataloğa eklendi (Ramazan, 2026-12-14; KARARLAR 72). 13-40-13, 12-12-36 ve KAN eklenmedi
-- (yalnız Gübre Karışımı tablosunda bilgi olarak duruyor).
insert into public.products (dealer_id, category, display_name, formula, aliases, default_unit, sort_order)
values (null, 'npk', '19-19-19', '19-19-19', '{}', 'kg', 12)
on conflict (public.tr_fold(display_name)) where dealer_id is null do nothing;
