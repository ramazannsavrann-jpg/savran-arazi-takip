# Build 10 — yapılacaklar listesi

Ramazan "başla" deyince yapılacak. Bu bir **mağaza sürümüdür** (yeni yerel modül var): App Store ve Google Play'e yeni sürüm olarak gönderilir, OTA ile gitmez. Hedef: Ocak başı.

Ayrıntılı kararlar için önce `docs/KARARLAR.md` madde 82, 89 ve 90'ı oku. Bu liste onların özetidir; çelişki olursa KARARLAR geçerlidir.

## 1. Mağaza içi abonelik (ödeme modülü) — KARARLAR 90

- Kendi sistemimiz: uygulamada `expo-iap`; doğrulama Supabase'de (Apple App Store Server API + Google Play Developer API, yenileme/iptal bildirimleri sunucuya). RevenueCat vb. dış servis **yok**.
- Sonuç `dealer_subscriptions`'a yazılır. Bayi hangi mağazadan öderse ödesin iPhone, Android ve web'de aktif.
- Otomatik yenilenen 3 paket: aylık 1.200 TL, 6 aylık 6.600 TL ("%8 indirimli"), yıllık 12.000 TL ("2 ay bedava"). Fiyatı kod değil mağaza gösterir.
- Diğer → **Abonelik** ekranı: durum, 3 paket, "Satın alımları geri yükle", Gizlilik, Koşullar.
- Abonelik yokken yazma düğmesine (Yeni plan, Çiftçi ekle, Ziyaret…) basınca doğrudan abonelik ekranı açılır; ödeme bitince kaldığı yere döner.
- Şerit: 26 Ocak–2 Şubat sarı "3 Şubat'tan itibaren abonelik gerekecek · Abone ol"; süre bitince kırmızı "Aboneliğiniz bitti. Kayıtlarınızı görebilirsiniz · Abone ol".
- Satın almayı yalnız **Bayi Sahibi** yapar; çalışan "Aboneliği bayi sahibiniz yenileyebilir" görür.
- Çiftçi hiçbir abonelik öğesi görmez (çiftçiler şimdilik ücretsiz; "her zaman ücretsiz" yazılmaz).
- Web'de satış yok: yalnız durum + "uygulamadan abone olun".
- Ödeme zamanı sunucuda ülkeye göre: Türkiye **3 Şubat 2027**; yurt dışı onaydan 7 gün sonra.
- **Türkiye'de de 3 Şubat 2027'den sonra yeni üye olan bayilere 1 hafta ücretsiz kullanım** (kartsız, yurt dışındaki gibi); sonra devam etmek isterse abone olur.
- Sistem yöneticisi panelden bayiye ücretsiz abonelik tanımlayabilmeye devam eder (yakınlar için).

## 2. Web panel abonelik fiyatı

- Web paneldeki abonelik fiyatı **1.200 TL** yapılacak.

## 3. Yardım bölümü

- Yalnız menüde: bayide sol menü, çiftçide Profil. Ekranlarda "?" düğmesi yok.
- En üstte "En çok sorulanlar". Bayide ilk sorular: "Çiftçi nasıl eklerim / bağlarım?" ve "Çalışan nasıl eklerim?".
- Sonra menü menü sorular ve cevaplar.
- Destek iletişimi yalnız e-posta: info@aisaasavran.com

## 4. iPhone'da QR uygulamayı doğrudan açsın (Universal Links)

- Şu an iPhone'da QR → arazi.aisaasavran.com/baglan sayfası → "Uygulamada aç" düğmesi ile açılıyor. Android'de PR 110 ile doğrudan açılıyor.
- iPhone için Associated Domains (Universal Links) eklenecek: `applinks:arazi.aisaasavran.com` ve sitede `apple-app-site-association` dosyası. Uygulama yüklü değilse sayfadaki App Store bağlantısı kalır.

## Ramazan'ın kendisinin yapması gerekenler (Mac başında)

- App Store Connect: "Paid Apps" sözleşmesi, banka ve vergi bilgileri, In-App Purchase anahtarı.
- Google Play: ödeme profili ve servis hesabı.
- Vergi kaydı için muhasebeci (3 Şubat'tan önce).

## Bu sürüme GİRMEYECEKLER

- Yurt dışı B fazı (7 dil ekranları, ülke alanı, yurt dışı ayarları) — ayrı mağaza güncellemesi (1.1).
- Android harita yenileme ve Android bildirim kaydı sorunu — kapalı test bitince Android güncellemesiyle.
