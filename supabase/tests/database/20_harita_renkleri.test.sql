-- Harita renkleri: gün sınırları + renkler; yalnız sahip değiştirir, başka bayi göremez.
begin;
select * from no_plan();
\ir ../ortak.psql

select results_eq(
  $$select visit_recent_days::int, visit_warn_days::int, visit_color_recent, visit_color_warn,
           visit_color_long, visit_color_never
    from public.dealers where id = 'da000000-0000-0000-0000-00000000000a'$$,
  $$values (6, 14, '#1769D2'::text, '#F2B705'::text, '#D62828'::text, '#2B2B2B'::text)$$,
  'Varsayılan: 0–6 mavi, 7–14 sarı, 15+ kırmızı, hiç gidilmedi siyah');

-- Sahip değiştirir
select tests.as_user('a0000000-0000-0000-0000-000000000001');
update public.dealers set visit_recent_days = 15, visit_warn_days = 30, visit_color_warn = '#7B3FC4'
  where id = 'da000000-0000-0000-0000-00000000000a';
select results_eq(
  $$select visit_recent_days::int, visit_warn_days::int, visit_color_warn
    from public.dealers where id = 'da000000-0000-0000-0000-00000000000a'$$,
  $$values (15, 30, '#7B3FC4'::text)$$, 'Sahip gün sınırlarını ve rengi değiştirir');
select throws_ok(
  $$update public.dealers set visit_recent_days = 20, visit_warn_days = 20
    where id = 'da000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'İkinci sınır birinciden büyük olmalı');
select throws_ok(
  $$update public.dealers set visit_color_recent = '#00FF00' where id = 'da000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Listede olmayan renk (yeşil) kabul edilmez');
select throws_ok(
  $$update public.dealers set visit_recent_days = 0 where id = 'da000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'En az 1 gün');
reset role;

-- Çalışan okur ama değiştiremez
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is((select visit_recent_days::int from public.dealers where id = 'da000000-0000-0000-0000-00000000000a'),
  15, 'Çalışan ayarı görür (haritayı renklendirmek için)');
update public.dealers set visit_recent_days = 3 where id = 'da000000-0000-0000-0000-00000000000a';
reset role;
select is((select visit_recent_days::int from public.dealers where id = 'da000000-0000-0000-0000-00000000000a'),
  15, 'Çalışanın değişikliği yazılmaz (RLS)');

-- Başka bayinin sahibi göremez ve değiştiremez
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.dealers where id = 'da000000-0000-0000-0000-00000000000a'), 0,
  'Başka bayi ayarı göremez');
update public.dealers set visit_recent_days = 2 where id = 'da000000-0000-0000-0000-00000000000a';
reset role;
select is((select visit_recent_days::int from public.dealers where id = 'da000000-0000-0000-0000-00000000000a'),
  15, 'Başka bayi değiştiremez');

select * from finish();
rollback;
