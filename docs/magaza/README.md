# Mağaza ve KVKK hazırlığı (Google Play + App Store)

Hazırlayan: Claude, 2026-12-15 (Ramazan'ın isteği: "gizlilik, hesap silme, KVKK metinlerini App Store ve Google Play için hazırla, kaydet").
**Durum (2026-12-15 akşam):** Google Play için kod ve metinler hazır: 1, 2, 3, 5 ve 6. maddeler yapıldı. Metinler sitede yayında; Ramazan'ın kararıyla **avukat görmeden** yayınlandı, avukat sonra bakacak. Kalan: 4 (iPhone), 7 (kapalı test), 8 (deneme hesapları).

> **Hukuki not:** Bu metinler hukukçu tarafından yazılmadı. KVKK ve sözleşme metinlerini yayından önce bir avukata / KVKK danışmanına okutun.
> `[DOLDURULACAK: …]` yazan yerler bilinmeyen bilgilerdir; uydurulmadı.

## Dosyalar

| Dosya | Ne işe yarar | Nerede kullanılır |
|---|---|---|
| [gizlilik-politikasi.md](gizlilik-politikasi.md) | Gizlilik politikası (herkese açık) | Play Console + App Store Connect "Privacy Policy URL", web sitesi `/gizlilik`, uygulama Hesabım |
| `en/ es/ de/ fr/ pt/ it/` (`privacy.md`, `terms.md`, `support.md`) | Gizlilik (GDPR), kullanım koşulları ve destek, 6 dilde. Türkçe değişince hepsi birlikte değişir (test denetler) | Web `/privacy`, `/terms`, `/support` (İngilizce) ve `/es/privacy` gibi; o dildeki mağaza sayfaları |
| [kvkk-aydinlatma-metni.md](kvkk-aydinlatma-metni.md) | 6698 sayılı KVKK m.10 aydınlatma metni | Kayıt ekranında bağlantı, web `/kvkk` |
| [kullanim-kosullari.md](kullanim-kosullari.md) | Kullanım koşulları + bayi ile veri işleme ilişkisi | Kayıt ekranı, web `/kosullar` |
| [bayi-ciftci-aydinlatma-sablonu.md](bayi-ciftci-aydinlatma-sablonu.md) | Bayinin kendi çiftçilerine vereceği kısa aydınlatma şablonu | Bayiye verilir (uygulamada "Çiftçilerinize bilgilendirme" metni) |
| [app-store-metinleri.md](app-store-metinleri.md) | App Store Connect'e girilen TR + EN mağaza metinleri, inceleme notu, ayarlar | İngilizce arayüz bu terimleri kullanır |
| [destek.md](destek.md) | Destek sayfası (iletişim info@, sık sorulanlar, hesap silme yolu) | Web `/destek`; App Store "Destek URL'si" |
| [hesap-silme.md](hesap-silme.md) | Hesap silme kuralları, uygulama içi akış tasarımı, web silme sayfası metni | Uygulama Hesabım + web `/hesap-sil` (Play zorunlu web bağlantısı) |
| [google-play-girisi.md](google-play-girisi.md) | Mağaza metinleri, görseller, form cevapları, test daveti | Play Console |
| [google-play-veri-guvenligi.md](google-play-veri-guvenligi.md) | Play Console "Veri güvenliği" formu cevapları | Play Console → App content |
| [app-store-gizlilik.md](app-store-gizlilik.md) | App Store "App Privacy" cevapları, inceleme notları, izin yazıları | App Store Connect |

## Mağazaya çıkmadan önce yapılması ZORUNLU işler (kod / hesap)

Bunlar şimdiki kapsamda yok (CLAUDE.md §4 "hesap silme, KVKK süreçleri kapsam dışı"). Mağaza başvurusundan önce Ramazan onayıyla yapılmalı:

1. **Uygulama içinden hesap silme** — Apple 5.1.1(v): hesap oluşturulabilen uygulamada kişi hesabını uygulama içinden silmeyi başlatabilmeli; yalnız "pasif yapma" kabul edilmiyor. Google Play: uygulama içi yol **ve** web bağlantısı ister. Tasarım: [hesap-silme.md](hesap-silme.md).
2. **Web'de hesap silme sayfası** (`arazi.aisaasavran.com/hesap-sil`) — Play Veri güvenliği formuna bu bağlantı yazılır; uygulamayı yeniden kurmadan silme isteği yapılabilmeli.
3. **Play sürümünde uygulama içi APK güncellemesini kapat** — Şu an Android sürümü kendi kendini GitHub'dan indirip güncelliyor (`REQUEST_INSTALL_PACKAGES`, KARARLAR 46). Google Play'den dağıtılan uygulama yalnız Play'in güncelleme yoluyla güncellenebilir; bu izin kendini güncellemek için kullanılamaz. Play derlemesinde bu izin ve `app-update.ts` kapatılmalı (GitHub APK'sı ayrı kanal olarak kalabilir).
4. **iPhone'da "Google ile giriş" varken ek giriş seçeneği** — Apple 4.8: üçüncü taraf girişi (Google) sunan uygulama, yalnız ad ve e-posta toplayan, e-postayı gizleme imkânı veren eşdeğer bir giriş daha sunmalı (pratikte "Apple ile giriş"). Seçenekler: (a) iPhone sürümüne "Apple ile giriş" eklemek, (b) iPhone'da Google girişini kaldırıp yalnız e-posta+şifre bırakmak (kendi hesap sistemi tek başına kuralı tetiklemez). Ramazan karar verecek.
5. **Gizlilik politikası ve KVKK metninin web'de yayınlanması** (`/gizlilik`, `/kvkk`, `/kosullar`) ve uygulamada Hesabım + kayıt ekranından bağlantı.
6. **iOS konum izni yazısını güncelle** — `app.json` içindeki yazı "Konumu işaretle" diyor; düğmenin adı artık "Konumu belirle". **Yapıldı (2026-12-19, build 9 ile gider):** *"Arazinin yerini kaydetmek ve rotayı bulunduğunuz yerden başlatmak için, konumunuz yalnızca "Konumu belirle" veya "Rotayı haritada aç" düğmesine bastığınızda alınır."* (Harita'daki "Rotayı haritada aç" da o anki konumu alıyor; eski metin bunu söylemiyordu.)
7. **Google Play kapalı test** — Kişisel geliştirici hesabı 13.11.2023'ten sonra açıldıysa üretime çıkmadan önce en az 12 test kullanıcısıyla 14 gün kesintisiz kapalı test gerekiyor. (Kuruluş hesabı bu kurala tabi değil ama D-U-N-S numarası ister.)
8. **İnceleme için deneme hesapları** — Apple ve Google inceleyicisi için bir bayi ve bir çiftçi deneme hesabı (veri dolu). Bkz. [app-store-gizlilik.md](app-store-gizlilik.md) "İnceleme notları".

## KVKK tarafında yapılması gereken işler (hukuki / idari)

1. **Veri sorumlusu (Ramazan, 2026-12-15):** Ramazan Savran, gerçek kişi (işletme yok), "Savran Arazi Takip kurucusu". Adres (Ramazan, 2026-12-15): Bağlık Mahallesi, Sarıcasu Caddesi, 07350 Kumluca / Antalya. Kapı numarası yok; posta tesliminde sorun çıkarsa kapı no eklenmeli. Not: Bayilerden abonelik ücreti alınmaya başlanınca vergi kaydı (şahıs işletmesi) gerekecek — muhasebeciye sorulacak; o zaman metinlerde unvan güncellenir.
2. **İletişim e-postası:** `kvkk@aisaasavran.com` (Ramazan onayladı). Cloudflare Email Routing ile aisaasavran@gmail.com'a yönleniyor (2026-12-15). KVKK m.13: başvurular en geç 30 günde sonuçlandırılır.
3. **Yurt dışına aktarım (KVKK m.9, 2024 değişikliği)** — aydınlatma metninde alıcı–ülke–veri–amaç tablosu var. **Standart sözleşmeler henüz imzalanmadı; metin bunu imzalanmış gibi yazmaz** ("imzalandığında bu bölüm güncellenecektir"). **Metnin doğru olması için yapılması gereken iş:** her sağlayıcıyla (Supabase, Resend, Expo, Cloudflare; Google/Apple bildirim) Kurul'un **Standart Sözleşme-2 (veri sorumlusundan veri işleyene)** Türkçe metninin imzalanması ve imzadan sonra 5 iş günü içinde Standart Sözleşme Bildirim Modülü'nden Kurum'a bildirilmesi. Kurum, metnin değiştirilmeden ve Türkçe metin üzerinde iki tarafça imzalanmasını istiyor; yabancı sağlayıcıların bunu küçük müşteri için imzalayıp imzalamayacağı belirsiz → sağlayıcılara sorulacak / avukata danışılacak. Eski açıklama: Veriler Supabase (AWS Frankfurt, Almanya) üzerinde tutuluyor; e-posta Resend, bildirim Expo → Google/Apple, web Cloudflare üzerinden gidiyor. Bunların hepsi yurt dışı aktarım sayılır. 2024 değişikliğinden sonra açık rıza artık genel aktarım yolu değil; yeterlilik kararı yoksa **Kurul'un standart sözleşmesi** imzalanıp imzadan itibaren **5 iş günü içinde Kurum'a bildirilmesi** gerekiyor (Standart Sözleşme Bildirim Modülü). Hangi sağlayıcılarla nasıl yapılacağı **avukata sorulmalı** — en önemli açık konu bu.
4. **VERBİS:** Yıllık çalışan sayısı 50'den az ve yıllık mali bilanço toplamı 100 milyon TL'den az olan, ana faaliyeti özel nitelikli kişisel veri işleme olmayan veri sorumluları sicile kayıttan istisna. Uygulama özel nitelikli veri (sağlık, din vb.) işlemiyor → şu an büyük ihtimalle kayıt gerekmiyor; eşik aşılınca 30 gün içinde kayıt.
5. **Bayi ile ilişki:** Bayinin uygulamaya girdiği çiftçi bilgileri için **bayi veri sorumlusu, platform veri işleyen**dir. Kullanım koşullarında bu yazılı (bkz. kullanim-kosullari.md §6). Bayinin kendi çiftçisine aydınlatma yapması gerekir → şablon: bayi-ciftci-aydinlatma-sablonu.md.
6. **Yedek:** Ücretsiz Supabase planında otomatik yedek yok. Gerçek müşteri öncesi Pro plan (günlük yedek, 7 gün saklama) önerildi (2026-12-15 sohbeti). Gizlilik metnindeki "yedeklerden silinme süresi" buna göre güncellenir.

## Veri envanteri (koddan çıkarıldı, 2026-12-15)

| Veri | Kimin | Nereden | Tablo |
|---|---|---|---|
| Ad soyad, e-posta, şifre (Supabase Auth'ta karma), üye no | Kullanıcı (bayi, çalışan, çiftçi) | Kayıt / Google ile giriş | `auth.users`, `profiles` |
| Telefon (isteğe bağlı) | Kullanıcı | Profil | `profiles.phone` |
| Bayi adı, telefon, il, ilçe, tür (bayi/danışman) | Bayi | Başvuru | `dealers` |
| Çiftçi adı, telefonu, köy, ilçe | Bayinin girdiği çiftçi | Bayi | `farmers` |
| Arazi adı, alanı (dekar), ekili ürün/çeşit, dikim tarihi, not, **konum (enlem/boylam, doğruluk)** | Çiftçinin arazisi | Bayi (konum yalnız "Konumu belirle"ye ya da "Rotayı haritada aç"a basınca, ön planda; rota konumu saklanmaz) | `fields` |
| Gübreleme planları, gübre kalemleri, notlar, paylaşım kayıtları | Bayi ↔ çiftçi | Bayi | `fertilization_plans`, `plan_versions`, `plan_stages`, `plan_items`, `plan_shares` |
| Kayıtsız çiftçi adı + ekili ürün | Bayinin müşterisi | Bayi | `fertilization_plans.guest_name` |
| Ziyaretler (tarih, not, giden kişi) | Bayi | Bayi | `visits` |
| Bildirim cihaz jetonu, platform | Kullanıcının telefonu | Uygulama (izin verirse) | `push_tokens` |
| Bildirim içerikleri | Kullanıcı | Sistem | `notifications` |
| Bağlantı kodu (karma), deneme kayıtları | Bayi/çiftçi | Sistem | `link_codes`, `link_code_attempts` |
| Çalışan davetleri | Bayi/çalışan | Sistem | `dealer_invitations` |
| Yönetici işlem kayıtları | Platform yöneticisi | Sistem | `admin_audit_log` |
| Abonelik kayıtları (tutar, tarih) | Bayi | Yönetici | `dealer_subscriptions` |
| Yazı boyutu tercihi | Kullanıcı | Telefonda (cihazda kalır) | — |

**Yok:** reklam, analitik/istatistik SDK'sı, çökme raporlama SDK'sı, kişi rehberine/fotoğraflara/mikrofona erişim, arka planda konum (Android'de engelli), ödeme bilgisi, özel nitelikli kişisel veri.

**Üçüncü taraf hizmetler:** Supabase (veritabanı, giriş; AWS eu-central-1 Frankfurt), Resend (doğrulama e-postaları, `noreply@aisaasavran.com`), Expo Push → Google FCM / Apple APNs (bildirim), Cloudflare (web sitesi barındırma, DNS), Google (yalnız "Google ile giriş" seçilirse), OpenFreeMap + unpkg (harita karoları ve harita kütüphanesi; cihazın IP adresi bu sunuculara gider), GitHub (Android APK ve sürüm dosyası; Play sürümünde kalkacak), WhatsApp (yalnız kullanıcı "WhatsApp ile paylaş"a basınca, metin WhatsApp'a verilir).

## Kaynaklar

- Google Play hesap silme: https://support.google.com/googleplay/android-developer/answer/13327111
- Google Play REQUEST_INSTALL_PACKAGES: https://support.google.com/googleplay/android-developer/answer/12085295
- Google Play kapalı test (12 kişi / 14 gün): https://support.google.com/googleplay/android-developer/answer/14151465
- Google Play veri türleri: https://developer.android.com/privacy-and-security/declare-data-use
- Apple 5.1.1(v) hesap silme: https://developer.apple.com/support/offering-account-deletion-in-your-app
- Apple 4.8 giriş hizmetleri: https://developer.apple.com/app-store/review/guidelines/#login-services
- KVKK Aydınlatma Tebliği: https://www.kvkk.gov.tr/Icerik/4132/
- KVKK yurt dışına aktarım: https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim
- KVKK standart sözleşmeler: https://www.kvkk.gov.tr/Icerik/7938/
- Supabase DPA: https://supabase.com/legal/dpa


## Metinleri değiştirmek

`gizlilik-politikasi.md`, `kvkk-aydinlatma-metni.md`, `kullanim-kosullari.md` doğrudan web sayfasıdır: `scripts/build-legal.mjs` site derlenirken bunlardan `/gizlilik`, `/kvkk`, `/kosullar` üretir. Not/taslak yazısı bu dosyalara yazılmaz (derleme durur); notlar buraya yazılır. Aydınlatma metni açık rıza istemez; ayrı açık rıza metni gerekmediği değerlendirildi (avukat kontrol edecek).
