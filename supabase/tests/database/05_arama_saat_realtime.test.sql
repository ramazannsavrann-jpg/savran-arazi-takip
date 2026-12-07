-- Türkçe arama anahtarı, İstanbul günü ve anlık senkron (Realtime) yayını.
begin;
\ir ../ortak.psql
select * from no_plan();

-- Türkçe arama: büyük/küçük harf (İ/ı) ve Türkçe karaktersiz yazım aynı sonucu verir.
select is(public.tr_fold('İSMAİL Şükrü  Öztürk'), 'ismail sukru ozturk', 'İ/Ş/Ü/Ö katlanır');
select is(public.tr_fold('IŞIK Çağrı'), 'isik cagri', 'I → ı → i katlanır');
select is(public.tr_fold('ismail'), public.tr_fold('İSMAİL'), 'ismail = İSMAİL');
select is(public.tr_fold('   '), null, 'Boş metin → null');
select is(
  (select search_name from public.farmers where id = 'fa000000-0000-0000-0000-00000000000a'),
  'ismail sukru ozturk', 'Çiftçi arama anahtarı otomatik dolar');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.visible('farmers', $$search_name like '%' || public.tr_fold('şükrü') || '%'$$), 1,
  'Çiftçi adı Türkçe karakterle aranır');
select is(tests.visible('farmers', $$search_name like '%' || public.tr_fold('sukru') || '%'$$), 1,
  'Çiftçi adı Türkçe karaktersiz aranır');
select is(tests.visible('farmers', $$search_name like '%' || public.tr_fold('bora') || '%'$$), 0,
  'Arama başka bayinin çiftçisini bulmaz');
select is(tests.visible('products', $$search_text like '%' || public.tr_fold('amonyum') || '%'$$), 1,
  'Şeker gübre "amonyum sülfat" diye de bulunur');
reset role;

update public.farmers set full_name = 'Hüseyin Ağaç' where id = 'fa000000-0000-0000-0000-00000000000a';
select is((select search_name from public.farmers where id = 'fa000000-0000-0000-0000-00000000000a'),
  'huseyin agac', 'Ad değişince arama anahtarı güncellenir');

-- İstanbul günü (UTC+3): "Bugün" / "Dün" filtreleri.
select is(lower(public.istanbul_day_range('2026-12-07')), '2026-12-06 21:00:00+00'::timestamptz,
  'İstanbul günü UTC 21:00''de başlar');
select is(upper(public.istanbul_day_range('2026-12-07')), '2026-12-07 21:00:00+00'::timestamptz,
  'İstanbul günü ertesi gün UTC 21:00''de biter');
select ok('2026-12-06 22:30:00+00'::timestamptz <@ public.istanbul_day_range('2026-12-07'),
  'UTC 22:30 İstanbul''da ertesi gün sayılır');
select is(public.istanbul_today(), (now() at time zone 'Europe/Istanbul')::date, 'istanbul_today');

-- Anlık senkron: ilgili tablolar Realtime yayınında.
select ok(
  exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t),
  'Realtime yayınında: ' || t)
from unnest(array[
  'farmers', 'fields', 'seasons', 'visits', 'fertilization_plans', 'plan_versions',
  'plan_stages', 'plan_items', 'plan_shares', 'notifications'
]) t;
select ok(
  not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename in ('link_codes', 'push_tokens', 'admin_audit_log')),
  'Gizli tablolar Realtime yayınında değil');

-- Tüm public tablolarında RLS açık.
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0, 'public şemasındaki tüm tablolarda RLS açık');

select * from finish();
rollback;
