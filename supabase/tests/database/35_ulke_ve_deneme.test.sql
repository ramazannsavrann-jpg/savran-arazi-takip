-- KARARLAR 101: ülke ve herkese 1 hafta deneme.
begin;
\ir ../ortak.psql
select * from no_plan();

\set a '''da000000-0000-0000-0000-00000000000a'''
\set b '''db000000-0000-0000-0000-00000000000b'''

select is((select country from public.dealers where id = :a), 'TR', 'Mevcut bayi Türkiye sayılır');
select is(private.dealer_subscription_ok(:a), true, 'Açılış günü yokken Türkiye ücretsiz');

-- Türkiye, mevcut bayi: açılış gününden itibaren 7 gün
update public.dealers set created_at = now() - interval '60 days', reviewed_at = null where id = :a;
update public.app_settings set subscriptions_enforced_from = public.istanbul_today() + 1;
select results_eq($$select enforced, trial_ends_on from private.dealer_subscription_rule('da000000-0000-0000-0000-00000000000a')$$,
  $$values (false, public.istanbul_today() + 7)$$, 'Açılıştan önce kontrol kapalı');
update public.app_settings set subscriptions_enforced_from = public.istanbul_today() - 6;
select is(private.dealer_subscription_ok(:a), true, 'Açılışın 7. günü hâlâ ücretsiz');
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select results_eq(
  $$select (s ->> 'enforced')::boolean, (s ->> 'trial')::boolean, (s ->> 'active')::boolean, s ->> 'kind', (s ->> 'ends_on')::date
    from public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a') s$$,
  $$values (true, true, true, 'free'::text, public.istanbul_today())$$, 'Denemede durum: ücretsiz, bugün bitiyor');
select lives_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Deneme Çiftçi', '05551112233')$$,
  'Denemede yazabilir');
reset role;
update public.app_settings set subscriptions_enforced_from = public.istanbul_today() - 7;
select is(private.dealer_subscription_ok(:a), false, 'Açılışın 8. günü abonelik gerekir');
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select results_eq(
  $$select (s ->> 'enforced')::boolean, (s ->> 'trial')::boolean, (s ->> 'active')::boolean, (s ->> 'trial_ends_on')::date
    from public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a') s$$,
  $$values (true, false, false, public.istanbul_today() - 1)$$, 'Deneme bitince durum: abonelik yok');
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Geç Çiftçi', '05551112234')$$,
  '42501', null, 'Deneme bitince yazamaz');
select ok(tests.visible('farmers') > 0, 'Deneme bitince kayıtlarını görür');
reset role;

-- Türkiye, açılıştan sonra kaydolan: kayıt gününden itibaren 7 gün
update public.dealers set created_at = now() - interval '6 days', reviewed_at = null where id = :b;
select is(private.dealer_subscription_ok(:b), true, 'Yeni kayıt: 7. gün ücretsiz');
update public.dealers set created_at = now() - interval '7 days' where id = :b;
select is(private.dealer_subscription_ok(:b), false, 'Yeni kayıt: 8. gün abonelik gerekir');
insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on)
values (:b, 'monthly', public.istanbul_today(), public.istanbul_today() + 30);
select is(private.dealer_subscription_ok(:b), true, 'Abone olunca yazma açılır');
select is(private.dealer_subscription_ok(:a), false, 'Başkasının aboneliği etkilemez');
delete from public.dealer_subscriptions;

-- Yurt dışı: açılış günü beklenmez, deneme kayıtla başlar
update public.app_settings set subscriptions_enforced_from = public.istanbul_today() + 40;
update public.dealers set country = 'ES', created_at = now(), reviewed_at = null where id = :b;
select results_eq($$select enforced, trial_ends_on from private.dealer_subscription_rule('db000000-0000-0000-0000-00000000000b')$$,
  $$values (true, public.istanbul_today() + 6)$$, 'Yurt dışı: deneme bugün başlar, 7 gün');
select is(private.dealer_subscription_ok(:b), true, 'Yurt dışı: denemede yazabilir');
update public.dealers set created_at = now() - interval '7 days' where id = :b;
select is(private.dealer_subscription_ok(:b), false, 'Yurt dışı: 8. gün abonelik gerekir');
update public.dealers set reviewed_at = now() where id = :b;
select is(private.dealer_subscription_ok(:b), true, 'Deneme onay gününden sayılır');
select is(private.dealer_subscription_ok(:a), true, 'Aynı gün Türkiye hâlâ ücretsiz');

-- Elle açılan anahtar denemesizdir
update public.app_settings set subscriptions_enforced = true;
select is(private.dealer_subscription_ok(:a), false, 'Elle açılınca deneme uygulanmaz');
update public.app_settings set subscriptions_enforced = false;

-- Yetkiler: kimse ülkeyi değiştirip kuralı atlatamaz
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select throws_ok($$update public.dealers set country = 'TR' where id = 'db000000-0000-0000-0000-00000000000b'$$,
  '42501', null, 'Sahip ülkeyi sonradan değiştiremez');
select throws_ok($$update public.app_settings set trial_days = 60$$, '42501', null, 'Bayi deneme süresini değiştiremez');
reset role;

-- Başvuru
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select throws_ok($$select public.apply_for_dealer_country('Agro Test', '91234567', 'Almería', '', 'dealer', '')$$,
  'P0001', null, 'Ülkesiz başvuru olmaz');
select throws_ok($$select public.apply_for_dealer_country('Agro Test', '555 12', 'Antalya', '', 'dealer', 'TR')$$,
  'P0001', 'phone_required', 'Türkiye telefon kuralı değişmedi');
select lives_ok($$select public.apply_for_dealer_country('Agro Test', '91234567', 'Almería', '', 'dealer', 'es')$$,
  'Yurt dışından başvuru');
reset role;
select is((select country from public.dealers where name = 'Agro Test'), 'ES', 'Ülke büyük harfle kaydedilir');

select * from finish();
rollback;
