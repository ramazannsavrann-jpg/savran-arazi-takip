-- Faz 15: abonelik (KARARLAR 47) + push tekrar gönderim engeli.
begin;
\ir ../ortak.psql
select * from no_plan();

-- ---------------------------------------------------------------------------
-- Varsayılan: kontrol kapalı → hiçbir bayi etkilenmez
-- ---------------------------------------------------------------------------
-- KARARLAR 83: tarih gelince kontrol kendiliğinden açılır
update public.app_settings set subscriptions_enforced_from = public.istanbul_today() + 1;
select is(private.subscriptions_enforced_now(), false, 'Açılış günü yarınsa kontrol henüz kapalı');
update public.app_settings set subscriptions_enforced_from = public.istanbul_today();
select is(private.subscriptions_enforced_now(), true, 'Açılış günü bugünse kontrol açık');
select is(private.dealer_subscription_ok('da000000-0000-0000-0000-00000000000a'), true,
  'Açılış gününde 1 haftalık deneme başlar (KARARLAR 101; ayrıntı 35_ulke_ve_deneme)');
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is((public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a') ->> 'enforced')::boolean, true,
  'Bayi etkin durumu açık görür');
select is(tests.affected('update public.app_settings set subscriptions_enforced_from = null'), 0,
  'Bayi otomatik açılış gününü değiştiremez');
reset role;
update public.app_settings set subscriptions_enforced_from = null;
select is((select subscriptions_enforced from public.app_settings), false, 'Abonelik kontrolü varsayılan kapalı (pilot)');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select lives_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Kapalıyken Çiftçi', '05551112233')$$,
  'Kontrol kapalıyken aboneliği olmayan bayi yazabilir');
select is((public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a') ->> 'enforced')::boolean, false,
  'Çalışan durumu görür: kontrol kapalı');

-- Yönetici olmayan ayarı değiştiremez, dönem ekleyemez, durum listesini alamaz
select is(tests.affected('update public.app_settings set subscriptions_enforced = true'), 0,
  'Bayi sahibi/çalışanı abonelik kontrolünü açamaz');
select throws_ok(
  $$insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on) values ('da000000-0000-0000-0000-00000000000a', 'free', current_date, current_date + 365)$$,
  '42501', null, 'Bayi kendine abonelik tanımlayamaz');
select throws_ok($$select * from public.admin_dealer_subscriptions()$$, 'P0001', 'not_allowed',
  'Bayi yönetici durum listesini alamaz');
reset role;

-- ---------------------------------------------------------------------------
-- Kontrol açık, dönem yok → salt okunur (okuma ve çiftçi erişimi sürer)
-- ---------------------------------------------------------------------------
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is(tests.affected('update public.app_settings set subscriptions_enforced = true'), 1, 'Yönetici kontrolü açar');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Süresiz Çiftçi', '05551112234')$$,
  '42501', null, 'Aboneliği olmayan bayi çiftçi ekleyemez');
select is(tests.affected($$update public.fields set name = 'Değişti' where id = '1a000000-0000-0000-0000-00000000000a'$$), 0,
  'Aboneliği olmayan bayi araziyi değiştiremez');
select throws_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]')$$,
  '42501', null, 'Aboneliği olmayan bayi gübreleme planı yazamaz');
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-0000000000d0', '8a000000-0000-0000-0000-0000000000d0', 'whatsapp')$$,
  '42501', null, 'Aboneliği olmayan bayi plan gönderemez/paylaşamaz');
select throws_ok($$select public.create_link_code('fa000000-0000-0000-0000-00000000000a')$$, null, null,
  'Aboneliği olmayan bayi bağlantı kodu üretemez');
select ok(tests.visible('farmers') > 0 and tests.visible('fertilization_plans') > 0,
  'Aboneliği biten bayi kayıtlarını görmeye devam eder');
select results_eq(
  $$select (s ->> 'enforced')::boolean, (s ->> 'active')::boolean from public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a') s$$,
  $$values (true, false)$$, 'Çalışan durumu görür: kontrol açık, abonelik yok');
reset role;

select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(tests.visible('fertilization_plans'), 1, 'Çiftçi, aboneliği biten bayinin planını görmeye devam eder');
select throws_ok($$select public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a')$$, 'P0001', 'not_allowed',
  'Çiftçi bayinin abonelik durumunu göremez');
reset role;

-- ---------------------------------------------------------------------------
-- Yönetici dönem tanımlar → yazma açılır (yalnız o bayi)
-- ---------------------------------------------------------------------------
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select lives_ok(
  $$insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on, amount_try, note)
    values ('da000000-0000-0000-0000-00000000000a', 'yearly', public.istanbul_today(), public.istanbul_today() + 364, 21000, 'Havale')$$,
  'Yönetici yıllık abonelik tanımlar');
select throws_ok(
  $$insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on) values ('db000000-0000-0000-0000-00000000000b', 'monthly', current_date, current_date - 1)$$,
  '23514', null, 'Bitiş başlangıçtan önce olamaz');
select throws_ok(
  $$insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on, amount_try) values ('db000000-0000-0000-0000-00000000000b', 'free', current_date, current_date + 30, 100)$$,
  '23514', null, 'Ücretsiz dönemde tutar olmaz');
select is((select created_by from public.dealer_subscriptions where dealer_id = 'da000000-0000-0000-0000-00000000000a'),
  'ad000000-0000-0000-0000-000000000001'::uuid, 'Kaydı ekleyen sunucuda yazılır');
select ok(exists (select 1 from public.admin_audit_log where target_table = 'dealer_subscriptions' and action = 'insert'),
  'Abonelik tanımı erişim kayıtlarına yazılır');
