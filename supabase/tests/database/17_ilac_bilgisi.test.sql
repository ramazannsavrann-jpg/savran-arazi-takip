-- İlaç Bilgisi: ortak, salt okunur veri ve güvenli yükleme.
begin;
select * from no_plan();
\ir ../ortak.psql

-- CSV ayrıştırıcı: BOM, tırnak, "" kaçışı, tırnak içinde virgül ve satır sonu, CRLF
select is(
  (select array_agg(array_to_string(r, '|') order by n) from private.csv_parse(
    chr(65279) || E'a,b,c\r\n1,"x, ""y""",\n2,"satır\nbir",z\n') with ordinality t(r, n)),
  array['a|b|c', '1|x, "y"|', E'2|satır\nbir|z'],
  'csv_parse: tırnak, kaçış, boş alan, CRLF ve BOM');

-- Örnek veri
create temp table t_labels as select jsonb_build_array(
  jsonb_build_object('ruhsat_id', 1, 'ticari_urun', 'ÖRNEK-A 20 SC', 'etkili_madde', '200 g/l Abamectin',
    'bitki', 'DOMATES (Sera)', 'zararli_hastalik', 'Kırmızı örümcek', 'hasat_suresi_gun', 3, 'hasat_suresi_ham', '3 Gün'),
  jsonb_build_object('ruhsat_id', 1, 'ticari_urun', 'ÖRNEK-A 20 SC', 'etkili_madde', '200 g/l Abamectin',
    'bitki', 'DOMATES (Sera)', 'zararli_hastalik', 'Yaprak galeri sineği', 'hasat_suresi_gun', 7, 'hasat_suresi_ham', '7 Gün'),
  jsonb_build_object('ruhsat_id', 1, 'ticari_urun', 'ÖRNEK-A 20 SC', 'etkili_madde', '200 g/l Abamectin',
    'bitki', 'BİBER (Sera)', 'zararli_hastalik', 'Kırmızı örümcek', 'hasat_suresi_gun', null, 'hasat_suresi_ham', '-'),
  jsonb_build_object('ruhsat_id', 2, 'ticari_urun', 'ÖRNEK-B', 'etkili_madde', 'Bacillus',
    'bitki', 'DOMATES', 'zararli_hastalik', 'Kurşuni küf', 'hasat_suresi_gun', null, 'hasat_suresi_ham', '4 ay'),
  jsonb_build_object('ruhsat_id', 3, 'ticari_urun', 'ÖRNEK-C', 'etkili_madde', 'Glyphosate',
    'bitki', 'BAĞ', 'zararli_hastalik', 'Yabancı otlar', 'hasat_suresi_gun', 14, 'hasat_suresi_ham', '14 Gün')
) j;
create temp table t_bees as select
  E'﻿ruhsat_id,ticari_urun,etkili_madde,domates_kayitlari,tur,eslesme,bombus_bekleme_gun,kategori,kaynak,kaynak_ayrinti,bilgisi_olmayan_bilesen,yasak_durumu,uyari\n'
  || E'1,ÖRNEK-A 20 SC,200 g/l Abamectin,DOMATES (Sera),Hastalık/zararlı ilacı,dogrudan,2,o,X,X: 2 gün,,,\n'
  || E'2,ÖRNEK-B,Bacillus,DOMATES,Hastalık/zararlı ilacı,dogrudan,,,,,,,"Bu ürün için bilgi yok, danışın."\n' c;

-- Çok az kart → reddedilir, mevcut veri (boş) değişmez
select throws_like(
  $$select private.pesticide_replace((select j from t_labels), (select c from t_bees), '2026-12-12', 1000)$$,
  '%eski veri korunuyor%', 'Az satırlı yükleme reddedilir');
select is((select count(*)::int from public.pesticide_cards), 0, 'Reddedilen yüklemede tablo değişmez');

-- Başlığı bozuk bombus dosyası reddedilir
select throws_like(
  $$select private.pesticide_replace((select j from t_labels), E'a,b\n1,2\n', '2026-12-12', 1)$$,
  '%sütunu yok%', 'Bozuk bombus dosyası reddedilir');

-- Başarılı yükleme
select is(
  (private.pesticide_replace((select j from t_labels), (select c from t_bees), '2026-12-12', 1)) ->> 'cards',
  '4', 'Yükleme: ürün × bitki başına bir kart');
select is((select source_date from public.pesticide_dataset), '2026-12-12'::date, 'Kaynak tarihi kaydedildi');

select results_eq(
  $$select crop_group, pests, harvest_min, harvest_max, harvest_missing, bumblebee_kind, bumblebee_days
    from public.pesticide_cards where registration_id = 1 and crop = 'DOMATES (Sera)'$$,
  $$values ('domates'::text, array['Kırmızı örümcek', 'Yaprak galeri sineği'], 3.0::numeric, 7.0::numeric, false,
    'close'::text, 2.0::numeric)$$,
  'Domates kartı: zararlılar, en kısa/en uzun süre, bombus (kapalı tut)');
