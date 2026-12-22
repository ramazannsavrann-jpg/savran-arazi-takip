-- "Bugün" isteği yapanın saat diliminde (KARARLAR 106).
begin;
select * from no_plan();
\ir ../ortak.psql

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(lower(public.istanbul_day_range('2026-12-07')), '2026-12-06 21:00+00'::timestamptz, 'Başlık yok: İstanbul günü');
select set_config('request.headers', '{"x-time-zone":"America/Sao_Paulo"}', true);
select is(lower(public.istanbul_day_range('2026-12-07')), '2026-12-07 03:00+00'::timestamptz, 'Brezilya günü');
select is(upper(public.istanbul_day_range('2026-12-07')), '2026-12-08 03:00+00'::timestamptz, 'Brezilya gününün sonu');
select set_config('request.headers', '{"x-time-zone":"America/New_York"}', true);
select is(upper(public.istanbul_day_range('2026-11-01')) - lower(public.istanbul_day_range('2026-11-01')),
  interval '25 hours', 'Saat değişen gün 25 saat');
select ok(public.dealer_dashboard('da000000-0000-0000-0000-00000000000a') ? 'plans_today', 'Özet başka dilimde de çalışır');
select set_config('request.headers', '{"x-time-zone":"Yok/Boyle"}', true);
select is(lower(public.istanbul_day_range('2026-12-07')), '2026-12-06 21:00+00'::timestamptz, 'Tanınmayan dilim: İstanbul');
select set_config('request.headers', '{"x-time-zone":"Pacific/Kiritimati"}', true);
select is(public.istanbul_today(), (now() at time zone 'Europe/Istanbul')::date, 'Abonelik günü başlıkla değişmez');
reset role;

select * from finish();
rollback;
