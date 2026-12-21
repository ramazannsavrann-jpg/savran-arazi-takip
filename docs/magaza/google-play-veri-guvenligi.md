# Google Play — Veri güvenliği formu cevapları (taslak)

Play Console → Policy → App content → **Data safety**. Cevaplar 2026-12-15 kod durumuna göre. Kod değişirse (ör. analitik eklenirse) form güncellenmelidir; yanlış beyan uygulamanın reddine yol açar.

## Genel sorular

| Soru | Cevap | Not |
|---|---|---|
| Uygulama gerekli kullanıcı veri türlerinden herhangi birini topluyor veya paylaşıyor mu? | **Evet** | |
| Toplanan tüm kullanıcı verileri aktarım sırasında şifreleniyor mu? | **Evet** | Tüm bağlantılar HTTPS |
| Kullanıcıların verilerinin silinmesini isteyebileceği bir yol sunuyor musunuz? | **Evet** | Uygulama içi + web: `https://arazi.aisaasavran.com/hesap-sil` (yapıldı) |
| Hesap oluşturma | Kullanıcı adı/e-posta + şifre; Google ile giriş (OAuth) | |
| Hesap silme web bağlantısı | `https://arazi.aisaasavran.com/hesap-sil` | |

"Paylaşım" (shared): Google'ın tanımında, hizmet sağlayıcılara (Supabase, Resend, Expo vb.) **bizim adımıza** işlenmek üzere giden veri paylaşım sayılmaz. Kullanıcının kendi başlattığı WhatsApp paylaşımı da kullanıcı eylemiyle yapılan aktarımdır. → **Paylaşılan veri: yok.**

## Toplanan veri türleri

| Kategori → Tür | Toplanıyor | Paylaşılıyor | Geçici mi | Zorunlu / isteğe bağlı | Amaç |
|---|---|---|---|---|---|
| Konum → **Kesin konum** | Evet | Hayır | Hayır | **İsteğe bağlı** (yalnız "Konumu belirle") | Uygulama işlevi |
| Kişisel bilgiler → **Ad** | Evet | Hayır | Hayır | Zorunlu | Uygulama işlevi, Hesap yönetimi |
| Kişisel bilgiler → **E-posta adresi** | Evet | Hayır | Hayır | Zorunlu | Hesap yönetimi, Uygulama işlevi |
| Kişisel bilgiler → **Telefon numarası** | Evet | Hayır | Hayır | İsteğe bağlı | Uygulama işlevi (bayinin çiftçi kaydı, bayi telefonu) |
| Kişisel bilgiler → **Kullanıcı kimlikleri** | Evet | Hayır | Hayır | Zorunlu | Hesap yönetimi (üye numarası, hesap kimliği) |
| Uygulama etkinliği → **Kullanıcı tarafından oluşturulan diğer içerik** | Evet | Hayır | Hayır | Zorunlu | Uygulama işlevi (gübreleme planları, notlar, ziyaretler) |
| Finansal bilgiler → **Diğer finansal bilgiler** (çiftçinin "Satışlarım" kayıtları; 2026-12-20, ISTEKLER 32) — **kapalı test bitince, Satışlarım'lı yeni Android sürümüyle birlikte girilecek** | Evet | Hayır | Hayır | İsteğe bağlı | Uygulama işlevi |
| Cihaz veya diğer kimlikler | Evet | Hayır | Hayır | İsteğe bağlı | Uygulama işlevi (bildirim jetonu) |

**İşaretlenmeyecekler:** Yaklaşık konum (yalnız kesin konum, düğmeyle), adres (köy/ilçe adı serbest metin; "Adres" yerine "Kullanıcı tarafından oluşturulan diğer içerik" kapsamında değerlendirilebilir — emin olunamazsa "Adres → İsteğe bağlı → Uygulama işlevi" olarak da işaretlenebilir), finansal bilgi, sağlık, mesajlar, fotoğraf/video, ses, dosyalar, takvim, kişiler, uygulama etkinliği (etkileşim/arama geçmişi), web tarama, uygulama bilgisi ve performansı (çökme raporu yok), reklam kimliği.

> Not: Bayinin girdiği **çiftçi** verisi (ad, telefon, arazi konumu) da formda yukarıdaki türlerin içinde beyan edilir — Play, uygulamanın topladığı bütün kullanıcı verisini sorar, kimin girdiğini değil.

## Diğer Play Console beyanları

- **Hassas izin beyanı:** `REQUEST_INSTALL_PACKAGES` Play sürümünden **kaldırıldı** (KARARLAR 75) (izin verilen kullanım değil; Play'den dağıtılan uygulama kendini Play dışında güncelleyemez). Kaldırılmazsa beyan formu ister ve büyük ihtimalle reddedilir.
- **Konum izni:** Yalnız ön plan (`ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`); arka plan konumu engelli (`blockedPermissions`). Arka plan konum beyanı gerekmez.
- **Hedef kitle ve içerik:** 18+ / tarım işletmeleri; çocuklara yönelik değil. İçerik derecelendirme anketi: şiddet, kumar vb. yok.
- **Reklam:** Uygulamada reklam yok.
- **Hükümet uygulaması mı:** Hayır.
- **Finansal özellikler:** Yok (abonelik ödemesi şu an uygulama dışında; uygulama içi satın alma eklenirse Play Faturalandırma zorunlu — bkz. SPONSORLU_KATALOG.md).
- **Gizlilik politikası URL:** `https://arazi.aisaasavran.com/gizlilik` (yayında).
- **Kapalı test:** Kişisel hesap 13.11.2023 sonrası açıldıysa üretimden önce 12+ test kullanıcısı, 14 gün kesintisiz kapalı test.
