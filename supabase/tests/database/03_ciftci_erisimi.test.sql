-- Çiftçi rolü: yalnızca bağlı olduğu kayıtları ve GÖNDERİLMİŞ planları görür; hiçbir şeyi değiştiremez.
begin;
\ir ../ortak.psql
select * from no_plan();

select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(tests.visible('farmers'), 1, 'Çiftçi yalnızca kendi kaydını görür');
select is(tests.visible('dealers'), 1, 'Çiftçi bağlı olduğu bayinin adını görür');
select is(tests.visible('farmer_links'), 1, 'Çiftçi kendi bağlantısını görür');
select is(tests.visible('fields'), 1, 'Çiftçi kendi arazisini görür');
select is(tests.visible('seasons'), 1, 'Çiftçi kendi arazisinin sezonlarını görür');
select is(tests.visible('fertilization_plans'), 1, 'Çiftçi yalnızca gönderilmiş planı görür (taslak görünmez)');
select is(tests.visible('plan_versions'), 1, 'Çiftçi yalnızca kilitli sürümü görür');
select is(tests.visible('plan_stages'), 1, 'Çiftçi gönderilmiş sürümün aşamalarını görür');
select is(tests.visible('plan_items'), 1, 'Çiftçi gönderilmiş sürümün kalemlerini görür');
select is(
  (select dose_per_decare from public.plan_items), 2.000::numeric,
  'Çiftçi dekar başına miktarı görür'
);
select is(tests.visible('visits'), 0, 'Çiftçi ziyaret kayıtlarını görmez');
select is(tests.visible('plan_shares'), 0, 'Çiftçi paylaşım kayıtlarını görmez');
select is(tests.visible('link_codes'), 0, 'Çiftçi bağlantı kodlarını görmez');
select is(tests.visible('dealer_members'), 0, 'Çiftçi bayi çalışanlarını görmez');
select is(tests.visible('products', 'dealer_id is not null'), 0, 'Çiftçi bayilerin özel ürünlerini görmez');
select is(tests.visible('notifications'), 1, 'Çiftçi kendi bildirimini görür');
select is(tests.visible('push_tokens'), 1, 'Çiftçi kendi push token''ını görür');

-- Hiçbir şeyi değiştiremez.
select is(tests.affected($$update public.farmers set full_name = 'Değişti'$$), 0, 'Çiftçi kaydını değiştiremez');
select is(tests.affected($$update public.fields set name = 'Değişti'$$), 0, 'Çiftçi araziyi değiştiremez');
select is(tests.affected($$update public.fertilization_plans set status = 'cancelled'$$), 0, 'Çiftçi planı iptal edemez');
select is(tests.affected($$update public.plan_items set dose_per_decare = 9$$), 0, 'Çiftçi miktarı değiştiremez');
select throws_ok(
  $$insert into public.fields (dealer_id, farmer_id, name) values ('da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', 'Yeni')$$,
  '42501', null, 'Çiftçi arazi ekleyemez');
select throws_ok(
  $$insert into public.fertilization_plans (dealer_id, farmer_id, field_id) values ('da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'Çiftçi plan ekleyemez');
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-00000000000a', 'app')$$,
  '42501', null, 'Çiftçi gönderim kaydı ekleyemez');
select is(tests.affected($$update public.notifications set read_at = now()$$), 1, 'Çiftçi bildirimini okundu işaretleyebilir');
select throws_ok($$update public.notifications set title = 'x'$$, '42501', null, 'Çiftçi bildirim metnini değiştiremez');
reset role;

-- Taslak sürüm gönderilince çiftçi görür (anlık senkronda da aynı kural geçerli).
insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values
  ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-0000000000d0', '8a000000-0000-0000-0000-0000000000d0', 'whatsapp');
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(tests.visible('fertilization_plans'), 2, 'WhatsApp''ta paylaşılan plan da çiftçiye görünür');
reset role;

-- İptal edilen plan çiftçide görünmeye devam eder (Planlarım → İptal Edilenler).
update public.fertilization_plans set status = 'cancelled' where id = '7a000000-0000-0000-0000-00000000000a';
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(tests.visible('fertilization_plans', $$status = 'cancelled'$$), 1,
  'Çiftçi iptal edilen planı İptal Edilenler bölümünde görebilir');
reset role;

-- Bağlı olmayan çiftçi hiçbir şey görmez.
select tests.as_user('f0000000-0000-0000-0000-000000000002');
select is(tests.visible(t), case when t = 'products' then 2 else 0 end,
  'Bağsız çiftçi görmez: ' || t)
from tests.dealer_tables() t;
select is(tests.visible('dealers'), 0, 'Bağsız çiftçi bayileri göremez');
select is(tests.visible('notifications'), 0, 'Başkasının bildirimini göremez');
select is(tests.visible('push_tokens'), 0, 'Başkasının push token''ını göremez');
reset role;

-- Bayi çalışanı da çiftçinin push token'ını/bildirimini göremez.
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is(tests.visible('push_tokens'), 0, 'Bayi, çiftçinin push token''ını göremez');
select is(tests.visible('notifications'), 0, 'Bayi, çiftçinin bildirimlerini göremez');
reset role;

select * from finish();
rollback;
