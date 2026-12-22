# Build 10 — yapılacaklar listesi

Ramazan "başla" deyince yapılacak. Bu bir **mağaza sürümüdür** (yeni yerel modül var): App Store ve Google Play'e yeni sürüm olarak gönderilir, OTA ile gitmez. Hedef: Ocak başı.

> **2026-12-22 (KARARLAR 101):** tek büyük sürüm. 7 dil, ülke alanı ve yurt dışı ayarları da bu sürüme alındı. Türkiye'de deneme
> **bütün kullanıcılara** 1 hafta: mevcut bayiler 10 Şubat'tan itibaren, sonradan kaydolanlar kayıttan 7 gün sonra abone olur.
> Aşağıda bununla çelişen eski tarih olursa KARARLAR 101 geçerlidir. Hedef: ocak ortasında Apple'a göndermek.

> **Çalışma dalı: `build10`.** main'e ancak sürüm hazır olunca birleşir (main'e giden kod otomatik güncellemeyle hemen
> telefonlara gider). Migration'lar da canlıya o zaman uygulanır. Durum: [x] ülke + 1 hafta deneme kuralı (sunucu); [x] abonelik ekranı ve mağaza doğrulaması; [x] ülke seçimi (KARARLAR 104); [x] Ortak (103). [x] 7 dil (105). [x] bildirim ve kod e-postası dili (**canlıda e-posta şablonu ve konusu Supabase ayarlarına ayrıca yazılacak**: `supabase/templates`, `config.jsonc`); [x] saat dilimi (106); [x] dekar/hektar/akre (107). [x] ülkeye göre sponsor ve Yardım'da İlaç bölümü (108). Yurt dışı ayarları bitti; ABD'de lb (109).

Ayrıntılı kararlar için önce `docs/KARARLAR.md` madde 82, 89 ve 90'ı oku. Bu liste onların özetidir; çelişki olursa KARARLAR geçerlidir.

## 1. Mağaza içi abonelik (ödeme modülü) — KARARLAR 90

- Kendi sistemimiz: uygulamada `expo-iap`; doğrulama Supabase'de (Apple App Store Server API + Google Play Developer API, yenileme/iptal bildirimleri sunucuya). RevenueCat vb. dış servis **yok**.
- Sonuç `dealer_subscriptions`'a yazılır. Bayi hangi mağazadan öderse ödesin iPhone, Android ve web'de aktif.
- Otomatik yenilenen 3 paket: aylık 1.200 TL, 6 aylık 6.600 TL ("%8 indirimli"), yıllık 12.000 TL ("2 ay bedava"). Fiyatı kod değil mağaza gösterir.
- Diğer → **Abonelik** ekranı: durum, 3 paket, "Satın alımları geri yükle", Gizlilik, Koşullar.
- Abonelik yokken yazma düğmesine (Yeni plan, Çiftçi ekle, Ziyaret…) basınca doğrudan abonelik ekranı açılır; ödeme bitince kaldığı yere döner.
- Şerit: 26 Ocak–2 Şubat sarı "3 Şubat'tan itibaren abonelik gerekecek · Abone ol"; süre bitince kırmızı "Aboneliğiniz bitti. Kayıtlarınızı görebilirsiniz · Abone ol".
- Satın almayı **Bayi Sahibi ve Ortak** yapar (madde 9); çalışan "Aboneliği bayi sahibiniz yenileyebilir" görür.
- Çiftçi hiçbir abonelik öğesi görmez (çiftçiler şimdilik ücretsiz; "her zaman ücretsiz" yazılmaz).
- Web'de satış yok: yalnız durum + "uygulamadan abone olun".
- Ödeme zamanı sunucuda ülkeye göre: Türkiye **3 Şubat 2027**; yurt dışı onaydan 7 gün sonra.
- **Türkiye'de de 3 Şubat 2027'den sonra yeni üye olan bayilere 1 hafta ücretsiz kullanım** (kartsız, yurt dışındaki gibi); sonra devam etmek isterse abone olur.
- Sistem yöneticisi panelden bayiye ücretsiz abonelik tanımlayabilmeye devam eder (yakınlar için).

**Kod hazır (2026-12-22; `supabase/functions/abonelik`, `lib/store.ts`). Mağaza açılmadan önce kalanlar:**

