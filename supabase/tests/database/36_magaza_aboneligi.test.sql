-- KARARLAR 90: mağaza aboneliği yalnız sunucudan işlenir, tek bayiye bağlanır.
begin;
\ir ../ortak.psql
select * from no_plan();

\set a '''da000000-0000-0000-0000-00000000000a'''
\set b '''db000000-0000-0000-0000-00000000000b'''
\set a_owner '''a0000000-0000-0000-0000-000000000001'''
\set a_emp '''a0000000-0000-0000-0000-000000000002'''
\set b_owner '''b0000000-0000-0000-0000-000000000001'''

-- Kısa çağrı: p_tx dönemi, p_days gün sonra biter.
create function tests.buy(p_original text, p_tx text, p_days integer, p_hint uuid, p_user uuid, p_dealer uuid, p_revoked boolean default false)
returns jsonb language sql as $$
  select public.apply_store_subscription('apple', p_original, p_tx, 'com.aisaasavran.arazitakip.aylik', 'monthly',
    now(), now() + make_interval(days => p_days), true, p_revoked, false, p_hint, p_user, p_dealer);
$$;

-- Abonelik zorunlu, deneme bitmiş
update public.dealers set reviewed_at = now() - interval '60 days' where id in (:a, :b);
update public.app_settings set subscriptions_enforced_from = public.istanbul_today() - 30;
select is(private.dealer_subscription_ok(:a), false, 'Başta abonelik yok');

-- İstemci doğrudan yazamaz / okuyamaz
select tests.as_user(:a_owner);
select throws_ok($$select public.apply_store_subscription('apple','1','1','x','monthly',now(),now(),true,false,false,null,null,null)$$,
  '42501', null, 'İstemci mağaza işlevini çağıramaz');
select throws_ok($$select * from public.claim_store_refresh('a0000000-0000-0000-0000-000000000001','da000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'İstemci yenileme işlevini çağıramaz');
select throws_ok($$select * from public.store_subscriptions$$, '42501', null, 'İstemci mağaza tablosunu okuyamaz');
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select throws_ok(
  $$insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on, store, store_transaction_id)
    values ('da000000-0000-0000-0000-00000000000a', 'monthly', '2027-01-01', '2027-02-01', 'apple', '9')$$,
  '42501', null, 'Yönetici de elle mağaza dönemi yazamaz');
reset role;

-- Yetki
select is(tests.buy('o1', 't1', 30, :a, :a_emp, :a) ->> 'error', 'not_allowed', 'Çalışan satın alamaz');
select is(tests.buy('o1', 't1', 30, :a, :b_owner, :a) ->> 'error', 'not_allowed', 'Başka bayinin sahibi satın alamaz');
select is(tests.buy('o1', 't1', 30, :a, :b_owner, :b) ->> 'error', 'other_dealer', 'A için alınan abonelik B''ye yazılamaz');
select is((select count(*)::int from public.dealer_subscriptions), 0, 'Reddedilen istek dönem açmaz');

-- Satın alma
select is(tests.buy('o1', 't1', 30, :a, :a_owner, :a) ->> 'ok', 'true', 'Sahip satın alır');
select is(private.dealer_subscription_ok(:a), true, 'Abone olunca yazma açılır');
select is(private.dealer_subscription_ok(:b), false, 'Diğer bayi etkilenmez');
select is((tests.buy('o1', 't1', 30, :a, :a_owner, :a) ->> 'ok')::boolean and (select count(*) = 1 from public.dealer_subscriptions), true,
  'Aynı satın alma iki kez gelirse tek dönem');
select is(tests.buy('o1', 't1', 30, null, :b_owner, :b) ->> 'error', 'other_dealer', 'Kayıtlı abonelik başka bayiye taşınamaz');

-- Durum: çalışan görür, B göremez
select tests.as_user(:a_emp);
select results_eq(
  $$select s ->> 'kind', s -> 'store' ->> 'store', (s -> 'store' ->> 'auto_renew')::boolean
    from public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a') s$$,
  $$values ('monthly'::text, 'apple'::text, true)$$, 'Durumda mağaza bilgisi var');
select tests.as_user(:b_owner);
select throws_ok($$select public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a')$$, null, null, 'B, A''nın durumunu göremez');
reset role;

-- Bildirimler
select is(tests.buy('o1', 't2', 60, null, null, null) ->> 'ok', 'true', 'Yenileme bildirimi kayıtlı bayiye işlenir');
select is((select count(*)::int from public.dealer_subscriptions where dealer_id = :a), 2, 'Yenileme yeni dönem açar');
select is(tests.buy('o2', 't9', 30, :b, null, null) ->> 'dealer_id', 'db000000-0000-0000-0000-00000000000b',
  'Uygulama kapanmışsa bildirim, satın alırken yazılan bayiyi bulur');
select is(tests.buy('o3', 't8', 30, null, null, null) ->> 'error', 'unmatched', 'Sahibi bilinmeyen bildirim işlenmez');
select is(tests.buy('o3', 't8', 30, 'dc000000-0000-0000-0000-0000000000ff', null, null) ->> 'error', 'unmatched', 'Olmayan bayi');

-- İptal: yenileme kapanır, ödenen süre sonuna kadar yazma açık kalır
select is(public.apply_store_subscription('apple', 'o1', 't2', 'com.aisaasavran.arazitakip.aylik', 'monthly',
  now(), now() + interval '60 days', false, false, false, null, null, null) ->> 'ok', 'true', 'İptal bildirimi işlenir');
select is((select auto_renew from public.store_subscriptions where original_id = 'o1'), false, 'İptalden sonra yenileme kapalı');
select is((select count(*)::int from public.dealer_subscriptions where dealer_id = :a), 2, 'İptal dönem eklemez, silmez');
select is(private.dealer_subscription_ok(:a), true, 'İptalden sonra süre bitene kadar yazma açık');

-- Para iadesi
select is(tests.buy('o1', 't2', 60, null, null, null, true) ->> 'active', 'false', 'İade işlenir');
select is((select count(*)::int from public.dealer_subscriptions where store_transaction_id = 't2'), 0, 'İade edilen dönem silinir');

-- Yenileme isteği: yalnız üye, dakikada bir
update public.store_subscriptions set checked_at = now() - interval '5 minutes', revoked = false;
select is((select count(*)::int from public.claim_store_refresh(:b_owner, :a)), 0, 'Üye olmayan sorgulatamaz');
select is((select count(*)::int from public.claim_store_refresh(:a_emp, :a)), 1, 'Çalışan da sorgulatabilir');
select is((select count(*)::int from public.claim_store_refresh(:a_emp, :a)), 0, 'Hemen ardından yeniden sorgulanmaz');

-- 6 aylık dönem yönetici panelinden de girilebilir
select lives_ok($$insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on)
  values ('db000000-0000-0000-0000-00000000000b', 'halfyear', '2028-01-01', '2028-06-30')$$, '6 aylık dönem');

select * from finish();
rollback;
