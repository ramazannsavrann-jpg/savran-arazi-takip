-- Faz 7: planı kaydet (save_plan_draft) ve Planlar listesi (list_plans).
begin;
\ir ../ortak.psql
select * from no_plan();

-- Ortak veride A bayisinde 1 gönderilmiş (7a…0a) + 1 taslak (7a…d0) plan, B'de 1 paylaşılmış plan var.

-- ---------------------------------------------------------------------------
-- Yeni plan: çalışan yazar (2 sulama, 3 kalem)
-- ---------------------------------------------------------------------------
select tests.as_user('a0000000-0000-0000-0000-000000000002');

create temp table r on commit drop as
select public.save_plan_draft(
  'da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null,
  '  Sabah erken verin  ',
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"},
              {"product_id":"9a000000-0000-0000-0000-00000000000a","dose":0.5,"unit":"L","brand":" Marka X "}]},
    {"items":[{"product_id":"9c000000-0000-0000-0000-000000000002","dose":2.5,"unit":"kg"}]}]'::jsonb
) as j;
grant select on r to authenticated;

select is((select (j ->> 'version_no')::int from r), 1, 'Yeni plan Sürüm 1 ile açılır');
select is(
  (select farmer_id from public.fertilization_plans where id = (select (j ->> 'plan_id')::uuid from r)),
  'fa000000-0000-0000-0000-00000000000a'::uuid, 'Çiftçi araziden alındı');
select is(
  (select crop from public.fertilization_plans where id = (select (j ->> 'plan_id')::uuid from r)),
  'Domates', 'Ekili ürün araziden kopyalandı');
select is(
  (select created_by from public.fertilization_plans where id = (select (j ->> 'plan_id')::uuid from r)),
  'a0000000-0000-0000-0000-000000000002'::uuid, 'Yazan kişi sunucuda yazıldı');
select is(
  (select note from public.plan_versions where id = (select (j ->> 'version_id')::uuid from r)),
  'Sabah erken verin', 'Not kırpılarak kaydedildi');
select is(
  (select locked_at from public.plan_versions where id = (select (j ->> 'version_id')::uuid from r)),
  null, 'Yeni plan taslaktır (kilitli değil)');
select results_eq(
  $$select s.stage_no::int, i.position::int, i.product_name, i.dose_per_decare, i.unit, i.brand
    from public.plan_items i join public.plan_stages s on s.id = i.stage_id
    where i.version_id = (select (j ->> 'version_id')::uuid from r)
    order by s.stage_no, i.position$$,
  $$values (1, 1, '20-20-20', 2.000::numeric, 'kg', null::text),
           (1, 2, 'A Özel Sıvı', 0.500::numeric, 'L', 'Marka X'),
           (2, 1, 'Şeker gübre (Amonyum sülfat)', 2.500::numeric, 'kg', null::text)$$,
  'Sulamalar sırayla (1., 2.), kalemler ürün kopyasıyla ve yalnız dekar başına miktarla kaydedildi');

-- İçerik denetimi
select throws_ok($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[]')$$,
  'P0001', 'plan_empty', 'Boş plan kaydedilmez');
select throws_ok($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[]}]')$$,
  'P0001', 'stage_empty', 'Gübresiz sulama kaydedilmez');
select throws_ok($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":0,"unit":"kg"}]}]')$$,
  'P0001', 'invalid_dose', 'Sıfır miktar kaydedilmez');
select throws_ok($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":-1,"unit":"kg"}]}]')$$,
  'P0001', 'invalid_dose', 'Eksi miktar kaydedilmez');
select throws_ok($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"çuval"}]}]')$$,
  'P0001', 'invalid_item', 'Geçersiz birim (ör. çuval) kaydedilmez');
select throws_ok($$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9b000000-0000-0000-0000-00000000000b","dose":2,"unit":"kg"}]}]')$$,
  '23503', 'Ürün bulunamadı', 'Başka bayinin ürünü plana eklenemez');
