-- Faz 10: bağlantı kodu üretme / kullanma.
begin;
\ir ../ortak.psql
select * from no_plan();

-- A bayisinde bağlı olmayan yeni bir çiftçi kaydı; bağlanacak yeni çiftçi hesabı f2 (Bağsız Çiftçi).
insert into public.farmers (id, dealer_id, full_name, phone) values
  ('fa000000-0000-0000-0000-0000000000a2', 'da000000-0000-0000-0000-00000000000a', 'Hasan Yeni', '05550000002'),
  ('fa000000-0000-0000-0000-0000000000a3', 'da000000-0000-0000-0000-00000000000a', 'Hüseyin Yeni', '05550000003');

create temp table k (code text, farmer uuid) on commit drop;
grant select, insert, update on k to authenticated;

-- ---------------------------------------------------------------------------
-- Kod üretme
-- ---------------------------------------------------------------------------
select tests.as_user('a0000000-0000-0000-0000-000000000002');
insert into k select public.create_link_code('fa000000-0000-0000-0000-0000000000a2') ->> 'code', 'fa000000-0000-0000-0000-0000000000a2';
select matches((select code from k limit 1), '^[0-9]{4}$', 'Çalışan 4 haneli kod üretir');
select is((select count(*)::int from public.link_codes where farmer_id = 'fa000000-0000-0000-0000-0000000000a2'), 1,
  'Kod kaydı oluştu');
select ok((select expires_at between now() + interval '29 minutes' and now() + interval '31 minutes'
  from public.link_codes where farmer_id = 'fa000000-0000-0000-0000-0000000000a2'), 'Kod 30 dakika geçerli');
select throws_ok($$select code_hash from public.link_codes$$, '42501', null, 'Kodun özeti bile istemciye kapalı');
-- Yeni kod eskisini geçersiz kılar
update k set code = public.create_link_code('fa000000-0000-0000-0000-0000000000a2') ->> 'code';
select is((select count(*)::int from public.link_codes where farmer_id = 'fa000000-0000-0000-0000-0000000000a2'), 1,
  'Yeni kod üretilince eski kullanılmamış kod silinir (tek geçerli kod)');
reset role;
select is((select code_hash from public.link_codes where farmer_id = 'fa000000-0000-0000-0000-0000000000a2'),
  encode(sha256(convert_to((select code from k), 'UTF8')), 'hex'), 'Veritabanında yalnız SHA-256 özeti saklanır');

select tests.as_user('b0000000-0000-0000-0000-000000000001');
select throws_ok($$select public.create_link_code('fa000000-0000-0000-0000-0000000000a2')$$, 'P0001', 'not_allowed',
  'B bayisi A''nın çiftçisine kod üretemez');
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select throws_ok($$select public.create_link_code('fa000000-0000-0000-0000-0000000000a2')$$, 'P0001', 'not_allowed',
  'Çıkarılmış çalışan kod üretemez');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000002');
select throws_ok($$select public.create_link_code('fa000000-0000-0000-0000-0000000000a2')$$, 'P0001', 'not_allowed',
  'Çiftçi kod üretemez');

-- ---------------------------------------------------------------------------
-- Kod kullanma (f2 = bağlı olmayan çiftçi hesabı)
-- ---------------------------------------------------------------------------
select is(public.redeem_link_code(case when (select code from k) = '0000' then '0001' else '0000' end) ->> 'error', 'invalid_code',
  'Yanlış kod reddedilir');
select is(public.redeem_link_code('12') ->> 'error', 'invalid_code', 'Eksik haneli kod reddedilir');
select is((select count(*)::int from public.farmer_links where user_id = 'f0000000-0000-0000-0000-000000000002'), 0,
  'Yanlış kodla bağlantı olmaz');
