-- İlaç Bilgisi: yararlı böcek (yalnız biber) — yükleme, doğrulama, okuma izni.
begin;
select * from no_plan();
\ir ../ortak.psql

-- İki biber kartı + bir domates kartı
select is(
  (private.pesticide_replace(
    jsonb_build_array(
      jsonb_build_object('ruhsat_id', 21, 'ticari_urun', 'ÖRNEK-A', 'etkili_madde', 'A',
        'bitki', 'BİBER (Sera)', 'zararli_hastalik', 'Trips', 'hasat_suresi_gun', 3),
      jsonb_build_object('ruhsat_id', 22, 'ticari_urun', 'ÖRNEK-B', 'etkili_madde', 'B',
        'bitki', 'BİBER (Sera)', 'zararli_hastalik', 'Trips', 'hasat_suresi_gun', 7),
      jsonb_build_object('ruhsat_id', 23, 'ticari_urun', 'ÖRNEK-C', 'etkili_madde', 'C',
        'bitki', 'DOMATES (Sera)', 'zararli_hastalik', 'Trips', 'hasat_suresi_gun', 7)),
    E'ruhsat_id,kategori,bombus_bekleme_gun,uyari\n23,→,1,\n', '2026-12-12', 1)) ->> 'cards',
  '3', 'Üç kart yüklendi');

create temp table t_csv as select
  E'ruhsat_id,ticari_urun,etkili_madde,grup,bitki,genel,genel_turler,genel_not,orius,orius_bekleme_gun,swirskii,swirskii_bekleme_gun,aphidius,aphidius_bekleme_gun,persimilis,persimilis_bekleme_gun,nesidiocoris,nesidiocoris_bekleme_gun\n'
  || E'21,ÖRNEK-A,A,Biber,BİBER (Sera),Dikkatli,orius + swirskii,,Sıkılabilir,,Dikkatli,,Bilgi yok,,Sıkılmaz,14,Sıkılmaz,\n'
  || E'22,ÖRNEK-B,B,Biber,BİBER (Sera),Sıkılabilir,orius + swirskii,,Sıkılabilir,,Sıkılabilir,,Sıkılabilir,,Dikkatli,,Bilgi yok,\n'
  || E'99,YOK,X,Biber,BİBER,Sıkılmaz,orius + swirskii,,Sıkılmaz,7,Sıkılmaz,,,,,,,\n' as c;

select is(
  (private.pesticide_beneficial_apply((select c from t_csv), 1)) ->> 'matched', '2',
  'Kartla eşleşen 2 satır yazıldı; karşılığı olmayan satır atlandı');

select results_eq(
  $$select registration_id, beneficial_orius, beneficial_swirskii, beneficial_aphidius,
           beneficial_persimilis, beneficial_persimilis_wait, beneficial_nesidiocoris
    from public.pesticide_cards order by registration_id$$,
  $$values (21, 'ok'::text, 'caution'::text, null::text, 'no'::text, 14.0::numeric(5,1), 'no'::text),
           (22, 'ok', 'ok', 'ok', 'caution', null, null),
           (23, null, null, null, null, null, null)$$,
  'Durumlar doğru; "Bilgi yok" boş; domates kartına yararlı yazılmaz');

select throws_ok(
  $$select private.pesticide_beneficial_apply((select c from t_csv), 10)$$,
  'P0001', null, 'Az eşleşme: hata verir, eski veri korunur');
select is((select beneficial_orius from public.pesticide_cards where registration_id = 21), 'ok',
  'Hata sonrası eski veri yerinde');

select throws_ok(
  $$select private.pesticide_beneficial_apply(E'ruhsat_id,bitki\n21,BİBER (Sera)\n', 1)$$,
  'P0001', null, 'Eksik sütun: hata verir');

select throws_ok(
  $$update public.pesticide_cards set beneficial_orius = 'belki' where registration_id = 21$$,
  '23514', null, 'Bilinmeyen durum kabul edilmez');
select throws_ok(
  $$update public.pesticide_cards set beneficial_orius_wait = 3 where registration_id = 22$$,
  '23514', null, 'Bekleme günü yalnız "Sıkılmaz" durumunda');

-- Çiftçi okur, yazamaz; fonksiyonları çalıştıramaz
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.pesticide_cards
  where crop_group = 'biber' and beneficial_orius = 'ok' and beneficial_swirskii = 'ok'), 1,
  'Çiftçi "sadece sıkılabilenler" süzgecini kullanabilir');
select throws_ok(
  $$update public.pesticide_cards set beneficial_orius = 'no'$$,
  '42501', null, 'Çiftçi yararlı böcek bilgisini değiştiremez');
select throws_ok(
  $$select private.pesticide_beneficial_apply('x', 1)$$,
  '42501', null, 'Çiftçi yükleme fonksiyonunu çalıştıramaz');
reset role;

select * from finish();
rollback;
