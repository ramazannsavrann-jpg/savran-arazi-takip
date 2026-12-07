-- Faz 4: çiftçi kaydı — telefon anahtarı, arama, izolasyon, düzenleme.
begin;
\ir ../ortak.psql
select * from no_plan();

select is(private.phone_key('0555 111 22 33'), '5551112233', 'Başında 0 olan telefon');
select is(private.phone_key('+90 (555) 111-2233'), '5551112233', '+90 ve işaretler atılır');
select is(private.phone_key('5551112233'), '5551112233', 'Yalın 10 hane');
select is(private.phone_key(''), null, 'Boş telefon → null');
select is((select phone_key from public.farmers where id = 'fa000000-0000-0000-0000-00000000000a'), '5550000001',
  'Var olan kayıtların telefon anahtarı dolduruldu');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select lives_ok(
  $$insert into public.farmers (id, dealer_id, full_name, phone, village, district) values ('fa000000-0000-0000-0000-0000000000a2', 'da000000-0000-0000-0000-00000000000a', 'Şükrü Çelik', '+90 532 000 11 22', 'Beykonak', 'Kumluca')$$,
  'Çalışan çiftçi ekler');
select is((select phone_key from public.farmers where id = 'fa000000-0000-0000-0000-0000000000a2'), '5320001122',
  'Telefon anahtarı sunucuda dolar');
select is((select created_by from public.farmers where id = 'fa000000-0000-0000-0000-0000000000a2'),
  'a0000000-0000-0000-0000-000000000002'::uuid, 'Ekleyen kişi sunucuda yazılır');
select throws_ok(
  $$update public.farmers set phone_key = '0000000000' where id = 'fa000000-0000-0000-0000-0000000000a2'$$,
  '42501', null, 'Telefon anahtarı istemciden yazılamaz');
select is(tests.visible('farmers', $$phone_key = '5550000001'$$), 1, 'Aynı telefon bayide aranabilir (mükerrer uyarısı)');
select is(tests.visible('farmers', $$search_name like '%' || public.tr_fold('sukru') || '%'$$), 2,
  'Türkçe karaktersiz ad araması ("sukru" → Şükrü Çelik ve İSMAİL Şükrü Öztürk)');
select is(tests.affected($$update public.farmers set phone = '0533 999 88 77', village = 'Mavikent' where id = 'fa000000-0000-0000-0000-0000000000a2'$$),
  1, 'Çalışan çiftçiyi düzenler');
select is((select phone_key from public.farmers where id = 'fa000000-0000-0000-0000-0000000000a2'), '5339998877',
  'Telefon değişince anahtar güncellenir');
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'A', '05551112233')$$,
  '23514', null, 'Ad en az 2 harf');
reset role;

-- Başka bayi aynı telefonu görmez (mükerrer kontrolü bayi içinde).
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is(tests.visible('farmers', $$phone_key = '5550000001'$$), 1,
  'B yalnız kendi aynı telefonlu kaydını görür (A''nınkini değil)');
select is(tests.visible('farmers', $$search_name like '%sukru%'$$), 0, 'B, A''nın çiftçisini aramada bulamaz');
reset role;

select * from finish();
rollback;