select ok(exists (select 1 from public.admin_audit_log where target_table = 'app_settings' and action = 'update'),
  'Kontrolü açmak erişim kayıtlarına yazılır');
select results_eq(
  $$select kind, ends_on from public.admin_dealer_subscriptions() where dealer_id = 'da000000-0000-0000-0000-00000000000a'$$,
  $$values ('yearly'::text, public.istanbul_today() + 364)$$, 'Yönetici listesinde bayinin güncel dönemi');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select lives_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Aboneli Çiftçi', '05551112235')$$,
  'Aboneliği süren bayi yazabilir');
select results_eq(
  $$select (s ->> 'active')::boolean, s ->> 'kind', (s ->> 'ends_on')::date from public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a') s$$,
  $$values (true, 'yearly'::text, public.istanbul_today() + 364)$$, 'Çalışan güncel dönemi görür');
select is(tests.visible('dealer_subscriptions'), 0, 'Çalışan abonelik kayıtlarını (tutar) göremez');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is(tests.visible('dealer_subscriptions'), 1, 'Sahip kendi bayisinin abonelik kayıtlarını görür');
select is(tests.affected('delete from public.dealer_subscriptions'), 0, 'Sahip abonelik kaydını silemez');
reset role;

select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is(tests.visible('dealer_subscriptions'), 0, 'Başka bayi A''nın aboneliğini göremez');
select throws_ok($$select public.my_dealer_subscription('da000000-0000-0000-0000-00000000000a')$$, 'P0001', 'not_allowed',
  'Başka bayi A''nın abonelik durumunu alamaz');
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('db000000-0000-0000-0000-00000000000b', 'B Çiftçi', '05551112236')$$,
  '42501', null, 'A''nın aboneliği B''ye yazma izni vermez');
reset role;

-- ---------------------------------------------------------------------------
-- Biten ve ileride başlayacak dönem yazma izni vermez
-- ---------------------------------------------------------------------------
insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on) values
  ('db000000-0000-0000-0000-00000000000b', 'monthly', public.istanbul_today() - 31, public.istanbul_today() - 1),
  ('db000000-0000-0000-0000-00000000000b', 'monthly', public.istanbul_today() + 1, public.istanbul_today() + 31);
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('db000000-0000-0000-0000-00000000000b', 'B Çiftçi', '05551112236')$$,
  '42501', null, 'Dünkü bitiş / yarınki başlangıç bugün yazma izni vermez');
select results_eq(
  $$select (s ->> 'active')::boolean, (s ->> 'last_ends_on')::date, (s ->> 'next_starts_on')::date
    from public.my_dealer_subscription('db000000-0000-0000-0000-00000000000b') s$$,
  $$values (false, public.istanbul_today() - 1, public.istanbul_today() + 1)$$, 'Durum: son bitiş ve sonraki başlangıç');
reset role;

-- Yönetici yanlış kaydı silebilir; silinince yazma yine kapanır
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is(tests.affected($$delete from public.dealer_subscriptions where dealer_id = 'da000000-0000-0000-0000-00000000000a'$$), 1,
  'Yönetici yanlış abonelik kaydını siler');
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Silindikten Sonra', '05551112237')$$,
  '42501', null, 'Dönem silinince bayi yine salt okunur');
reset role;

-- Askıdaki bayi aboneliği olsa bile yazamaz (askı ayrı kural)
update public.dealers set status = 'suspended' where id = 'db000000-0000-0000-0000-00000000000b';
insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on) values
  ('db000000-0000-0000-0000-00000000000b', 'free', public.istanbul_today(), public.istanbul_today() + 29);
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select throws_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('db000000-0000-0000-0000-00000000000b', 'B Çiftçi', '05551112236')$$,
  '42501', null, 'Askıdaki bayi aboneliği olsa da yazamaz');
reset role;

-- Kontrol kapatılınca herkes yine yazabilir
update public.dealers set status = 'active' where id = 'db000000-0000-0000-0000-00000000000b';
delete from public.dealer_subscriptions;
update public.app_settings set subscriptions_enforced = false;
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select lives_ok(
  $$insert into public.farmers (dealer_id, full_name, phone) values ('da000000-0000-0000-0000-00000000000a', 'Tekrar Kapalı', '05551112238')$$,
  'Kontrol kapatılınca yazma yeniden açılır');
reset role;

-- ---------------------------------------------------------------------------
-- Push tekrar gönderim engeli: bekleyen kayıt aynı anda iki gönderime verilmez
-- ---------------------------------------------------------------------------
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select throws_ok($$select * from public.claim_push_notifications(10, 5)$$, '42501', null,
  'Uygulama kullanıcısı bildirim kuyruğunu üstlenemez');
reset role;

set local role service_role;
select is((select count(*)::int from public.claim_push_notifications(10, 5)), 1, 'İlk gönderim çağrısı bekleyen bildirimi üstlenir');
select is((select count(*)::int from public.claim_push_notifications(10, 5)), 0,
  'Aynı anda gelen ikinci çağrı aynı bildirimi almaz (tekrar gönderim yok)');
reset role;
update public.notifications set claimed_until = now() - interval '1 second';
set local role service_role;
select is((select count(*)::int from public.claim_push_notifications(10, 5)), 1,
  'Üstlenme süresi dolan (yarım kalan) bildirim yeniden denenir');
reset role;
update public.notifications set claimed_until = null, sent_at = now();
set local role service_role;
select is((select count(*)::int from public.claim_push_notifications(10, 5)), 0, 'Gönderilmiş bildirim bir daha gönderilmez');
reset role;
update public.notifications set sent_at = null, attempts = 5;
set local role service_role;
select is((select count(*)::int from public.claim_push_notifications(10, 5)), 0, 'Deneme sınırına ulaşan bildirim alınmaz');
reset role;

select * from finish();
rollback;