select results_eq(
  $$select crop_group, harvest_min, harvest_missing, harvest_texts, bumblebee_kind
    from public.pesticide_cards where registration_id = 1 and crop = 'BİBER (Sera)'$$,
  $$values ('biber'::text, null::numeric, true, '{}'::text[], null::text)$$,
  'Biber kartında bombus yok; "-" süre metni sayılmaz');
select results_eq(
  $$select harvest_texts, bumblebee_kind, bumblebee_warning
    from public.pesticide_cards where registration_id = 2$$,
  $$values (array['4 ay'], 'warning'::text, 'Bu ürün için bilgi yok, danışın.'::text)$$,
  'Sayıya çevrilemeyen süre metni ve bombus uyarısı aynen');
select is((select crop_group from public.pesticide_cards where registration_id = 3), null, 'Diğer bitkiler grupsuz');
select is((select search_text from public.pesticide_cards where registration_id = 3), 'ornek-c glyphosate | yabanci otlar',
  'Arama anahtarı Türkçe karaktersiz; zararlı/hastalık adı da içinde');

-- Zararlı/hastalık adıyla arama (KARARLAR 115)
select is((select count(*)::int from public.pesticide_cards where search_text like '%kursuni kuf%'), 1,
  'Hastalık adıyla bulunur');
select is((select count(*)::int from public.pesticide_cards where search_text like '%kirmiziorumcek%'), 2,
  'Ayrı yazılan ad bitişik aranınca da bulunur');
select ok(private.pesticide_search_key('X', 'Y', array['Tütün beyazsineği']) like all
  (array['%beyazsinegi%', '%beyazsinek%', '%beyaz sinek%']), 'Ekli ad yalın, ayrı ve bitişik aranınca bulunur');
select ok(private.pesticide_search_key('X', 'Y', array['Pamuk yaprakkurdu', 'Yeşilkurt']) like all
  (array['%yaprak kurdu%', '%yaprakkurdu%', '%yesil kurt%']), '"-kurdu" ve "-kurt" adları');
select is(private.pesticide_search_key('X', 'Y', array['Zararlı Yok']), 'x y', '"Zararlı Yok" aranmaz');

-- Kart sayısı aniden düşerse reddedilir
select throws_like(
  $$select private.pesticide_replace(
      jsonb_build_array((select j -> 0 from t_labels)), (select c from t_bees), '2026-12-13', 1)$$,
  '%eski veri korunuyor%', 'Veri %80''in altına düşerse reddedilir');
select is((select count(*)::int from public.pesticide_cards), 4, 'Reddedilen yüklemeden sonra eski veri yerinde');
select is((select source_date from public.pesticide_dataset), '2026-12-12'::date, 'Eski kaynak tarihi yerinde');

-- Okuma: bayi sahibi, çalışan ve çiftçi okur
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is(tests.visible('pesticide_cards'), 4, 'Bayi sahibi ilaç bilgisini görür');
select is(tests.visible('pesticide_dataset'), 1, 'Bayi sahibi kaynak tarihini görür');
select set_eq($$select p from public.pesticide_pests('domates') p$$,
  array['Kurşuni küf', 'Kırmızı örümcek', 'Yaprak galeri sineği'], 'Domates zararlı listesi');
select is((select count(*)::int from public.pesticide_cards where pests @> array['Kırmızı örümcek']), 2,
  'Zararlıya göre süzme');
-- Yazma yok
select throws_ok($$insert into public.pesticide_cards (registration_id, trade_name, crop, search_text)
  values (9, 'X', 'DOMATES', 'x')$$, '42501', null, 'Bayi kart ekleyemez');
select throws_ok($$update public.pesticide_cards set trade_name = 'X'$$, '42501', null, 'Bayi kart değiştiremez');
select throws_ok($$delete from public.pesticide_cards$$, '42501', null, 'Bayi kart silemez');
select throws_ok($$update public.pesticide_dataset set card_count = 0$$, '42501', null, 'Bayi tarihi değiştiremez');
select throws_ok($$select private.pesticide_replace('[]'::jsonb, '', current_date)$$, '42501', null,
  'Bayi yükleme fonksiyonunu çalıştıramaz');
select throws_ok($$select private.pesticide_load_from_github('bku-veri')$$, '42501', null,
  'Bayi GitHub yüklemesini çalıştıramaz');
reset role;

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is(tests.visible('pesticide_cards'), 4, 'Çalışan ilaç bilgisini görür');
reset role;

select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(tests.visible('pesticide_cards'), 4, 'Çiftçi ilaç bilgisini görür');
select throws_ok($$delete from public.pesticide_cards$$, '42501', null, 'Çiftçi kart silemez');
reset role;

select tests.as_anon();
select throws_ok($$select count(*) from public.pesticide_cards$$, '42501', null, 'Giriş yapmamış kullanıcı göremez');
reset role;

select * from finish();
rollback;
