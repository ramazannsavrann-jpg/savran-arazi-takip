-- Faz 13: bayinin özel push mesajı.
begin;
\ir ../ortak.psql
select * from no_plan();

delete from public.notifications;

-- A çalışanı, bağlı çiftçiye (fa..0a → f..01) mesaj gönderir
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', '  Yarın   sabah   uğrayacağım.  '), 1,
  'Mesaj bağlı çiftçi hesabına gider (1 alıcı)');
reset role;
select results_eq(
  $$select user_id, kind, title, body, plan_id from public.notifications$$,
  $$values ('f0000000-0000-0000-0000-000000000001'::uuid, 'dealer_message', 'A Tarım', 'Yarın sabah uğrayacağım.', null::uuid)$$,
  'Başlıkta bayi adı, metin sadeleşmiş; plana bağlı değil');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select throws_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', '   ')$$, 'P0001', 'empty', 'Boş mesaj gönderilmez');
select throws_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', repeat('a', 301))$$, 'P0001', 'too_long', '300 karakterden uzun mesaj gönderilmez');
select lives_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', repeat('a', 300))$$, '300 karakter olur');
reset role;

-- Bağlı olmayan çiftçi
insert into public.farmers (id, dealer_id, full_name, phone) values
  ('fa000000-0000-0000-0000-0000000000b1', 'da000000-0000-0000-0000-00000000000a', 'Hesapsız', '05550000011');
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select throws_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-0000000000b1', 'Merhaba')$$, 'P0001', 'not_linked',
  'Uygulamaya bağlı olmayan çiftçiye gönderilmez');

-- Günde en fazla 5
select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', 'üç');
select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', 'dört');
select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', 'beş');
select throws_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', 'altı')$$, 'P0001', 'too_many',
  'Aynı çiftçiye 24 saatte 5''ten fazla mesaj gönderilmez');
reset role;
update public.notifications set created_at = now() - interval '25 hours';
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select lives_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', 'ertesi gün')$$, '24 saat sonra yine gönderilebilir');
reset role;

-- Yetki
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select throws_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', 'x')$$, 'P0001', 'not_allowed', 'B bayisi A''nın çiftçisine yazamaz');
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select throws_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', 'x')$$, 'P0001', 'not_allowed', 'Çıkarılmış çalışan yazamaz');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select throws_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', 'x')$$, 'P0001', 'not_allowed', 'Çiftçi mesaj gönderemez');
select is((select count(*)::int from public.notifications where kind = 'dealer_message'), 6, 'Çiftçi kendi mesajlarını görür');
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.notifications), 0, 'Bayi, çiftçinin bildirim kutusunu göremez');
reset role;
set local role anon;
select throws_ok($$select public.send_dealer_message('fa000000-0000-0000-0000-00000000000a', 'x')$$, '42501', null, 'Giriş yapmamış kullanıcı gönderemez');
reset role;

select * from finish();
rollback;