select is((select count(*)::int from public.fertilization_plans), 3,
  'Hatalı denemelerde yarım plan kalmadı (işlem bütün halinde geri alındı)');

-- ---------------------------------------------------------------------------
-- Taslak düzenleme yerinde; gönderilmiş sürüm düzenlenince yeni sürüm
-- ---------------------------------------------------------------------------
select is(
  (select (public.save_plan_draft('da000000-0000-0000-0000-00000000000a', null, (select (j ->> 'plan_id')::uuid from r), 1, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":3,"unit":"kg"}]}]') ->> 'version_no')::int),
  1, 'Taslak düzenlenince aynı sürüm kalır');
select is(
  (select count(*)::int from public.plan_items where version_id = (select (j ->> 'version_id')::uuid from r)),
  1, 'Taslağın kalemleri yenisiyle değişti');

insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, 'app' from r;
select isnt((select locked_at from public.plan_versions where id = (select (j ->> 'version_id')::uuid from r)), null,
  'Çiftçiye gönderilince Sürüm 1 kilitlendi');

select is(
  (select (public.save_plan_draft('da000000-0000-0000-0000-00000000000a', null, (select (j ->> 'plan_id')::uuid from r), 1, 'Güncel',
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":4,"unit":"kg"}]}]') ->> 'version_no')::int),
  2, 'Gönderilmiş plan düzenlenince Sürüm 2 (taslak) açılır');
select is(
  (select dose_per_decare from public.plan_items where version_id = (select (j ->> 'version_id')::uuid from r)),
  3.000::numeric, 'Gönderilmiş Sürüm 1 değişmedi');
select throws_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', null, (select (j ->> 'plan_id')::uuid from r), 1, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":5,"unit":"kg"}]}]')$$,
  'P0001', 'plan_stale', 'Başka cihazda yeni sürüm açıldıysa eski ekrandan kayıt üzerine yazılmaz');
reset role;

-- ---------------------------------------------------------------------------
-- Planlar listesi (bayi)
-- ---------------------------------------------------------------------------
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', public.istanbul_today())), 3,
  'Sahip, çalışanın bugün yazdığı planı da görür (Bugün: 3 plan)');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', public.istanbul_today() - 1)), 0,
  'Dün yazılan plan yok');
select is(
  (select version_no from public.list_plans('da000000-0000-0000-0000-00000000000a', public.istanbul_today())
   where plan_id = (select (j ->> 'plan_id')::uuid from r)),
  2, 'Satırda planın son sürümü (taslak Sürüm 2) görünür');
select is(
  (select author_name from public.list_plans('da000000-0000-0000-0000-00000000000a', public.istanbul_today())
   where plan_id = (select (j ->> 'plan_id')::uuid from r)),
  'Ayşe Çalışan', 'Yazan çalışanın adı görünür');
select is(
  (select field_name || ' / ' || crop || ' / ' || farmer_name from public.list_plans('da000000-0000-0000-0000-00000000000a', public.istanbul_today())
   where plan_id = (select (j ->> 'plan_id')::uuid from r)),
  'Domates Serası / Domates / İSMAİL Şükrü Öztürk', 'Satırda arazi, ürün ve çiftçi var');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', public.istanbul_today() - 30, 'sukru')), 3,
  'Çiftçi adıyla (Türkçe karaktersiz) arama tarihten bağımsız tüm planları getirir');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', null, 'ŞÜKRÜ')), 3,
  'Büyük harf ve Türkçe karakterle arama');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', null, 'bora')), 0,
  'Arama başka bayinin çiftçisini bulmaz');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', null, '%')), 0,
  'Arama metnindeki % joker sayılmaz');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', public.istanbul_today() - 5, null, false, false, 200, '1a000000-0000-0000-0000-00000000000a')), 3,
  'Arazinin planları tarihten bağımsız listelenir');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', null, null, false, false, 200, '1b000000-0000-0000-0000-00000000000b')), 0,
  'Başka bayinin arazisiyle liste boş');
