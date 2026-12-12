-- İlaç Bilgisi: sera sebzesi grupları (domates, biber, salatalık, patlıcan, kabak).
begin;
select * from no_plan();
\ir ../ortak.psql

select results_eq(
  $$select private.pesticide_crop_group(c) from unnest(array[
    'DOMATES (Sera)', 'BİBER (tarla)', 'HIYAR', 'HIYAR (Sera)', 'PATLICAN (tarla)', 'KABAK (Tarla)',
    'DEPOLANMIŞ YAŞ DOMATES', 'BAĞ'
  ]) with ordinality t(c, n) order by n$$,
  $$values ('domates'::text), ('biber'), ('salatalik'), ('salatalik'), ('patlican'), ('kabak'), (null), (null)$$,
  'Bakanlık bitki adından grup; hıyar = salatalık, depolanmış ürün ve diğerleri grupsuz');

-- Yükleme yeni grupları yazar
create temp table t_labels as select jsonb_build_array(
  jsonb_build_object('ruhsat_id', 10, 'ticari_urun', 'ÖRNEK-H', 'etkili_madde', 'Abamectin',
    'bitki', 'HIYAR (Sera)', 'zararli_hastalik', 'Kırmızı örümcek', 'hasat_suresi_gun', 3),
  jsonb_build_object('ruhsat_id', 10, 'ticari_urun', 'ÖRNEK-H', 'etkili_madde', 'Abamectin',
    'bitki', 'PATLICAN', 'zararli_hastalik', 'Kırmızı örümcek', 'hasat_suresi_gun', 3),
  jsonb_build_object('ruhsat_id', 10, 'ticari_urun', 'ÖRNEK-H', 'etkili_madde', 'Abamectin',
    'bitki', 'KABAK (Tarla)', 'zararli_hastalik', 'Kırmızı örümcek', 'hasat_suresi_gun', 3)
) j;
select is(
  (private.pesticide_replace((select j from t_labels),
    E'ruhsat_id,ticari_urun,etkili_madde,domates_kayitlari,tur,eslesme,bombus_bekleme_gun,kategori,kaynak,kaynak_ayrinti,bilgisi_olmayan_bilesen,yasak_durumu,uyari\n'
    || E'10,ÖRNEK-H,Abamectin,DOMATES,Hastalık/zararlı ilacı,dogrudan,1,→,X,X: 1 gün,,,\n', '2026-12-12', 1)) ->> 'cards',
  '3', 'Üç sebze kartı yüklendi');
select results_eq(
  $$select crop_group, bumblebee_kind from public.pesticide_cards order by crop_group$$,
  $$values ('kabak'::text, null::text), ('patlican', null), ('salatalik', null)$$,
  'Salatalık/patlıcan/kabak grupları; bombus yalnız domateste');

select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.pesticide_cards where crop_group = 'salatalik'), 1,
  'Çiftçi salatalık kartını görür');
reset role;

select throws_ok(
  $$insert into public.pesticide_cards (registration_id, trade_name, crop, crop_group, search_text)
    values (99, 'X', 'X', 'elma', 'x')$$,
  '23514', null, 'Bilinmeyen bitki grubu kabul edilmez');

select * from finish();
rollback;
