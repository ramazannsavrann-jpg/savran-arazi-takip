-- Gönderilmiş/paylaşılmış sürüm değiştirilemez (veritabanı seviyesinde); iptal kuralları; ürün kopyası.
begin;
\ir ../ortak.psql
select * from no_plan();

select tests.as_user('a0000000-0000-0000-0000-000000000002');

-- Kilitli sürüm (8a…0a, uygulamaya gönderildi)
select isnt((select locked_at from public.plan_versions where id = '8a000000-0000-0000-0000-00000000000a'), null,
  'Gönderim kaydı sürümü kilitledi');
select isnt((select sent_at from public.plan_versions where id = '8a000000-0000-0000-0000-00000000000a'), null,
  'Gönderim zamanı yazıldı');
select throws_ok(
  $$update public.plan_versions set note = 'değişti' where id = '8a000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Gönderilmiş sürümün notu değiştirilemez');
select throws_ok(
  $$update public.plan_items set dose_per_decare = 5 where id = '6a000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Gönderilmiş sürümün miktarı değiştirilemez');
select throws_ok(
  $$insert into public.plan_items (dealer_id, version_id, stage_id, product_name, dose_per_decare, unit) values ('da000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-00000000000a', '5a000000-0000-0000-0000-00000000000a', 'Ek', 1, 'kg')$$,
  '23514', null, 'Gönderilmiş sürüme kalem eklenemez');
select throws_ok(
  $$insert into public.plan_stages (dealer_id, version_id, stage_no) values ('da000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-00000000000a', 2)$$,
  '23514', null, 'Gönderilmiş sürüme sulama aşaması eklenemez');
select throws_ok(
  $$delete from public.plan_items where id = '6a000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Gönderilmiş sürümün kalemi silinemez');
select throws_ok(
  $$delete from public.plan_stages where id = '5a000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Gönderilmiş sürümün aşaması silinemez');
select is(tests.affected($$delete from public.plan_versions where id = '8a000000-0000-0000-0000-00000000000a'$$), 0,
  'Gönderilmiş sürüm silinemez');
reset role;

-- Kural veritabanında: tam yetkili (postgres) bağlantı bile değiştiremez.
select throws_ok(
  $$update public.plan_items set dose_per_decare = 5 where id = '6a000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Gönderilmiş sürüm, yönetici bağlantısıyla bile değiştirilemez');
select throws_ok(
  $$delete from public.plan_versions where id = '8a000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Gönderilmiş sürüm, yönetici bağlantısıyla bile silinemez');
select throws_ok(
  $$update public.plan_versions set sent_at = null, locked_at = null where id = '8a000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Kilit/gönderim kaydı geri alınamaz');

-- Taslak serbestçe düzenlenir; değişiklik = yeni sürüm.
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.affected($$update public.plan_items set dose_per_decare = 3.5 where id = '6a000000-0000-0000-0000-0000000000d0'$$), 1,
  'Taslak sürümün miktarı değiştirilebilir');
select lives_ok(
  $$insert into public.plan_versions (id, dealer_id, plan_id, note) values ('8a000000-0000-0000-0000-0000000000a2', 'da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a', 'Düzeltme')$$,
  'Gönderilmiş plana yeni sürüm açılabilir');
select is((select version_no from public.plan_versions where id = '8a000000-0000-0000-0000-0000000000a2'), 2,
  'Yeni sürüm numarası otomatik 2');
select throws_ok(
  $$insert into public.plan_versions (dealer_id, plan_id) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a')$$,
  '23505', null, 'Aynı planda ikinci taslak açılamaz');
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-0000000000a2', 'app')$$,
  '23514', null, 'Boş sürüm gönderilemez');
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-00000000000a', 'whatsapp')$$,
  '23514', null, 'Yeni sürüm varken eski sürüm paylaşılamaz');

-- Ürün kopyası (snapshot): kalem, ürünün o anki adını saklar.
select is((select product_name from public.plan_items where id = '6a000000-0000-0000-0000-00000000000a'), '20-20-20',
  'Kalem ürün adını kopyaladı');
reset role;
update public.products set display_name = '20-20-20 Yeni Ad' where id = '9c000000-0000-0000-0000-000000000001';
select is((select product_name from public.plan_items where id = '6a000000-0000-0000-0000-00000000000a'), '20-20-20',
  'Katalog değişse de eski plan değişmez');

-- WhatsApp paylaşımı da kilitler; tekrar paylaşım (yeni kayıt) mümkün.
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select lives_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-0000000000d0', '8a000000-0000-0000-0000-0000000000d0', 'whatsapp')$$,
  'Taslak WhatsApp''ta paylaşılabilir');
select isnt((select whatsapp_shared_at from public.plan_versions where id = '8a000000-0000-0000-0000-0000000000d0'), null,
  'WhatsApp paylaşımı kaydedildi ve sürüm kilitlendi');
select lives_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-0000000000d0', '8a000000-0000-0000-0000-0000000000d0', 'whatsapp')$$,
  'Aynı sürüm tekrar paylaşılabilir');
select is(
  (select shared_by from public.plan_shares where version_id = '8a000000-0000-0000-0000-0000000000d0' limit 1),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'Paylaşan kullanıcı sunucuda yazıldı');
select throws_ok(
  $$update public.plan_shares set channel = 'app'$$, '42501', null, 'Paylaşım kaydı değiştirilemez');
reset role;

-- İptal: çalışan iptal eder; iptal edilen plan geri alınamaz, değişmez, paylaşılamaz.
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.affected($$update public.fertilization_plans set status = 'cancelled' where id = '7a000000-0000-0000-0000-00000000000a'$$), 1,
  'Çalışan planı iptal edebilir');
select is((select cancelled_by from public.fertilization_plans where id = '7a000000-0000-0000-0000-00000000000a'),
  'a0000000-0000-0000-0000-000000000002'::uuid, 'İptal eden kişi kaydedildi');
select isnt((select cancelled_at from public.fertilization_plans where id = '7a000000-0000-0000-0000-00000000000a'), null,
  'İptal zamanı kaydedildi');
select throws_ok(
  $$update public.fertilization_plans set status = 'active' where id = '7a000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'İptal geri alınamaz');
select throws_ok(
  $$insert into public.plan_stages (dealer_id, version_id, stage_no) values ('da000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-0000000000a2', 1)$$,
  '23514', null, 'İptal edilen planın taslağı da değiştirilemez');
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-0000000000a2', 'whatsapp')$$,
  '23514', null, 'İptal edilen plan paylaşılamaz');
select throws_ok($$delete from public.fertilization_plans$$, '42501', null, 'Plan silinemez (silme izni yok)');
select is(tests.visible('fertilization_plans', $$status = 'cancelled'$$), 1, 'İptal edilen plan silinmedi, saklanıyor');
reset role;

-- Planda toplam miktar sütunu yok (yalnız dekar başına).
select hasnt_column('public', 'plan_items', 'total_amount', 'Toplam miktar sütunu yok');
select has_column('public', 'plan_items', 'dose_per_decare', 'Dekar başına miktar sütunu var');

select * from finish();
rollback;
