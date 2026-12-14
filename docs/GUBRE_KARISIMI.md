# Gübre Karışımı — kurallar ve kaynaklar

Bayi (Diğer → Gübre Karışımı), çiftçi (alt menü → Karışım) ve web (üst menü → Gübre Karışımı) aynı sabit veriyi gösterir:
`packages/shared/src/fertilizer-mix.ts`. Veritabanı yok; değişiklik = kod değişikliği + test.
Salt okunur. **Gübreleme planı yazma ekranına bağlı değildir** (Ramazan, 2026-12-13: "planlama yazmaya eklemeyelim, sonra düşünürüz").

## Neden
Kumluca'da çiftçiler gübreleri genelde **tek bidonda** karıştırıyor (Ramazan). Yoğun stok çözeltisinde bazı gübreler çöker,
damlatıcıları tıkar. Seyreltik sulama hattında buluşmaları sorun değildir (A/B bidon sistemi bunun içindir).

## Kurallar (kod: `fertMixCompat`)
| İkili | Sonuç | Gerekçe |
|---|---|---|
| Kalsiyum + fosfat (MAP, MKP, DAP, üre fosfat, fosforik asit, fosforlu NPK) | Koymayın | Kalsiyum fosfat çöker |
| Kalsiyum + sülfat (potasyum/magnezyum sülfat, şeker gübre, mikro element sülfatları, sülfürik asit) | Koymayın | Alçı (kalsiyum sülfat) çöker |
| Şelatsız mikro element sülfatı (demir/çinko/mangan/bakır) + fosfat | Koymayın | Metal fosfat çöker; şelatlısı kullanılır |
| Magnezyum + fosfat | Dikkat | pH 5'in altında karışabilir, değilse çöker |
| 12-0-40 + kalsiyum | Dikkat | Bazı türleri kükürt içerir; etikete bakılır |
| Humik, fulvik, amino asit, deniz yosunu + herhangi biri | Bilgi yok | Ürün etiketine bakılır |
| Diğer | Karışır | |

Kalsiyumlu: kalsiyum nitrat, KAN, sıvı kalsiyum. Magnezyumlu: magnezyum nitrat, magnezyum sülfat.
İki bidon: A = kalsiyumlular, magnezyum nitrat, şelatlı demir; B = fosfatlılar ve sülfatlılar; ikisine de: potasyum nitrat, üre, amonyum nitrat, potasyum klorür, nitrik asit, şelatlı mikro elementler, bor.
Katalogda olmayan yaygın gübreler de tabloda (KAN, DAP, üre fosfat, potasyum klorür, amonyum nitrat, demir/çinko/mangan/bakır sülfat, 13-40-13, 12-12-36). 2026-12-14'ten beri ekranda "katalogda yok" notu yazılmaz; başlıklar gübre kataloğuyla aynıdır (NPK ve saf gübreler, İz elementler, Asitler, Hümik-fülvik/amino asit/deniz yosunu). 19-19-19 kataloğa eklendi (KARARLAR 72).

## Kaynaklar (uygulamada firma adı yazılmaz: "gübre üreticilerinin ve üniversitelerin karışım tabloları")
- Haifa: tank karışım uyumu ve iki tank sistemi — https://www.haifa-group.com/he/node/4026 , https://www.haifa-group.com/how-prepare-fertilizer-solutions-two-tank-system
- Wageningen (A/B/C tank düzeni) — https://edepot.wur.nl/403801
- UC ANR, mikro sulama bakımı (gübre karışımı, kavanoz testi) — https://ucanr.edu/site/maintenance-microirrigation-systems/prevention-and-mitigation
- UF/IFAS HS1202 (kalsiyum nitrat + DAP tıkanma) — https://edis.ifas.ufl.edu/publication/HS1202
- Priva, stok tankları (alçı / kalsiyum fosfat) — https://support.priva.com/hc/en-us/articles/23685333148956-Why-should-I-use-stock-tanks
- Mikro element + fosfat çökmesi: patent örnekleri (çinko sülfat + potasyum fosfat beyaz çökelti), EP0771774
- Ankara Üniversitesi açık ders, gübrelerin karıştırılabilirlik çizelgesi — https://acikders.ankara.edu.tr/mod/resource/view.php?id=172664