select results_eq(
  $$select (j ->> 'ok')::boolean, j ->> 'dealer_name', (j ->> 'already')::boolean
    from (select public.redeem_link_code(' ' || substr((select code from k), 1, 2) || ' ' || substr((select code from k), 3) || ' ') as j) x$$,
  $$values (true, 'A Tarım', false)$$,
  'Doğru kod (boşluklu yazılsa da) hesabı bayiye bağlar');
select is((select farmer_id from public.farmer_links where user_id = 'f0000000-0000-0000-0000-000000000002'),
  'fa000000-0000-0000-0000-0000000000a2'::uuid, 'Hesap doğru çiftçi kaydına bağlandı');
select is((select count(*)::int from public.farmers), 1, 'Bağlanan çiftçi artık bayideki kaydını görür');
select is(public.redeem_link_code((select code from k)) ->> 'error', 'invalid_code', 'Kod tek kullanımlık');
reset role;
select ok((select used_at is not null and used_by = 'f0000000-0000-0000-0000-000000000002' and code_hash like 'used:%'
  from public.link_codes where farmer_id = 'fa000000-0000-0000-0000-0000000000a2'),
  'Kullanılan kod işaretlendi, özeti serbest bırakıldı');

-- Aynı bayide ikinci kayda bağlanamaz; başka hesap dolu kayda bağlanamaz
select tests.as_user('a0000000-0000-0000-0000-000000000001');
insert into k select public.create_link_code('fa000000-0000-0000-0000-0000000000a3') ->> 'code', 'fa000000-0000-0000-0000-0000000000a3';
insert into k select public.create_link_code('fa000000-0000-0000-0000-00000000000a') ->> 'code', 'fa000000-0000-0000-0000-00000000000a';
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000002');
select is(public.redeem_link_code((select code from k where farmer = 'fa000000-0000-0000-0000-0000000000a3')) ->> 'error',
  'dealer_linked', 'Aynı bayide ikinci çiftçi kaydına bağlanamaz');
select is(public.redeem_link_code((select code from k where farmer = 'fa000000-0000-0000-0000-00000000000a')) ->> 'error',
  'farmer_taken', 'Başka hesaba bağlı kayda bağlanamaz');
reset role;

-- Süresi dolmuş kod
select tests.as_user('a0000000-0000-0000-0000-000000000001');
update k set code = public.create_link_code('fa000000-0000-0000-0000-0000000000a3') ->> 'code'
where farmer = 'fa000000-0000-0000-0000-0000000000a3';
reset role;
update public.link_codes set created_at = now() - interval '3 days', expires_at = now() - interval '1 hour'
where farmer_id = 'fa000000-0000-0000-0000-0000000000a3';
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is(public.redeem_link_code((select code from k where farmer = 'fa000000-0000-0000-0000-0000000000a3')) ->> 'error',
  'code_expired', 'Süresi dolmuş kod reddedilir');

-- Deneme sınırı: 15 dakikada 5 yanlış
select public.redeem_link_code('12'), public.redeem_link_code('123'), public.redeem_link_code('12345'),
  public.redeem_link_code('1');
select is(public.redeem_link_code('99') ->> 'error', 'too_many_attempts',
  '5 yanlış denemeden sonra (süresi dolmuş dahil) kilitlenir');
reset role;
update public.link_codes set expires_at = now() + interval '1 hour', created_at = now()
where farmer_id = 'fa000000-0000-0000-0000-0000000000a3';
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is(public.redeem_link_code((select code from k where farmer = 'fa000000-0000-0000-0000-0000000000a3')) ->> 'error',
  'too_many_attempts', 'Kilitliyken doğru kod da kabul edilmez');
select throws_ok($$select * from public.link_code_attempts$$, '42501', null, 'Deneme kayıtları istemciye kapalı');
reset role;

set local role anon;
select throws_ok($$select public.redeem_link_code('1234')$$, '42501', null, 'Giriş yapmamış kullanıcı kod kullanamaz');
reset role;

select * from finish();
rollback;
