# BKÜ verisi ve bombus/yararlı böcek bekleme süreleri — devir notu

Bu klasör Savran Arazi Takip uygulamasına **henüz entegre edilmedi** (Ramazan'ın kararı: önce bağımsız veri). Dal: `bku-veri`.

## Neler var
| Dosya | Ne |
|---|---|
| `veri/bku_ham.json` | Bakanlık BKÜ sitesinden 12.12.2026'da çekilen ham veri (5.582 ruhsatlı ürün; bitki, zararlı/hastalık, hasat süresi, tavsiye durumu). Doz YOK. |
| `veri/bku_urun_bitki.csv/json` | Özet: ürün + etkili madde + bitki + hasat süresi (zararlıya göre farklıysa ayrı satır) |
| `veri/bku_urun_bitki_zararli.csv/json` | Ayrıntılı: ürün + bitki + zararlı/hastalık + hasat süresi |
| `donustur.py` | `python3 donustur.py veri/bku_ham.json veri/` → yukarıdaki tabloları yeniden üretir |
| `tarayici_cekim.js` | Tam çekim kodu. BKÜ sitesi **yurt dışı IP'ye cevap vermez**; Türkiye'deki bir Chrome'da bku.tarimorman.gov.tr sayfasında çalıştırılır (`bkuRun()`), kaldığı yerden devam eder. |
| `BULGULAR.md` | Sitenin JSON servisleri ve teknik notlar |
| `bombus/` | Domates için bombus bekleme süreleri (aşağıda) |

## Bombus (domates) — durum
- Kaynak önceliği: `agrobio.csv` (Agrobio TR broşürü, resimle doğrulandı) > `agrobio_es.csv` (agrobio.es veri tabanı) > `agropol.csv` (doğrulandı) > `arastirma.csv` (Koppert One, Ramazan'ın hesabıyla).
- `python3 bombus/eslestir.py veri/bku_urun_bitki.json` → `bombus/domates_bombus.csv`
- Kapsam: hastalık/zararlı/biyolojik ilaçlar (herbisit, fumigant, bitki gelişim düzenleyici, feromon kapsam dışı).
- 2.184 üründen 2.130'unda bilgi var; 54 ürün (22 madde) hiçbir kaynakta yok → `bombus/bilgi_bulunamayan.csv`. Ramazan: tedarikçiye sorulmayacak, eksik kalacak, uygulamada uyarı gösterilecek (`uyari` sütunu).
- Yasaklı madde kontrolü (`yasakli.csv`, Bakanlık 2026 Excel): Indoxacarb, Thiophanate-methyl kullanımı 31.12.2027'de biter; Iminoctadine çelişkili.

## Sıradaki adım (onaylandı mı: Ramazan "başla" demedi henüz)
Biber için yararlı böceklere etki: etki derecesi (IOBC 1–4) + kalıcılık (hafta → gün).
Önerilen böcekler: Orius laevigatus, Amblyseius swirskii, A. cucumeris, Phytoseiulus persimilis, Aphidius colemani, Eretmocerus mundus/eremicus.
Kaynaklar: agrobio.es side-effects sayfasındaki gömülü `efectos` listesi (tüm organizmalar; idenfermedad = organizma kodu, `estado` = gün/hafta, `nota` = işaret) ve Koppert One (koppert.one/apps/protect/side-effects; Ramazan'ın Chrome'unda giriş açık).