select is((select count(*)::int from public.list_plans('db000000-0000-0000-0000-00000000000b', public.istanbul_today())), 0,
  'A bayisi B bayisinin planlarını listeleyemez');
reset role;

select tests.as_user('b0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', null, 'sukru')), 0,
  'B bayisi A bayisinin planlarını aramayla da göremez');
select throws_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]')$$,
  'P0001', 'not_found', 'B bayisi A bayisinin arazisine plan yazamaz');
select throws_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', null, '7a000000-0000-0000-0000-0000000000d0', 1, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]')$$,
  'P0001', 'not_found', 'B bayisi A bayisinin planını değiştiremez');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000003');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', null, 'sukru')), 0,
  'Çıkarılan çalışan planları göremez');
select throws_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]')$$,
  'P0001', 'not_found', 'Çıkarılan çalışan plan yazamaz');
reset role;

-- ---------------------------------------------------------------------------
-- Çiftçi: yalnız gönderilmiş sürümler; yazamaz
-- ---------------------------------------------------------------------------
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.list_plans(null, null, null, false, true)), 2,
  'Çiftçi yalnız gönderilmiş planlarını görür (taslak plan görünmez)');
select is(
  (select version_no from public.list_plans(null, null, null, false, true) where plan_id = (select (j ->> 'plan_id')::uuid from r)),
  1, 'Çiftçi gönderilmemiş Sürüm 2 yerine gönderilmiş Sürüm 1''i görür');
select is(
  (select dealer_name from public.list_plans(null, null, null, false, true) limit 1),
  'A Tarım', 'Çiftçi planı yazan bayinin adını görür');
select is(
  (select author_name from public.list_plans(null, null, null, false, true) limit 1),
  null, 'Çiftçi bayi çalışanının adını görmez');
select throws_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]')$$,
  '42501', null, 'Çiftçi plan yazamaz');
reset role;

select tests.as_user('f0000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.list_plans(null, null, null, false, true)), 0,
  'Bağlı olmayan çiftçi hiçbir plan görmez');
reset role;

-- ---------------------------------------------------------------------------
-- İptal: normal listede ve aramada yok, İptal Edilenler'de var
-- ---------------------------------------------------------------------------
select tests.as_user('a0000000-0000-0000-0000-000000000002');
update public.fertilization_plans set status = 'cancelled' where id = (select (j ->> 'plan_id')::uuid from r);
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', public.istanbul_today())), 2,
  'İptal edilen plan Bugün listesinde görünmez');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', null, 'sukru')), 2,
  'İptal edilen plan aramada görünmez');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', public.istanbul_today(), null, true)), 1,
  'İptal Edilenler: bugün iptal edilen 1 plan');
select is((select count(*)::int from public.list_plans('da000000-0000-0000-0000-00000000000a', null, 'sukru', true)), 1,
  'İptal Edilenler kendi içinde çiftçi adıyla aranır');
select is(
  (select cancelled_by_name from public.list_plans('da000000-0000-0000-0000-00000000000a', null, null, true)),
  'Ayşe Çalışan', 'İptal eden kişi görünür');
select throws_ok(
  $$select public.save_plan_draft('da000000-0000-0000-0000-00000000000a', null, (select (j ->> 'plan_id')::uuid from r), 2, null, '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]')$$,
  'P0001', 'plan_cancelled', 'İptal edilen plan düzenlenemez');
reset role;

select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.list_plans(null, null, null, false, true)), 1,
  'Çiftçinin Planlarım listesinde iptal edilen plan yok');
select is((select count(*)::int from public.list_plans(null, null, null, true, true)), 1,
  'Çiftçi iptal edilen planı İptal Edilenler''de görür');
reset role;

select tests.as_anon();
select throws_ok($$select * from public.list_plans('da000000-0000-0000-0000-00000000000a')$$, '42501', null,
  'Giriş yapmamış kullanıcı listeyi çağıramaz');
reset role;

select * from finish();
rollback;
