# App Store mağaza metinleri

App Store Connect'e girilen metinlerin kaydı (2026-12-19). Yurt dışı fazında uygulamanın İngilizce arayüzü buradaki terimleri kullanır (ör. "fertilization plan", "decare", "Fertilizer Mixing Guide", "dealer", "farmer", "field", "visit").

Ortak ayarlar: Kategori **İş (Business)**, ikincil **Verimlilik (Productivity)** · Yaş sınırı **4+** · Fiyat **ücretsiz** · Satış: **Çin anakarası hariç 174 ülke** · Yayın: **elle** · Telif: `2026 Ramazan Savran` · Derleme: 8 (1.0.0) · iPad desteği yok (`supportsTablet: false`).

## Metinler (7 dil)

Build 10 ile girilecek ad, alt başlık, tanıtım metni, anahtar kelimeler, açıklama, "yenilikler", adresler ve abonelik adları: **[magaza-metinleri.json](magaza-metinleri.json)** (TR, EN, ES, DE, FR, PT, IT). Karakter sınırları ve yasak ifadeler `scripts/magaza.test.mjs` ile denetlenir. Google Play aynı dosyadan `shortDescription` ve `description` alanlarını kullanır. Şu an canlıdaki sayfa 2026-12-19 metnidir (git geçmişinde).

## Yayın ülkesi ve derleme (2026-12-19)

İlk yayın **yalnız Türkiye** (Ramazan: ilk sadece Türkiye'de; dil işi bitince diğer ülkelere açılacak). App Store Connect → Pricing and Availability → 1 ülke (Türkiye). Sürüm 1.0'a **build 9** seçildi; inceleme notu güncellendi (rota da konum kullanır).

## Bu sürümdeki yenilikler (What's New)

İlk sürüm (1.0) için App Store bu alanı istemiyor; boş. Sonraki sürümlerde buraya yazılacak.

## İnceleme notu (App Review Information)

Deneme hesabı: `apple-bayi@aisaasavran.com` (şifre yalnız App Store Connect'te). İletişim: Ramazan Savran, info@aisaasavran.com.

```
Savran Arazi Takip (Savran Field Tracker outside Turkey) is a business app for small fertilizer dealers and agronomists: the dealer writes a fertilization plan and sends it to the farmer. The app follows the device language (Turkish, English, Spanish, German, French, Portuguese, Italian); it can also be changed in the app under Settings > Language.

Demo accounts (same password for both, see the password field):
- Dealer: apple-bayi@aisaasavran.com - on the first screen tap "Dealer/Agronomist" (Turkish: "Bayi/Zirai danışman girişi"). Sample farmers, fields and plans are loaded.
- Farmer: apple-ciftci@aisaasavran.com - on the first screen tap "Farmer" (Turkish: "Çiftçi girişi"). Linked to the demo dealer; sent plans are visible.

Subscriptions: sign in as the dealer, then More > Subscription. Three auto-renewable plans (monthly, 6 months, yearly) in one group. New dealers can use the app free for 7 days without payment details; nothing is charged automatically and no subscription starts by itself. After that they can still read all their records and need a subscription only to add new ones. Farmers do not pay and see no purchase options.

Location is used only in the foreground, when the user taps a map-related button. No background location.
Account deletion: Dealer: More > My account > Delete my account. Farmer: Profile > Delete my account. If the account uses Sign in with Apple, the app asks for Apple confirmation once more and revokes the token.

Existing users: the app has been free since launch and no user has ever paid. Dealers in Türkiye who registered before 3 February 2027 (including the demo dealer) can use it free until the end of 9 February 2027. The app shows this date under More > Subscription and shows a notice from 26 January. No one is charged automatically, and dealers who do not subscribe keep read-only access to all their records.
```

## Ekran görüntüleri

`gorsel/ios/1.jpg … 7.jpg` (1206×2622): Planlar, Plan ayrıntısı, Harita, Ziyaret, Çiftçiler, Çiftçi plan ekranı, Gübre Karışımı. Örnek (uydurma) verilerle, `e2e/magaza-gorselleri.mjs` yöntemiyle çekildi. Build 10 görüntüleri 7 dilde yeniden çekilir (`gorsel/ios/<dil>/`).
