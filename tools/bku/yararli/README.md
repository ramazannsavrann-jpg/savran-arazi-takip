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

## 2026-12-12 23:50 durum (biber, ek kaynaklar)
Kapsam (1.115 biber ürün-bitki kaydı, en az bir yararlı için bilgi):
- Önce: 460 (yalnız Agrobio ES)
- Repodaki veriyle (Agrobio + Hort 2020 + 2 makale): **816**, eksik 299
- Koppert One dahil (şu anki `biber_yararli.csv`): **981**, eksik 134

### `arastirma_yararli.csv` (repoda, 116 madde-yararlı satırı)
- **Hort Innovation 2020** "Cucurbits and fruiting vegetables – a guide to pesticide effects on beneficials" (sayfa 4–7, ilaç adına göre liste; 8+ ticari isme göre tekrar, alınmadı).
  - Rehberin adresi bu çalışma ortamından indirilemedi (ağ izni yok). pdftotext yerine: sayfa, tarayıcıda 90° döndürülüp tam sayfa görüntülendi, PNG ekran görüntüsünde çubuk ve üçgenler piksel olarak ölçüldü (`hort2020_olcum/olc.py`, kutu oklar `box.py`). Harfler her satırda görüntüden okundu ve otomatik bulunan uç noktalarıyla sayıca eşleşmesi kontrol edildi (`build.py`, `assert`).
  - Ölçek: başlıktaki "0%" etiketinin başı = %0, "100%" etiketinin sonu = %100 (çubuk kenarıyla 0,5 puan içinde aynı; "30%" etiketi bu ölçekte %29,96). Başlığı olmayan sayfada önceki başlık kullanıldı (s.5 ve s.6 insektisit → s.4; s.7 → s.6 fungisit).
  - Sınıf: <%30 → 1, %30–79 → 2, %80–98 → 3, ≥%99 → 4. Aynı türe iki değer → kötü olan.
  - Ham ölçümler: `hort2020_konumlar.csv` (yuzde = etiket ölçeği, cubuk_kenari_yuzde = çubuk kenarı ölçeği).
  - Sınırda (iki ölçek farklı sınıf veriyor): Imidacloprid Aphidius %80,0 / %79,5; Metalaxyl Persimilis %80,0 / %79,3 → etiket ölçeğiyle 3 alındı.
  - Not: Sağ kenardaki üçgen çizim gereği %98'i geçemiyor (Abamectin Aphidius %97,9 → 3). 4 yalnız kutu oklarında (Bifenthrin, Chlorpyrifos "All").
  - "Metalaxyl /Ridomil Gold" kaynakta "Metalaxyl" yazdığı için Metalaxyl olarak girildi (Metalaxyl-M'e uygulanmadı).
- **Dáder vd. 2019**, Insect Science, doi:10.1111/1744-7917.12723 — ticari biber (A. swirskii) ve domates (N. tenuis) seraları, IOBC alan sınıfı (1 <%25, 2 %25–50, 3 %51–75, 4 >%75). Tablo 5.
- **Ziaei Madbouni vd. 2017**, PLoS ONE, doi:10.1371/journal.pone.0187439 — N. tenuis, laboratuvar, kuru kalıntı; metinde "harmless" yazan 9 madde → 1. Cypermethrin (sınıf metinde tutarsız) alınmadı.
- Uyarı: Hort ve Ziaei laboratuvar ölçeği (<%30 = 1), Dader ve Koppert alan/yarı-alan ölçeği (<%25 = 1). İkisi aynı sütunda.

### Koppert One (`arastirma_yararli_koppert.csv`, 2026-12-12 Ramazan'ın kararıyla repoya eklendi)
- Ramazan'ın hesabıyla Yan Etkiler ekranından okundu (Thripor-L, Swirski Mite, Spidex, Aphipar, Nesibug × 48 etkili madde). Ölçek 1 <%25, 2 %25–50, 3 %50–75, 4 >%75; "azim/persistence" hafta.
- Bir madde için tüm yaşam evreleri ve uygulama şekilleri (sprey, damla) içinden en kötü sınıf; kalıcılıkta aralığın üst değeri ("<1" → 1, "4–12" → 12, ">4" → 4).
- Koppert One'ın yasal notu içeriğin Koppert'in mülkü olduğunu söylüyor; repo herkese açık. Ramazan repoya eklenmesine karar verdi (2026-12-12 23:36).
- `biber_yararli.csv` artık Koppert dahil üretiliyor (981 / 1.115).

### Hâlâ hiç bilgisi olmayan maddeler (Koppert dahil, satır sayısı)
metalaxyl-M 275, hymexazol 135, fosthiazate 60, metrafenone 55, ametoctradin 40, fluazinam 15, fluxapyroxad 10, penthiopyrad 5; biyolojik/doğal ürünler (Bacillus, Trichoderma, Burkholderia, Pythium, Paecilomyces, COS-OGA, çay ağacı yağı, neem yağı, mineral yağ, fosforöz asit, Reynoutria, terpenoid QRD 460, p-anisaldehit) ve gamma-cyhalothrin birer ürün.
Koppert'siz eksikler ayrıca: fludioxonil, fluopyram, boscalid, methoxyfenozide, pyraclostrobin, spiromesifen, imazalil, fenhexamid, pyridalyl, flutriafol, iminoctadine, portakal yağı, pyrethrin, isopyrazam, acequinocyl, cyprodinil, flupyradifurone.

## 2026-12-13 00:10 Kontrol + sezon ayrımı
- Duet'in Hort 2020 ölçümleri bağımsız yöntemle (pdftotext -bbox) kontrol edildi: 49 ölçümün hepsi ±1 puan içinde, sınıflar aynı (Indoxacarb–Orius %79,5 sınırda, 2 kaldı).
- `sezon_biber.py` → `biber_sezon.csv`: yararlı salındıktan sonra sezon içinde ilaç durumu (her tür ayrı + genel).
  Sınıf 1 = Sıkılabilir, 2 = Dikkatli (az zararlı), 3–4 = Sıkılmaz, bilgi yok = Bilgi yok.
  `genel_biber_serasi` = Orius ve Swirskii'den kötü olanı (ikisinden biri biliniyorsa "Tek türün bilgisi var" notu).
  `*_bekleme_gun` = sıkılmaz ilaç kullanıldıysa yararlıyı salmadan önce beklenecek gün (kaynakta kalıcılık varsa).
- Not: Koppert'te bir madde için bütün evrelerin en kötüsü alındığı için bazı maddeler (ör. Methoxyfenozide–Orius 4) beklenenden sert çıkabilir.

## 2026-12-13 00:15 Tüm sebzeler (uygulamadaki bitki seçimleri)
- Biber'e özel scriptler genelleştirildi: `eslestir_sebze.py` → `sebze_yararli.csv`, `sezon_sebze.py` → `sebze_sezon.csv` (+ `_ozet.json`). Eski `biber_*` dosyaları kaldırıldı (biber sonuçları aynı, yeni dosyalarda `grup=Biber`).
- Gruplar (uygulamadaki seçimler): Biber (BİBER*), Domates (DOMATES*), Salatalık (BKÜ'de HIYAR*), Patlıcan (PATLICAN*), Kabak (KABAK*). Depolanmış ürün kayıtları hariç. "Tümü" = hepsi.
- `genel` sütunu: domateste Nesidiocoris; biber/salatalık/patlıcan/kabakta Orius + Swirskii (kötü olanı). `genel_turler` sütununda yazar.
- Genel durum (ürün-bitki kaydı): Biber 307/293/360/155 · Domates 718/285/422/1.147 · Salatalık 413/268/316/288 · Patlıcan 224/177/272/96 · Kabak 101/68/59/36 (Sıkılabilir/Dikkatli/Sıkılmaz/Bilgi yok).
- Domateste "Bilgi yok" yüksek: Nesidiocoris verisi az. Sıradaki araştırma (en çok eksik): cymoxanil (tek başına), metalaxyl-M, hymexazol, bakırlar, metrafenone, famoxadone, fosforöz asit, fosthiazate, fluazinam, ametoctradin, esfenvalerate, cyflumetofen, tau-fluvalinate.
- (2026-12-13 00:10) Ramazan: sezon ayrımı şimdilik **yalnız biber** (Kumluca'da yararlı sadece bibere salınıyor). `sezon_sebze.py` → `biber_sezon.csv` (GOSTER = {"Biber"}). `sebze_yararli.csv` (5 sebze, ham etki verisi) araştırma için duruyor.

## 2026-12-13 — `biber_yararli.csv` (devir notu İŞ 2 biçiminde)
- `eslestir_biber.py` → `biber_yararli.csv` + `biber_yararli_ozet.json`. Ürün (ruhsat) başına 5 satır: Orius laevigatus, A. swirskii, P. persimilis, Aphidius colemani, Nesidiocoris tenuis.
- Sütunlar: ticari_urun, etkili_madde, yararli_tur, zarar_sinifi (1–4), bekleme_gun (kalıcılık hafta × 7), uyari; ek olarak ruhsat_id, ilac_turu, kaynak.
- Kapsam: `bku_urun_bitki_zararli.csv` içinde BİBER* kayıtlı 1.121 ürün; herbisit (14) ve toprak fumiganti (9) hariç, rodentisit ve kullanımı bitmiş madde yok → 1.098 ürün. Bitki gelişim düzenleyici (82) ve feromon/tuzak (4) devir notu dışlamadığı için dahil (hepsi "Bilgi bulunamadı").
- `sebze_yararli.csv`'den farkı: kaynaklar farklı sınıf verdiğinde Agrobio önceliği yerine **en sert sınıf**, kalıcılıkta en uzun hafta alınır; uyarıya "Kaynaklar farklı sınıf veriyor; en sert olan alındı." yazılır (900 satır). Bu yüzden 283 ürün-yararlı satırının sınıfı yükseldi (çoğu 3→4). `sebze_yararli.csv` ve `biber_sezon.csv` eski kuralla duruyor.
- Sonuç (ürün): en az bir yararlı için bilgili 900, beşinde de bilgili 636, hiç bilgisi yok 198 (106 ilaç, 82 gelişim düzenleyici, 6 biyolojik, 4 feromon/tuzak). Ürün×yararlı satırı 5.490: bilgili 4.016, boş 1.474.
- Yeni kaynak denemesi (2026-12-13): Chrome bağlı değildi, Koppert One okunamadı. BioBee 2024 yararlı listeleri (Persimilis, Aphidius, Swirski PDF'leri) bulundu; metin çıkarımında sayıların hangi sütuna (doğrudan/dolaylı püskürtme, kalıcılık gün) ait olduğu belirsiz ve PDF bu ortamdan indirilemedi → **kullanılmadı**. Ölçekleri de IOBC'den farklı (2: %25–60, 3: %60–98, 4: %98–100).
- En çok eksik kalan maddeler (satır): gibberellik asit, metalaxyl-M, fludioxonil, hymexazol, boscalid, nitrofenolatlar, pyraclostrobin, fluopyram, pyrimethanil, fosthiazate, metrafenone, ametoctradin.
