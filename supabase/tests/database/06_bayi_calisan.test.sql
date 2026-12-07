-- Faz 3: bayi başvurusu, yönetici onayı, çalışan ekle/çıkar, onaysız bayinin yazamaması.
begin;
\ir ../ortak.psql
select * from no_plan();

-- Yeni kullanıcılar: başvuran (yeni bayi sahibi), aday çalışan, başka bir kişi.
insert into auth.users (id, email, raw_user_meta_data) values
  ('c0000000-0000-0000-0000-000000000001', 'yeni_sahip@test.local', '{"full_name":"Yeni Sahip"}'),
  ('c0000000-0000-0000-0000-000000000002', 'aday@test.local', '{"full_name":"Aday Çalışan"}');

-- Üye numaraları gerçekte sahibe çalışan tarafından söylenir; testte önceden okunur (RLS dışında).
create temp table uye_no as select id, member_no from public.profiles;
grant select on uye_no to authenticated;

-- ---------------------------------------------------------------- Başvuru
select tests.as_user('c0000000-0000-0000-0000-000000000001');
select throws_ok($$select public.apply_for_dealer('X', '05551112233', 'Antalya', 'Kumluca')$$,
  'P0001', 'name_required', 'Bayi adı en az 2 harf');
select throws_ok($$select public.apply_for_dealer('Yeni Tarım', '123', 'Antalya', 'Kumluca')$$,
  'P0001', 'phone_required', 'Telefon en az 10 rakam');
select lives_ok($$select public.apply_for_dealer('Yeni Tarım', '0555 111 22 33', 'Antalya', 'Kumluca')$$,
  'Bağlı olmayan kullanıcı bayi başvurusu yapabilir');
select is((select status from public.dealers where name = 'Yeni Tarım'), 'pending', 'Başvuru "inceleniyor" durumunda');
select is((select role from public.dealer_members m join public.dealers d on d.id = m.dealer_id where d.name = 'Yeni Tarım'),
  'owner', 'Başvuran bayinin sahibi oldu');
select throws_ok($$select public.apply_for_dealer('İkinci Tarım', '05551112233', 'Antalya', 'Kumluca')$$,
  'P0001', 'already_member', 'Bir bayiye bağlı kişi ikinci başvuru yapamaz');

-- Onaylanmamış bayi veri yazamaz (yalnız okur).
select throws_ok(
  format($$insert into public.farmers (dealer_id, full_name, phone) values (%L, 'Çiftçi', '05550000000')$$,
    (select id from public.dealers where name = 'Yeni Tarım')),
  '42501', null, 'Onaylanmamış bayi çiftçi ekleyemez');
select is(tests.visible('dealers'), 1, 'Başvuran kendi bayisini (inceleniyor) görür');
select throws_ok(
  format($$update public.dealers set status = 'active' where id = %L$$, (select id from public.dealers where name = 'Yeni Tarım')),
  '42501', null, 'Başvuran kendi bayisini onaylayamaz');
select throws_ok(
  format($$select public.review_dealer_application(%L, true)$$, (select id from public.dealers where name = 'Yeni Tarım')),
  'P0001', 'not_admin', 'Yönetici olmayan başvuru onaylayamaz');
select throws_ok(
  format($$select public.add_dealer_employee(%L, 'ST000001')$$, (select id from public.dealers where name = 'Yeni Tarım')),
  'P0001', 'dealer_not_active', 'Onaylanmamış bayi çalışan ekleyemez');
reset role;

-- ---------------------------------------------------------------- Yönetici onayı
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is(tests.visible('dealers', $$status = 'pending'$$), 1, 'Yönetici bekleyen başvuruyu görür');
select is(
  public.review_dealer_application((select id from public.dealers where name = 'Yeni Tarım'), true),
  'active', 'Yönetici başvuruyu onaylar');
