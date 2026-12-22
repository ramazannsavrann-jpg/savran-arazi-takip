-- Faz 11: push bildirim kuralı (KARARLAR 34) ve cihaz kaydı.
begin;
\ir ../ortak.psql
select * from no_plan();

-- Ortak verideki örnek paylaşımların bildirimleri bu dosyada ölçümü bozmasın.
delete from public.notifications;

create temp table p on commit drop as select null::jsonb as j;
grant select, update on p to authenticated;

-- Yardımcı: planın son sürümünü düzenleyip (yeni sürüm) çiftçiye gönder.
create function pg_temp.edit_and_send(p_channel text) returns void language plpgsql as $$
declare v_no int;
begin
  select max(version_no) into v_no from public.plan_versions where plan_id = (select (j ->> 'plan_id')::uuid from p);
  update p set j = public.save_plan_draft('da000000-0000-0000-0000-00000000000a', null, (j ->> 'plan_id')::uuid, v_no, null,
    jsonb_build_array(jsonb_build_object('items', jsonb_build_array(jsonb_build_object(
      'product_id', '9c000000-0000-0000-0000-000000000001', 'dose', v_no + 1, 'unit', 'kg')))));
  insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
  select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, p_channel from p;
end $$;
grant execute on function pg_temp.edit_and_send(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Taslak ve WhatsApp bildirim üretmez; ilk uygulama gönderimi üretir
-- ---------------------------------------------------------------------------
select tests.as_user('a0000000-0000-0000-0000-000000000002');
update p set j = public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]');
reset role;
select is((select count(*)::int from public.notifications), 0, 'Taslak kaydetmek bildirim üretmez');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, 'whatsapp' from p;
reset role;
select is((select count(*)::int from public.notifications), 0, 'WhatsApp paylaşımı bildirim üretmez');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select pg_temp.edit_and_send('app');
reset role;
select results_eq(
  $$select user_id, kind, title, body, sent_at is null, dealer_id from public.notifications$$,
  $$values ('f0000000-0000-0000-0000-000000000001'::uuid, 'plan_sent', 'A Tarım',
            'Yeni gübreleme planlamanız hazır. Domates Serası', true, 'da000000-0000-0000-0000-00000000000a'::uuid)$$,
  'İlk uygulama gönderimi: bağlı çiftçi hesabına, başlıkta bayi adıyla, anında bildirim');
select is((select plan_id from public.notifications), (select (j ->> 'plan_id')::uuid from p),
  'Bildirim plana bağlı (dokununca plan açılır)');

-- ---------------------------------------------------------------------------
-- 24 saat içinde düzeltme: bildirim yok; 24 saat sonra: "güncellendi"
-- ---------------------------------------------------------------------------
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select pg_temp.edit_and_send('app');
select pg_temp.edit_and_send('app');
reset role;
select is((select count(*)::int from public.notifications), 1, 'İlk gönderimden sonraki 24 saat içindeki düzeltmeler bildirim üretmez');

update public.notifications set created_at = now() - interval '25 hours';
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select pg_temp.edit_and_send('app');
reset role;
select results_eq(
  $$select body from public.notifications order by created_at desc limit 1$$,
  $$values ('Gübreleme planlamanız güncellendi. Domates Serası')$$,
  '24 saat geçtikten sonra gönderilen düzeltme yeni bildirim üretir ("güncellendi")');
select is((select count(*)::int from public.notifications), 2, 'Toplam iki bildirim');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select pg_temp.edit_and_send('app');
reset role;
select is((select count(*)::int from public.notifications), 2, 'Son bildirimden sonraki 24 saat yine sessiz');

-- ---------------------------------------------------------------------------
-- İptal bildirim üretmez; çiftçi başkasının bildirimini göremez, yazamaz
-- ---------------------------------------------------------------------------
select tests.as_user('a0000000-0000-0000-0000-000000000001');
update public.fertilization_plans set status = 'cancelled' where id = (select (j ->> 'plan_id')::uuid from p);
reset role;
select is((select count(*)::int from public.notifications), 2, 'İptal bildirim üretmez');

select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.notifications), 2, 'Çiftçi kendi bildirimlerini görür');
select throws_ok($$insert into public.notifications (user_id, kind, title, body, idempotency_key)
  values ('f0000000-0000-0000-0000-000000000001', 'plan_sent', 'x', 'y', 'z')$$, '42501', null, 'İstemci bildirim yazamaz');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.notifications), 0, 'Başka kullanıcı bildirimleri göremez');
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.notifications), 0, 'Bayi çalışanı çiftçinin bildirimlerini göremez');
reset role;