- [x] App Store Connect'te 3 ürün (2026-12-22, taslak; incelemeye gönderilmedi): grup "Savran Arazi Takip Bayi" 22741190.
      Türkiye 1.199,99 / 6.599,99 / 11.999,99 TL; ABD 20,99 / 115,99 / 209,99 USD; diğer ülkeler Apple'ın karşılığı, 175 ülke.
      Çoklu koltuk kapalı. 6 dilde ad/açıklama hazır (`magaza-metinleri.json`), girilmedi. Kalan: inceleme görseli (TestFlight'tan).
- [ ] Play Console'da 3 ürün (kapalı test bittikten sonra, ~31 Aralık).
- [x] Supabase sırrı `APPLE_IAP_KEY` (Ramazan girdi; Apple anahtarı kabul etti). Kimlikler kodda, sır değil.
- [ ] Supabase sırrı `GOOGLE_PLAY_SERVICE_ACCOUNT` (kapalı testten sonra).
- [x] İşlev yayında; Apple bildirim adresi (gerçek ve deneme) `…/functions/v1/abonelik/apple`.
- [x] Build 10'un 7 migration'ı canlıda (2026-12-23).
- [x] **Apple bağlantısını kaldırma (KARARLAR 111):** sır `APPLE_SIGNIN_KEY` girildi, Apple anahtarı (HC3S6L299Y) kabul etti, `hesap-sil` yayında (v3). TestFlight'ta denendi (2026-12-23): hesap silindi, Apple bağlantısı kalktı.
- [ ] Google bildirim adresi `…/abonelik/google` (Pub/Sub push).
- [ ] TestFlight'ta gerçek deneme: [x] satın al (2026-12-23, `apple-bayi` hesabı, aylık; Apple bildirimi ve sunucu kaydı doğru); [x] geri yükle (2026-12-23); iptal: Mac'te App Store başka hesapla açık olduğundan mağaza sayfasında denenemedi, otomatik testle doğrulandı; kalan yenileme (24 Aralık 01:42). **Yenileme bildirimi örnek bayiye aboneliği yeniden yazar; Apple inceleyicisi satın alma düğmelerini görsün diye göndermeden önce kayıt örnek bayiden ayrılacak.** Bitince deneme kaydı `store_subscriptions` ve `dealer_subscriptions`tan silinecek (yalnız Deneme Tarım).
- [ ] **Metinler onaylandı (Ramazan, 2026-12-22) ve 6 dile çevrildi;** build 10 ile yayına çıkar, tarih o gün güncellenir. Avukat okuması önerildi. Kalan: mağaza açıklamalarına bağlantılar. Kullanım koşullarına abonelik bölümü ve mağaza açıklamasına koşullar/gizlilik bağlantısı (Apple ister; hukuki metin, Ramazan onaylar).

**Mağaza kuralı denetimi (2026-12-22; Apple 3.1.1, 3.1.2, 2.3.10, abonelik sayfası; Google Play abonelik politikası):** paket adı,
süresi, tam fiyat en büyük yazı, neyin dahil olduğu, kendiliğinden yenilenme, iptal yolu, geri yükle, koşullar ve gizlilik
ekranda. Kartsız deneme için Apple'ın sayfasında açık hüküm yok (itiraz olursa KARARLAR 101'deki yedek yol). Uygulamada başka
platformun adı yazılmaz.

## 2. Web panel abonelik fiyatı

- [x] Yönetici panelinde aylık varsayılan tutar **1.200 TL** (2026-12-22).

## 3. Yardım bölümü — yapıldı (2026-12-21, ISTEKLER 41)

- [x] Abonelik soruları (4 soru, 7 dil; 2026-12-22).

- Yalnız menüde: bayide sol menü, çiftçide Profil. Ekranlarda "?" düğmesi yok.
- En üstte "En çok sorulanlar". Bayide ilk sorular: "Çiftçi nasıl eklerim / bağlarım?" ve "Çalışan nasıl eklerim?".
- Sonra menü menü sorular ve cevaplar.
- Destek iletişimi yalnız e-posta: info@aisaasavran.com

## 4. iPhone'da QR uygulamayı doğrudan açsın (Universal Links)

- Şu an iPhone'da QR → arazi.aisaasavran.com/baglan sayfası → "Uygulamada aç" düğmesi ile açılıyor. Android'de PR 110 ile doğrudan açılıyor.
- [x] Kod hazır (KARARLAR 110); telefonda denenmedi. TestFlight'tan önce site dosyası canlıya alınmalı ve `ios.yml`'nin yetenek adımı çalışmalı. iPhone için Associated Domains (Universal Links): `applinks:arazi.aisaasavran.com` ve sitede `apple-app-site-association` dosyası. Uygulama yüklü değilse sayfadaki App Store bağlantısı kalır.

