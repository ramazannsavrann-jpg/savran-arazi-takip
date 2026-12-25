# İlaç Bilgisi — veri ve 3 aylık güncelleme

Bayi (Diğer → İlaç Bilgisi), çiftçi (alt menü → İlaç Bilgisi) ve web (üst menü → İlaç Bilgisi) aynı ortak veriyi okur.
Salt okunur: kimse uygulamadan değiştiremez. Doz ve ruhsat durumu gösterilmez; bombus bilgisinin kaynağı (firma adı) yazılmaz.

## Veri
- `public.pesticide_cards`: ürün × bitki başına bir kart (Bakanlık BKÜ: ticari isim, etkili madde, bitki, zararlılar,
  hasat arası süre) + yalnız domates kartlarında bombus (`remove` kovanı çıkar, `close` kovanı kapalı tut,
  `compatible` uyumlu, `wait` bekle, `warning` uyarı metni aynen).
- `public.pesticide_dataset`: tek satır, verinin Bakanlık sitesinden çekildiği gün (kaynak satırındaki tarih).
- Kaynak dosyalar `bku-veri` dalında: `tools/bku/veri/bku_urun_bitki_zararli.json`, `tools/bku/bombus/domates_bombus.csv`,
  tarih `tools/bku/veri/rapor.json` → `cekim_tarihi`. `kaynak`/`kaynak_ayrinti` sütunları (firma adları) yüklenmez.
- Arama anahtarı `search_text` tetikleyiciyle yazılır (`private.pesticide_search_key`): ticari isim + etkili madde +
  zararlı/hastalık adları (ayrı, bitişik, yalın yazılış). Yüklemede ayrıca bir şey yapmak gerekmez.

## Yararlı böcek (yalnız biber, 2026-12-13)
- `pesticide_cards.beneficial_<tür>` (orius, swirskii, persimilis, aphidius, nesidiocoris): `ok` sıkılabilir,
  `caution` dikkatli, `no` sıkılmaz, boş = bilgi yok; `beneficial_<tür>_wait` = sıkılmaz ilaç kullanıldıysa yararlıyı
  salmadan önce beklenecek gün. Yalnız biber kartlarında gösterilir (Kumluca'da yararlı böcek bibere salınıyor).
- Kaynak: `bku-veri` dalı `tools/bku/yararli/biber_sezon.csv` (yöntem: `tools/bku/yararli/README.md`). Kaynak adı gösterilmez.
- Yalnız bu veriyi yenilemek: `select private.pesticide_beneficial_load_from_github('bku-veri');`
  (500'den az satır kartla eşleşirse hata verir, eski veri kalır). Tam yükleme (aşağıda) bunu da yapar.

## Güncelleme (3 ayda bir)
1. Bakanlık BKÜ verisini yeniden çek ve `tools/bku/donustur.py` + `tools/bku/bombus/eslestir.py` ile dosyaları üret
   (`tools/bku/README.md`, `bku-veri` dalı). Dosyaları `bku-veri` dalına commit/push et.
2. Supabase SQL düzenleyicisinde (veritabanı sahibi rolüyle):
   ```sql
   set statement_timeout = '10min';
   select private.pesticide_load_from_github('bku-veri');
   ```
3. Dönen sayıları kontrol et (`cards`, `bumblebee`, `source_date`).

## Güvenlik
- Yükleme tek işlemdir. Dosya açılamazsa (HTTP 200 değilse), başlık bozuksa, 1.000'den az kart çıkarsa veya kart/bombus
  sayısı mevcut verinin %80'inin altına düşerse hata verir ve eski veri olduğu gibi kalır.
- Bilerek küçülen bir veri için: `select private.pesticide_load_from_github('bku-veri', null, true);`
- Yükleme fonksiyonları `private` şemasındadır; uygulama kullanıcıları (anon, authenticated) çalıştıramaz.