select throws_ok(
  format($$select public.review_dealer_application(%L, true)$$, (select id from public.dealers where name = 'Yeni Tarım')),
  'P0001', 'not_pending', 'Onaylanmış başvuru tekrar değerlendirilemez');
select is(tests.visible('admin_audit_log', $$target_table = 'dealers' and details -> 'new' ->> 'status' = 'active'$$), 1,
  'Onay erişim kaydına yazıldı');
reset role;

select tests.as_user('c0000000-0000-0000-0000-000000000001');
select lives_ok(
  format($$insert into public.farmers (dealer_id, full_name, phone) values (%L, 'İlk Çiftçi', '05550000000')$$,
    (select id from public.dealers where name = 'Yeni Tarım')),
  'Onaydan sonra bayi çiftçi ekleyebilir');

-- ---------------------------------------------------------------- Çalışan ekle
select throws_ok(
  format($$select public.add_dealer_employee(%L, 'ABC')$$, (select id from public.dealers where name = 'Yeni Tarım')),
  'P0001', 'member_no_invalid', 'Üye numarası biçimi denetlenir');
select throws_ok(
  format($$select public.add_dealer_employee(%L, 'ST999999')$$, (select id from public.dealers where name = 'Yeni Tarım')),
  'P0001', 'member_not_found', 'Olmayan üye numarası');
select throws_ok(
  format($$select public.add_dealer_employee(%L, %L)$$, (select id from public.dealers where name = 'Yeni Tarım'),
    (select member_no from uye_no where id = 'c0000000-0000-0000-0000-000000000001')),
  'P0001', 'cannot_add_self', 'Sahip kendini çalışan yapamaz');
select throws_ok(
  format($$select public.add_dealer_employee(%L, %L)$$, (select id from public.dealers where name = 'Yeni Tarım'),
    (select member_no from uye_no where id = 'a0000000-0000-0000-0000-000000000002')),
  'P0001', 'member_of_other_dealer', 'Başka bayinin aktif çalışanı eklenemez');
select is(
  (public.add_dealer_employee((select id from public.dealers where name = 'Yeni Tarım'),
    ' ' || lower((select member_no from uye_no where id = 'c0000000-0000-0000-0000-000000000002')) || ' ')) ->> 'full_name',
  'Aday Çalışan', 'Sahip çalışanı üye numarasıyla ekler (boşluk/küçük harf olur)');
select throws_ok(
  format($$select public.add_dealer_employee(%L, %L)$$, (select id from public.dealers where name = 'Yeni Tarım'),
    (select member_no from uye_no where id = 'c0000000-0000-0000-0000-000000000002')),
  'P0001', 'already_employee', 'Aynı çalışan iki kez eklenmez');
reset role;

-- Yeni çalışan bayinin verisini görür ve yazar.
select tests.as_user('c0000000-0000-0000-0000-000000000002');
select is(tests.visible('farmers'), 1, 'Eklenen çalışan bayinin çiftçisini hemen görür');
select throws_ok(
  format($$select public.add_dealer_employee(%L, 'ST000001')$$, (select id from public.dealers where name = 'Yeni Tarım')),
  'P0001', 'not_owner', 'Çalışan başka çalışan ekleyemez');
select throws_ok(
  format($$select public.remove_dealer_employee(%L, 'c0000000-0000-0000-0000-000000000001')$$,
    (select id from public.dealers where name = 'Yeni Tarım')),
  'P0001', 'not_owner', 'Çalışan sahibi çıkaramaz');
select throws_ok($$select public.apply_for_dealer('Kaçak Tarım', '05551112233', 'Antalya', 'Kumluca')$$,
  'P0001', 'already_member', 'Çalışan ayrıca bayi başvurusu yapamaz');
reset role;

-- ---------------------------------------------------------------- Çıkar
select tests.as_user('c0000000-0000-0000-0000-000000000001');
select throws_ok(
  format($$select public.remove_dealer_employee(%L, 'c0000000-0000-0000-0000-000000000001')$$,
    (select id from public.dealers where name = 'Yeni Tarım')),
  'P0001', 'cannot_remove_owner', 'Sahip kendini çıkaramaz');
