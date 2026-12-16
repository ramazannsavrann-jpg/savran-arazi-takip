-- Yönetici paneli → Kullanıcılar (KARARLAR 81): giriş e-postalarını yalnız sistem yöneticisi görür.
begin;
\ir ../ortak.psql
select * from no_plan();

insert into public.push_tokens (user_id, token, platform, disabled_at) values
  ('f0000000-0000-0000-0000-000000000001', 'ExponentPushToken[kullanicilar-1]', 'android', null),
  ('b0000000-0000-0000-0000-000000000001', 'ExponentPushToken[kullanicilar-2]', 'android', now());

select tests.as_user('a0000000-0000-0000-0000-000000000001');
select throws_ok($$select * from public.admin_users()$$, 'P0001', 'not_allowed', 'Bayi sahibi kullanıcı listesini alamaz');
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select throws_ok($$select * from public.admin_users()$$, 'P0001', 'not_allowed', 'Çalışan kullanıcı listesini alamaz');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select throws_ok($$select * from public.admin_users()$$, 'P0001', 'not_allowed', 'Çiftçi kullanıcı listesini alamaz');
reset role;
select tests.as_anon();
select throws_ok($$select * from public.admin_users()$$, '42501', null, 'Girişsiz kullanıcı listesini alamaz');
reset role;

select tests.as_user('ad000000-0000-0000-0000-000000000001');
select results_eq(
  $$select email, full_name, push_enabled, is_admin, owner_of, employee_of, farmer_of from public.admin_users()
    where email like '%@test.local' order by email collate "C"$$,
  $$values
    ('a_emp@test.local'::text, 'Ayşe Çalışan'::text, false, false, '{}'::text[], '{"A Tarım"}'::text[], '{}'::text[]),
    ('a_old@test.local', 'Eski Çalışan', false, false, '{}', '{}', '{}'),
    ('a_owner@test.local', 'Ali Sahip', false, false, '{"A Tarım"}', '{}', '{}'),
    ('admin@test.local', 'Yönetici', false, true, '{}', '{}', '{}'),
    ('b_owner@test.local', 'Bekir Sahip', false, false, '{"B Tarım"}', '{}', '{}'),
    ('f1@test.local', 'İsmail Çiftçi', true, false, '{}', '{}', '{"A Tarım"}'),
    ('f2@test.local', 'Bağsız Çiftçi', false, false, '{}', '{}', '{}')$$,
  'Yönetici herkesi e-posta, rol ve bildirim durumuyla görür (çıkarılan çalışan bağlantısız)');
reset role;

select * from finish();
rollback;
