# Tasarım önerileri (2026-12-23)

**Durum:** Öneri. Uygulamaya eklenmedi, gerçek telefonda denenmedi. Uygulama kodu bu dalda değişmedi.

Ramazan'ın kararı: **üst kısım A**, yani şimdiki gibi açık renk. Lacivert ve sera resimli üst kısım alınmadı. Harita
bu öneride yok; KARARLAR 112'deki hâliyle (yuvarlakta yalnız gün sayısı) kalır.

Örneklerdeki kişi ve bayi adları uydurmadır.

## Dosyalar

| Dosya                                       | Ne                                                        |
| ------------------------------------------- | --------------------------------------------------------- |
| `ekranlar/ana-sayfa.png`, `.html`           | Bayi ana sayfası (Gübreleme Planlaması)                   |
| `ekranlar/ziyaret.png`, `.html`             | Ziyaret                                                   |
| `ekranlar/gubreleme-plani.png`, `.html`     | Gübreleme planı (bayi görünümü)                           |
| `ekranlar/ciftci-planlarim.png`, `.html`    | Çiftçi, Planlarım                                         |
| `urunler/*.svg`                             | Ürün resimleri, 64×64 `viewBox`                           |

Resimler 402×874 noktalık ekranın 3 katıdır (1206×2622). Tam ölçü, boşluk ve renk için `.html` dosyalarına bakın;
tarayıcıda açılır, stiller satır içindedir. Yazı tipleri Google Fonts'tan gelir, internet gerekir.

## Ürün resimleri

| Ürün       | Dosya          | Kutu zemini |
| ---------- | -------------- | ----------- |
| Domates    | `domates.svg`  | `#FFDCD3`   |
| Biber      | `biber.svg`    | `#E9F5C9`   |
| Hıyar      | `hiyar.svg`    | `#D3EEDA`   |
| Patlıcan   | `patlican.svg` | `#E6DAF6`   |
| Kabak      | `kabak.svg`    | `#EEF5D3`   |
| Fasulye    | `fasulye.svg`  | `#DDF3D6`   |
| Diğer      | `diger.svg`    | `#D8EFDC`   |

- Adlar `CROP_SUGGESTIONS` (`packages/shared/src/field.ts`) ile aynı sıradadır. Listede olmayan ya da boş ürün `diger.svg`.
- Arazide birden çok ürün varsa (`splitCrops`) ilk ürünün resmi ve sağ altta lacivert "+1", "+2" görünür. Yazıda bütün
  ürünler yazar. Örnek: ana sayfada Ayşe Arslan.
- Resim hep yazıyla birlikte kullanılır; ürün adı yalnız resimle anlatılmaz.
- Dosyalarda yalnız `path`, `circle`, `ellipse`, `rect`, `g` ve renk geçişi var. `react-native-svg` ile denenmedi.

## Ekran kuralları

**Ana sayfa**

- Tek kutuda bugünün sayıları (yazılan, gönderilen, bekleyen) ve altında "Bugün kim kaç plan yazdı". Bekleyen 0 ise sarı
  zemin olmaz.
- Çalışan satırı: ad, yazdığı ürünlerin resimleri (en çok 3 farklı ürün), büyük rakamla plan sayısı. Dokununca bugünkü gibi o
  kişinin planları açılır.
- Öneri, henüz çizilmedi: 3'ten çok çalışan varsa ilk 3 kişi ve "Hepsini gör".
- Arama kutusu "Ara" düğmesi oldu; basınca arama alanı açılır.
- Listenin altındaki çiftçi, uygulamada ve gidilmeyen sayıları kalır; çizimde ekranın altında kaldığı için görünmez.

**Ziyaret**

- Solda büyük gün sayısı, zemini harita durum rengi. Renkler ve gün sınırları bayinin harita ayarından gelir; çizimdeki
  sarı ve kırmızı uygulamadakinden biraz farklıdır, uygulamadaki geçerlidir.
- İki bölüm: "Önce bunlara gidin" (hiç gidilmeyen, uzun süredir gidilmeyen, sınırı aşan) ve "Yeni gidilenler".

**Gübreleme planı**

- Büyük başlık çiftçinin adı. Sulamalar düz bir çizgiyle bağlı; çizgide süs dal yok. Sulama renkleri `stageColors`.
- Not, son sulamanın altında sarı kutuda. Not yoksa kutu da yok.
- "WhatsApp ile Paylaş" ve "Düzenle" altta sabit. Çiftçiye gönder, kopyala, iptal ve sürümler sayfanın devamında kalır.
- Plan ekrana sığmazsa bugünkü "… sulama var, aşağı kaydırın" uyarısı kalır.

**Çiftçi, Planlarım**

- En yeni plan açık gelir, "Planı aç" düğmesi yok. Diğer araziler kapalı satır; "Aç" ile yerinde açılır.
- Tek arazisi olan çiftçide kapalı satır görünmez.
- Planın eski sürümleri, "Güncellendi" yazısı, "Eski planlar" ve "İptal Edilenler" bağlantıları kaybolmaz.

## Yazı ve renk

- Başlıklar ve büyük rakamlar: Sofia Sans Semi Condensed 800. Diğer yazılar: Inter 500, 600, 700.
- Yeni yazı tipi yeni bir paket demektir (`@expo-google-fonts/sofia-sans-semi-condensed`). `package.json` değişince otomatik
  güncelleme yayınlanmaz, yeni mağaza derlemesi gerekir (`guncelleme.yml`). İstenmezse başlıklar Inter 800 ile yapılabilir;
  dar yazı olmadığı için uzun başlıklar yeniden ölçülmeli.

| Rol                          | Renk                                     |
| ---------------------------- | ---------------------------------------- |
| Sayfa zemini                 | `#EEF3F7`                                |
| Kart ve kart çizgisi         | `#FFFFFF`, `#D3DEE8`, iç çizgi `#E2E9EF` |
| Başlık, ana yazı             | `#102A43`, `#0F172A`                     |
| İkincil yazı                 | `#4A5A6C`, koyusu `#33475B`              |
| Bekleyen                     | zemin `#FFC24B`, yazı `#3A2400`          |
| Taslak satırı                | zemin `#FFF5DC`, yazı `#8A4B00`          |
| Not kutusu                   | zemin `#FFF5DC`, çizgi `#F0D9A0`         |
| Gönderildi, paylaşıldı yazısı | `#1158B3`                               |

## Uygulamadan önce bakılacaklar

- Yazı boyutu "Büyük" ve "Çok büyük" iken dar telefonlarda satırlar.
- Uzun ad, uzun arazi adı ve 7 dil. Yeni metinler `packages/i18n` içinde 7 dile eklenir: "Bugün kim kaç plan yazdı",
  "Önce bunlara gidin", "Yeni gidilenler", "Ara", "Aç".
- Web sitesindeki bayi ve çiftçi görünümleri (KARARLAR 72: ilgili bütün yerler birlikte).
- Tasarım değişirse 7 dildeki mağaza görüntüleri yeniden çekilir.
