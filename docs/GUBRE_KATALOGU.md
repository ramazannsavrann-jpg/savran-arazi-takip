# Merkezi gübre kataloğu

Güncel hali: **2026-12-14, KARARLAR 66** (migration `katalog_kategorileri`). Yalnız **damla sulamada verilen** ürünler; katalog **markasız** (genel ad). Yönetici panelinden düzenlenebilir. Formüller N-P₂O₅-K₂O sırasıdır. Bayi listede olmayan ürünü kendisi ekler ("Kendim yazayım" / Diğer → Gübre kataloğu). Araştırma ve kaynaklar: `katalog-arastirma` dalı.

Ekranda kategoriler kapalı gelir, dokununca açılır. Arama bütün katalogda yapılır: ad, ikinci ad (arama adı), formül ve kategori adı; Türkçe karaktersiz.

| # | Kategori (kod) | Kalemler |
|---|---|---|
| 1 | NPK ve saf gübreler (`npk`) | 18-18-18, 19-19-19, 20-20-20, 20-10-20, 17-7-21, 16-8-24, 15-30-15, 30-10-10, 10-40-10, 10-52-10, 12-0-40, 15-15-15, 15-5-30 · MAP (12-61-0), MKP (0-52-34), Potasyum nitrat, Potasyum sülfat, Kalsiyum nitrat, Magnezyum nitrat, Magnezyum sülfat, Şeker gübre (Amonyum sülfat), Üre, Sıvı NPK (kova / jel), Silisyum |
| 2 | İz elementler (`micro`) | İz element (kombine), Şelatlı demir, Çinko, Çinko-Bor, Bor, Mangan, Bakır, Demir-Mangan-Çinko, Çinko-Mangan, Bakır-Mangan-Çinko, Çinko-Bor-Molibden, Bor-Demir-Çinko, Humatlı demir |
| 3 | Kalsiyum ve bor (`calcium_boron`) | Kalsiyum (sıvı), Yoğurt kalsiyum, Kalsiyum-Bor |
| 4 | Hümik-fülvik asit (`humic`) | Humik asit, Fulvik asit, Humik-fulvik asit, Potasyum humat |
| 5 | Amino asit ve deniz yosunu (`biostimulant`) | Amino asit, Amino asit (hayvansal), Amino asit (bitkisel), Deniz yosunu |
| 6 | Köklendirici (`rooting`) | Köklendirici (sıvı), Köklendirici (toz) |
| 7 | Durdurucu (`growth_stopper`) | Durdurucu |
| 8 | Tutum (`fruit_set`) | Çiçek-meyve tutumu, Sitokinin |
| 9 | pH düzenleyici (`ph`) | pH düzenleyici |
| 10 | Asitler (`acid`) | Karboksilik asit, Fosforik asit, Nitrik asit, Sülfürik asit |
| 11 | Tuzluluk giderici (`salinity`) | Tuzluluk giderici |
| 12 | Mikrobiyal gübre (`microbial`) | Mikrobiyal gübre |
| 13 | Sıvı potasyum (`potassium`) | Sıvı potasyum |
| 14 | Fosfor ve fosfit (`phosphorus`) | Fosfor, Fosfit |
| — | Diğer ürünler (`other`) | Yalnız bayinin sınıflamadığı ürünler; boşsa görünmez |

Magnezyum iz element değil, ikincil besin elementidir → NPK ve saf gübreler. Silisyum da NPK ve saf gübrelerde (Ramazan, 2026-12-14; eski `silicon` sunucuda `npk`'ya çevrilir). Kataloğa alınmayanlar: katı organik (damladan verilmez), kükürt, yaprak gübreleri, kova gübre kategorisi (ürünler içeriğine göre dağıtıldı), yararlı böcek (müşteri isterse).

## Veri modeli notu

Her ürün: `category`, `display_name`, `aliases[]` (arama için), `formula` (isteğe bağlı), `default_unit`, `is_active`. Plan kalemleri ürünü kopyalar (snapshot); katalog değişse de eski plan değişmez. Eski APK'ların gönderebileceği `single_nutrient` sunucuda `npk`'ya çevrilir.
