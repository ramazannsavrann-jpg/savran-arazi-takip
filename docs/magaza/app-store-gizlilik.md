# App Store — App Privacy cevapları, inceleme notları ve izin yazıları (taslak)

App Store Connect → App Privacy. Cevaplar 2026-12-15 kod durumuna göre.

## Veri toplama: "Evet, veri topluyoruz"

**İzleme (Tracking):** Hayır. Uygulama, kullanıcıyı başka şirketlerin uygulama/sitelerindeki veriyle birleştirmiyor, reklam ağı kullanmıyor → App Tracking Transparency istemi gerekmez.

| Veri türü (Apple) | Toplanıyor | Kullanıcıya bağlı mı | İzleme | Amaç |
|---|---|---|---|---|
| Contact Info → **Name** | Evet | Evet | Hayır | App Functionality |
| Contact Info → **Email Address** | Evet | Evet | Hayır | App Functionality |
| Contact Info → **Phone Number** | Evet | Evet | Hayır | App Functionality |
| Location → **Precise Location** | Evet | Evet | Hayır | App Functionality |
| User Content → **Other User Content** (gübreleme planları, notlar, ziyaretler) | Evet | Evet | Hayır | App Functionality |
| Financial Info → **Other Financial Info** (çiftçinin "Satışlarım" kayıtları: satış miktarı, fiyat, komisyon; 2026-12-20, ISTEKLER 32) — **App Store Connect'e Ramazan girecek** | Evet | Evet | Hayır | App Functionality |
| Identifiers → **User ID** (hesap kimliği, üye no) | Evet | Evet | Hayır | App Functionality |
| Identifiers → **Device ID** | **Hayır** sayılabilir | — | — | Bildirim jetonu Apple tanımında "Device ID" değil; emin olunamazsa App Functionality olarak işaretlenir |

Toplanmayan: Health & Fitness, Financial Info'nun diğer türleri (ödeme bilgisi, kredi bilgisi), Sensitive Info, Contacts (rehber), Browsing/Search History, Purchases, Usage Data, Diagnostics (çökme raporu SDK'sı yok), Photos/Videos, Audio, Gameplay, Customer Support kayıtları (uygulama içi destek yok).

## Gizlilik politikası URL

`https://arazi.aisaasavran.com/gizlilik` (yayında). Uygulama içinden de erişilebilir olmalı (Hesabım / Profil).

## İzin yazıları (Info.plist)

| Anahtar | Önerilen yazı | Durum |
|---|---|---|
| `NSLocationWhenInUseUsageDescription` | Arazinin yerini kaydetmek ve rotayı bulunduğunuz yerden başlatmak için, konumunuz yalnızca "Konumu belirle" veya "Rotayı haritada aç" düğmesine bastığınızda alınır. | 2026-12-19 düzeltildi (rota da konum kullanıyor); İngilizcesi `apps/mobile/locales/en.json`; iPhone'a build 9 ile gider |
| Arka plan konum | Yok (kapalı) | Doğru |
| Bildirim | Sistem istemi (özel yazı gerekmez) | — |

## Giriş seçenekleri (Kural 4.8) — karar gerekiyor

Uygulamada **Google ile giriş** var. Apple 4.8: Üçüncü taraf/sosyal giriş sunan uygulama, eşdeğer seçenek olarak veri toplamayı ad + e-postayla sınırlayan, e-postayı gizli tutma imkânı veren ve izinsiz reklam takibi yapmayan bir giriş hizmeti daha sunmalı. Apple ile Giriş bu şartları karşılıyor. Seçenekler:
1. iPhone'a **"Apple ile giriş"** eklemek (Supabase Apple sağlayıcısı + Apple Developer'da Services ID; ek maliyet yok, Apple Developer üyeliği zaten gerekli).
2. iPhone'da Google girişini gizleyip yalnız **e-posta + şifre** bırakmak (uygulamanın kendi hesap sistemi tek başına bu kuralı tetiklemez).

## Hesap silme (Kural 5.1.1(v))

Zorunlu — bkz. [hesap-silme.md](hesap-silme.md). İnceleme notunda yerini yazın: "Diğer → Hesabım → Hesabımı sil" (bayi) / "Profil → Hesabımı sil" (çiftçi).

## İnceleme notları (App Review Information) — taslak

> Savran Arazi Takip, Türkiye'deki küçük gübre bayilerinin çiftçilerine gübreleme planı yazıp iletmesi için bir iş uygulamasıdır. Uygulama Türkçedir.
>
> **Deneme hesapları:**
> - Bayi: [DOLDURULACAK e-posta] / [şifre] — örnek çiftçiler, araziler ve planlar yüklü.
> - Çiftçi: [DOLDURULACAK e-posta] / [şifre] — bayiye bağlı, gönderilmiş planlar görünür.
>
> Girişte "Bayi / Danışman girişi" veya "Çiftçi girişi" seçilir. Konum yalnız bayi bir arazide "Konumu belirle"ye ya da Harita'da "Rotayı haritada aç"a bastığında, ön planda alınır (rota en yakın araziden başlasın diye). Hesap silme: Diğer → Hesabım → Hesabımı sil (bayi), Profil → Hesabımı sil (çiftçi).

## Diğer App Store Connect maddeleri

- **Yaş derecelendirmesi:** 4+ (sakıncalı içerik yok) — hedef kitle yetişkin tarım işletmeleri.
- **Kategori:** Business (iş) — ikincil: Productivity.
- **Uygulama içi satın alma:** Şu an yok. Bayi aboneliği uygulama içinde satılırsa Apple uygulama içi satın alma zorunlu (3.1.1); dijital olmayan hizmet/kurumsal satış istisnaları için bkz. SPONSORLU_KATALOG.md (3.1.3(g) notu).
- **Destek URL'si:** `https://arazi.aisaasavran.com/destek` (metin: [destek.md](destek.md))
- **Telif hakkı:** © 2026 Ramazan Savran
