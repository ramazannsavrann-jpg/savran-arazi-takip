-- Profil, üye numarası (ST000001) ve profil görünürlüğü.
begin;
\ir ../ortak.psql
select plan(15);

select is((select count(*)::int from public.profiles), 7, 'Her yeni kullanıcı için profil oluştu');
select ok(
  (select bool_and(member_no ~ '^ST[0-9]{6,}$') from public.profiles),
  'Üye numaraları ST000001 biçiminde'
);
select is(
  (select count(distinct member_no)::int from public.profiles), 7, 'Üye numaraları benzersiz'
);
select is(
  (select full_name from public.profiles where id = 'f0000000-0000-0000-0000-000000000001'),
  'İsmail Çiftçi', 'Kayıttaki ad profile yazıldı'
);
select ok(
  (select not seqcycle from pg_sequence where seqrelid = 'private.member_no_seq'::regclass),
  'Üye no sequence başa dönmez (numara tekrar kullanılmaz)'
);
select is(
  private.next_member_no() < private.next_member_no(), true, 'Üye no sıralı artar'
);
select throws_ok(
  $$update public.profiles set member_no = 'ST999999' where id = 'f0000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'Üye numarası veritabanı yöneticisi tarafından bile değiştirilemez'
);

-- Kullanıcı yalnızca kendi adını/telefonunu değiştirir; üye no sütununa yazma izni yok.
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(
  tests.affected($$update public.profiles set full_name = 'İsmail Ç.' where id = 'f0000000-0000-0000-0000-000000000001'$$),
  1, 'Kullanıcı kendi adını değiştirebilir'
);
select throws_ok(
  $$update public.profiles set member_no = 'ST123456'$$, '42501', null,
  'İstemci üye numarasını değiştiremez'
);
select is(tests.visible('profiles'), 1, 'Çiftçi yalnızca kendi profilini görür');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.visible('profiles'), 3, 'Bayi A çalışanı A bayisi kişilerini görür (sahip, çalışanlar)');
select is(
  tests.visible('profiles', $$id = 'b0000000-0000-0000-0000-000000000001'$$), 0,
  'Bayi A çalışanı B bayisinin sahibini göremez'
);
reset role;

select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is(tests.visible('profiles'), 7, 'Yönetici üye no araması için tüm profilleri görür');
reset role;

select ok(not has_function_privilege('authenticated', 'private.next_member_no()', 'EXECUTE'),
  'İstemci üye numarası üretemez (numara harcayamaz)');

select tests.as_anon();
select throws_ok($$select count(*) from public.profiles$$, '42501', null, 'Giriş yapmamış kullanıcı profilleri okuyamaz');
reset role;

select * from finish();
rollback;