select throws_ok(
  format($$select public.remove_dealer_employee(%L, 'a0000000-0000-0000-0000-000000000002')$$,
    (select id from public.dealers where name = 'Yeni Tarım')),
  'P0001', 'employee_not_found', 'Başka bayinin çalışanı çıkarılamaz');
select throws_ok(
  $$select public.remove_dealer_employee('da000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000002')$$,
  'P0001', 'not_owner', 'Başka bayinin sahibi gibi işlem yapılamaz');
select lives_ok(
  format($$select public.remove_dealer_employee(%L, 'c0000000-0000-0000-0000-000000000002')$$,
    (select id from public.dealers where name = 'Yeni Tarım')),
  'Sahip çalışanı çıkarır');
select is(tests.visible('profiles', $$id = 'c0000000-0000-0000-0000-000000000002'$$), 1,
  'Çıkarılan çalışanın adı geçmiş kayıtlar için görünmeye devam eder');
reset role;

select tests.as_user('c0000000-0000-0000-0000-000000000002');
select is(tests.visible('farmers'), 0, 'Çıkarılan çalışan bayinin verisini artık göremez');
select is(tests.visible('dealers'), 0, 'Çıkarılan çalışan bayiyi göremez');
reset role;

-- Yeniden eklenebilir.
select tests.as_user('c0000000-0000-0000-0000-000000000001');
select lives_ok(
  format($$select public.add_dealer_employee(%L, %L)$$, (select id from public.dealers where name = 'Yeni Tarım'),
    (select member_no from uye_no where id = 'c0000000-0000-0000-0000-000000000002')),
  'Çıkarılan çalışan yeniden eklenebilir');
reset role;

-- ---------------------------------------------------------------- Ret ve askı
insert into auth.users (id, email, raw_user_meta_data) values
  ('c0000000-0000-0000-0000-000000000003', 'ret@test.local', '{"full_name":"Reddedilen"}');
select tests.as_user('c0000000-0000-0000-0000-000000000003');
select lives_ok($$select public.apply_for_dealer('Ret Tarım', '05551112233', '', '')$$, 'Başvuru');
reset role;
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is(public.review_dealer_application((select id from public.dealers where name = 'Ret Tarım'), false),
  'rejected', 'Yönetici başvuruyu reddeder');
reset role;
select tests.as_user('c0000000-0000-0000-0000-000000000003');
select lives_ok($$select public.apply_for_dealer('Ret Tarım 2', '05551112233', '', '')$$,
  'Reddedilen kişi yeniden başvurabilir');
reset role;

-- Askıya alınan bayi yazamaz, okur.
update public.dealers set status = 'suspended' where id = 'db000000-0000-0000-0000-00000000000b';
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is(tests.visible('farmers'), 1, 'Askıdaki bayi verisini okur');
select is(tests.affected($$update public.farmers set full_name = 'Değişti'$$), 0, 'Askıdaki bayi veri değiştiremez');
reset role;

-- Tek bayi kuralı veritabanında.
select throws_ok(
  $$insert into public.dealer_members (dealer_id, user_id, role) values ('db000000-0000-0000-0000-00000000000b', 'a0000000-0000-0000-0000-000000000002', 'employee')$$,
  '23505', null, 'Bir kişi aynı anda iki bayinin aktif üyesi olamaz');
select throws_ok(
  $$insert into public.dealer_members (dealer_id, user_id, role) values ('da000000-0000-0000-0000-00000000000a', 'f0000000-0000-0000-0000-000000000002', 'owner')$$,
  '23505', null, 'Bayide ikinci sahip olamaz');

select tests.as_anon();
select throws_ok($$select public.apply_for_dealer('Anon', '05551112233', '', '')$$, '42501', null,
  'Giriş yapmamış kullanıcı başvuru yapamaz');
reset role;

select * from finish();
rollback;