-- Bağlı hesabı olmayan çiftçiye gönderim: bildirim yok, hata yok
insert into public.farmers (id, dealer_id, full_name, phone) values
  ('fa000000-0000-0000-0000-0000000000a9', 'da000000-0000-0000-0000-00000000000a', 'Hesapsız Çiftçi', '05550000009');
insert into public.fields (id, dealer_id, farmer_id, name) values
  ('1a000000-0000-0000-0000-0000000000a9', 'da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-0000000000a9', 'Tarla');
select tests.as_user('a0000000-0000-0000-0000-000000000002');
update p set j = public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-0000000000a9', null, null, null,
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]');
select lives_ok($$insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
  select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, 'app' from p$$,
  'Hesabı bağlı olmayan çiftçiye gönderim sorunsuz');
reset role;
select is((select count(*)::int from public.notifications), 2, '... ve bildirim üretmez');

-- ---------------------------------------------------------------------------
-- Cihaz kaydı
-- ---------------------------------------------------------------------------
delete from public.push_tokens;
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select lives_ok($$select public.register_push_token('ExponentPushToken[aaaaaaaaaaaa]', 'android')$$, 'Çiftçi cihazını kaydeder');
select lives_ok($$select public.register_push_token('ExponentPushToken[aaaaaaaaaaaa]', 'android')$$, 'Aynı cihaz tekrar kaydı sorun değil');
select is((select count(*)::int from public.push_tokens), 1, 'Tek kayıt');
select throws_ok($$select public.register_push_token('kısa', 'android')$$, 'P0001', 'invalid', 'Geçersiz token reddedilir');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000002');
select public.register_push_token('ExponentPushToken[aaaaaaaaaaaa]', 'ios');
select is((select count(*)::int from public.push_tokens), 1, 'Telefonda hesap değişince cihaz yeni hesaba geçer');
select public.unregister_push_token('ExponentPushToken[aaaaaaaaaaaa]');
select ok((select disabled_at is not null from public.push_tokens), 'Çıkışta cihaz kapatılır');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.push_tokens), 0, 'Eski hesap artık o cihazı görmez');
reset role;

set local role anon;
select throws_ok($$select public.register_push_token('ExponentPushToken[bbbbbbbbbbbb]', 'android')$$, '42501', null,
  'Giriş yapmamış kullanıcı cihaz kaydedemez');

-- Gönderim sırrı denetimi: yalnız service_role
select throws_ok($$select public.check_push_dispatch_secret('x')$$, '42501', null, 'Anon sır denetimini çağıramaz');
reset role;
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select throws_ok($$select public.check_push_dispatch_secret('x')$$, '42501', null, 'Kullanıcı sır denetimini çağıramaz');
reset role;
select vault.create_secret('dogru-sir-123', 'push_dispatch_secret');
set local role service_role;
select is(public.check_push_dispatch_secret('dogru-sir-123'), true, 'Doğru sır kabul edilir');
select is(public.check_push_dispatch_secret('yanlis'), false, 'Yanlış sır reddedilir');
select is(public.check_push_dispatch_secret(''), false, 'Boş sır reddedilir');
reset role;

-- ---------------------------------------------------------------------------
-- Bildirim dili: hesabın dili; bilinmeyen dilde Türkçe (KARARLAR 105)
-- ---------------------------------------------------------------------------
delete from public.notifications;
update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}') || '{"lang":"de"}'
where id = 'f0000000-0000-0000-0000-000000000001';
select tests.as_user('a0000000-0000-0000-0000-000000000002');
update p set j = public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]');
insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, 'app' from p;
reset role;
select is((select body from public.notifications where user_id = 'f0000000-0000-0000-0000-000000000001'),
  'Ihr neuer Düngeplan ist fertig. Domates Serası', 'Almanca kullanan çiftçiye bildirim Almanca');
update auth.users set raw_user_meta_data = raw_user_meta_data || '{"lang":"xx"}'
where id = 'f0000000-0000-0000-0000-000000000001';
select is(private.user_lang('f0000000-0000-0000-0000-000000000001'), 'tr', 'Tanınmayan dil: Türkçe');
select is((select count(*)::int from unnest(array['plan_new', 'plan_updated', 'dealer_invite']) k,
    unnest(array['tr', 'en', 'es', 'de', 'fr', 'pt', 'it']) l where private.push_text(k, l) is null), 0,
  'Her bildirim yazısı 7 dilde var');

select * from finish();
rollback;