## 5. Hesap silmede Apple bağlantısını iptal et (Apple kuralı 5.1.1(v))

- Şu an `delete_my_account` hesabı ve verileri hemen siliyor, ama Apple ile giriş yapmış kullanıcının Apple bağlantısı iptal edilmiyor (Apple REST API `/auth/revoke` çağrısı yok).
- Yapılacak: iPhone'da Apple ile girmiş kullanıcı "Hesabımı sil" dediğinde Apple girişi bir kez daha açılır; gelen `authorizationCode` bir Edge Function'a gider. Fonksiyon kodu Apple `/auth/token` ile jetona çevirir, `/auth/revoke` ile iptal eder, sonra silme devam eder. Refresh token saklanmaz.
- İptal başarısız olsa bile hesap silme durmaz (kullanıcının silme hakkı engellenmez); hata loglanır.
- Anahtar (.p8), Key ID ve Team ID yalnız Supabase sırlarında durur, repoya girmez.

## 6. App Privacy beyanlarını güncelle (`docs/magaza/app-store-gizlilik.md`)

- ~~Bildirim jetonu: **Identifiers → Device ID**~~ (2026-12-21 yayınlandı; Other Financial Info da yayında).
- Ödeme modülüyle birlikte **Purchases → Purchase History** eklenir (kullanıcıya bağlı, App Functionality, takip yok); "Toplanmayan" listesinden Purchases çıkarılır.
- App Store Connect → App Privacy cevapları build 10 gönderilmeden önce bu tabloya göre güncellenir.

## 7. Gübre Karışımı'nda "bidon" → "tank" — yapıldı (`docs/ISTEKLER.md` madde 37)

- Uygulama metni ve App Store ekran görüntüleri **aynı sürümde** değişir (Ramazan, 2026-12-21): uygulama ile mağaza görselleri
  aynı görünsün. Metin önceden OTA ile gönderilmez.

## 8. "Bayi" → "bayi/zirai danışman": mağaza tarafı (`docs/ISTEKLER.md` madde 39)

Uygulama, site ve yönetici paneli yazıları 2026-12-21'de değişti (otomatik güncelleme). Aşağıdakiler mağaza incelemesine
girdiği için **build 10 ile birlikte** değişecek. Terim: **zirai danışman** ("ziraat danışmanı" yazılmaz).

**Hazır (2026-12-22), mağazaya girilmedi:** 7 dilde metin `docs/magaza/magaza-metinleri.json`, 7 dilde 7'şer iPhone görüntüsü `docs/magaza/gorsel/ios/<dil>/`.

**App Store** (`docs/magaza/app-store-metinleri.md`, `app-store-gizlilik.md`)

- [x] Alt başlık: "Gübre bayisi ve çiftçi planı" → zirai danışmanı da anlatsın (en çok 30 karakter).
- [x] Açıklamanın ilk cümlesi: "zirai gübre bayileri ve çiftçiler için" → "gübre bayileri/zirai danışmanlar ve çiftçiler için".
- [x] Açıklama, çiftçi maddeleri: "Bayinizin gönderdiği…" ve "birden fazla bayiye bağlanın".
- [x] Anahtar kelimeler: "zirai" ve "danışman" zaten var; değişiklik gerekmez, yalnız kontrol.
- [x] **İnceleme notu (önemli):** giriş düğmesinin adı "Bayi / Danışman girişi" → **"Bayi/Zirai danışman girişi"**. İnceleyici
      deneme hesabına bu düğmeyle girer; Türkçe ve İngilizce notun ikisinde de geçer.
- [x] Ekran görüntüsü `gorsel/ios/4.jpg` (Ziyaret): "günleri bayi sahibi Ayarlar'dan değiştirir" yazısı eski; yeniden çekilir.
      `7.jpg` (Gübre Karışımı) zaten madde 7 için yeniden çekilecek. Diğerlerinde "bayi" yazısı yok.

