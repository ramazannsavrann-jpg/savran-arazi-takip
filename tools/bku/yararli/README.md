# Yararlı böcekler (biber fazı hazırlığı) — 2026-12-12

## Dosyalar
- `bme_ozet.csv`: BKÜ "Biyolojik Mücadele Etmeni Ruhsat" listesinden (Details/1..168 tarandı, 62 kayıt, hepsi RUHSATLI) türe göre özet.
  Kaynak: bku.tarimorman.gov.tr/BiyolojikMucadeleEtmeniRuhsat/Details/{id}. Tam liste (ürün adı, firma, tavsiye) henüz dosyaya alınmadı.
- `agrobio_es_yararli.csv`: agrobio.es yan etki tablosu (`var efectos`), 106 etkili madde × 10 yararlı.
  `*_kategori` = IOBC sınıfı 1–4 (1 zararsız <%25, 2 az zararlı %25–50, 3 orta %51–75, 4 zararlı >%75 ölüm/etki).
  `*_kalicilik_hafta` = Agrobio lejandına göre kalıcılık (hafta; yararlıyı salmadan önce beklenecek süre). Boş = bilgi yok.
  Not: Liste eski; spirotetramat (Movento), flonicamid gibi yeni maddeler YOK.

## Bulgular
- IOBC 1–4 zararlılık sınıfı doğrulandı (Sterk vd., Biobest/Koppert lejantları).
- A–D kalıcılık sınıfı (A <5 gün, B 5–15, C 16–30, D >30 gün) kaynaktan DOĞRULANAMADI → kullanılmadı.
- Movento (spirotetramat): Hort Innovation 2020 rehberi: uğur böceği, Encarsia, Aphidius, Orius, Chrysoperla için zararsız;
  avcı akarlar (N. californicus, P. persimilis) için zararlı. Yani "tamamen zararsız" değil, yararlıya göre değişir.
- "Az sayıda ilaç zararsız" iddiası: Agrobio ES'de 106 maddeden yararlıya göre 36–58'i sınıf 1 (zararsız).
  Asıl zararlılar piretroitler, organofosfatlar, neonikotinoitler (çoğu sınıf 4, 4–12 hafta kalıcı).

## Sıradaki
1. Biber ruhsatlı ürünleri BKÜ verisinden çıkar, etkili maddeyi bu tabloyla eşle.
2. Eksik maddeler (spirotetramat vb.) için Koppert One'da Orius/Swirskii/Persimilis/Aphidius seçerek bak.

## 2026-12-12 22:59 durum (biber)
- `eslestir_biber.py` → `biber_yararli.csv` + `biber_yararli_ozet.json`: 1.115 biber ürün-bitki kaydı, 460'ında en az bir yararlı için bilgi var (yalnız Agrobio ES).
- Ek veri için `arastirma_yararli.csv` (sütunlar: etkili_madde, yararli, sinif, kalicilik_hafta, kaynak) eklenince script onu da okur. `yararli` değerleri: Orius_laevigatus, A_swirskii, Phytoseiulus_persimilis, Aphidius_colemani, Nesidiocoris_tenuis.
- Bulunan açık kaynak: Hort Innovation 2020 "Cucurbits and fruiting vegetables – pesticide effects on beneficials"
  (https://ausveg.com.au/app/uploads/2020/10/Cucurbits-and-fruiting-veg-guide-2.pdf). Laboratuvar ölüm oranı ölçeği 0–100%.
  IOBC laboratuvar sınıfına çevrilir: <%30 → 1, %30–79 → 2, %80–99 → 3, ≥%99 → 4. Kalıcılık (gün) vermez.
  Türler: Orius tantillus (Orius verisi olarak, notla), Aphidius colemani, Phytoseiulus persimilis, N. californicus, Encarsia. Swirskii ve Nesidiocoris YOK.
  Harfler grafikte üçgen konumuyla verilir; pdftotext -bbox ile x konumu → yüzde: (x_merkez − x(0%)) / (x(100%) − x(0%)). Aynı türe iki değer varsa kötü olanı alınır.