**Google Play** (`docs/magaza/google-play-girisi.md`; kapalı test bitmeden Play Console'a dokunulmaz)

- [x] Kısa açıklama: "Gübre bayileri için…" → zirai danışman eklenir (en çok 80 karakter).
- [x] Tam açıklama: "gübre bayileri ve ziraat danışmanları" → "gübre bayileri/zirai danışmanlar"; "Bayinizin gönderdiği planı"
      ve "Her bayi yalnız kendi kayıtlarını görür" satırları.
- [ ] Tanıtım görseli `gorsel/tanitim-1024x500.png`: "Gübre bayileri için gübreleme planı…" yazısı.
- [ ] Uygulamaya erişim (inceleme) notunda giriş düğmesinin yeni adı.

**Bu sürümde yazılacak yeni ekranlar** (baştan yeni terimle)

- [ ] Abonelik ekranı: "Aboneliği bayi sahibiniz/zirai danışmanınız yenileyebilir" (madde 1).
- [x] Yardım bölümünün soru ve cevapları (madde 3).

**Ayrıca, Ramazan onaylayınca**

- [ ] Gizlilik politikası, KVKK metni ve kullanım koşulları: "ziraat danışmanı" → "zirai danışman". Hukuki metin olduğu için
      şimdi değiştirilmedi; ilk ikisinde "Bayi" tanımı danışmanı zaten kapsıyor, kullanım koşullarına tanım eklenmeli.
- [ ] Tanıtım videosu: "Gübre bayileri ve zirai danışmanlar".

## 9. "Ortak" rolü (`docs/ISTEKLER.md` madde 42) — kod hazır (2026-12-22)

Kalan: gizlilik / hesap silme sayfasındaki hukuki metin (Ramazan onaylar).

Bugün ortak yalnız çalışan olarak eklenebiliyor (`dealer_members.role`: `owner` / `employee`).

- Ortak önce bugünkü gibi üye numarasıyla davet edilir ve onaylar. Sonra sahip Çalışanlar ekranında kişiye **"Ortak yap"** der;
  aynı yerden yeniden çalışana çevirebilir. Listede "Ortak" yazar.
- Ortağın sahip gibi yapabildikleri: çalışan ekleme/çıkarma, bayi bilgilerini değiştirme, harita renkleri, abonelik tutarını görme.
- Ortak **yapamaz:** asıl sahibi çıkarmak, bayiyi silmek, başkasını ortak yapmak. Ortak kendi hesabını silerse bayi kayıtları durur.
- Yetki sunucuda denetlenir (RLS + fonksiyonlar); pgTAP ile sınanır. Mobil, web, yönetici paneli ve Yardım birlikte güncellenir.
- **Ortak abonelik satın alabilir** (Ramazan, 2026-12-22). Bayi başına tek abonelik: biri aldıysa diğeri "Abone ol" görmez.
- **Sahip hesabını silerse bayi ortağa geçer** (Ramazan, 2026-12-22): kayıtlar silinmez, ortak sahip olur. Birden çok ortak varsa
  en eski ortağa geçer. Ortak yoksa bugünkü kural sürer: bütün kayıtlar silinir. Hesap silme ekranı (mobil + web) hangisi
  olacağını silmeden önce yazar; gizlilik/hesap silme sayfası metni de buna göre güncellenir (hukuki metin, Ramazan onaylar).
- Dikkat: silinen sahibin mağaza aboneliği kendi Apple/Google hesabında kalır. Silme ekranı "mağazadan iptal edin" der; ödenmiş
  süre bitince ortak kendi hesabından abone olur.

## 10. Yurt dışı adı: Savran Field (`docs/ISTEKLER.md` madde 45; Ramazan, 2026-12-22)

- Türkçe: her yerde **Savran Arazi Takip**. Diğer dillerde: simgenin altı ve uygulama içi (açılış, giriş, üst başlık)
  **Savran Field**, mağaza adı **Savran Field Tracker** (30 karakter sınırına uyar).
- [x] Simgenin altındaki ad telefonun diline göre (`apps/mobile/locales/*.json`; desteklenmeyen dilde Savran Field).
- [x] Uygulama içi ad: 7 dil işinde `appName` metniyle.
- [ ] App Store ve Google Play: Türkçe dışındaki mağaza sayfalarında "Savran Field Tracker".

## Ramazan'ın kendisinin yapması gerekenler (Mac başında)

- Apple Developer → Keys: "Sign in with Apple" anahtarı (.p8) oluşturup indirmek; Key ID'yi not almak (madde 5 için).
- App Store Connect: ~~"Paid Apps" sözleşmesi, banka ve vergi bilgileri~~ (2026-12-18'de yapıldı; Küçük İşletme Programı başvurusu Apple'da); In-App Purchase anahtarı kaldı.
- Google Play: ~~ödeme profili~~ (2026-12-21: banka hesabı doğrulandı, Ramazan bildirdi); servis hesabı kaldı.
- Vergi kaydı için muhasebeci (3 Şubat'tan önce).

## Bu sürüme GİRMEYECEKLER

- Android harita yenileme ve Android bildirim kaydı sorunu — kapalı test bitince Android güncellemesiyle.
