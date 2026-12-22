# CLAUDE.md — Savran Arazi Takip çalışma kuralları

Bu repoda çalışan her Claude oturumu (farklı hesap/sohbet olabilir) bu dosyayı **ilk iş** olarak okur, sonra sırasıyla `docs/ILERLEME.md`, `docs/KARARLAR.md`, `docs/YOL_HARITASI.md` dosyalarını okur. Build 10 (mağaza sürümü: abonelik, Yardım, iPhone QR) işleri `docs/BUILD10.md`'dedir.

## 1. İletişim

- Ramazan'a **her zaman Türkçe** yaz (ara durum mesajları dahil).
- Sen yönlendirirsin: ne yapılacağını sen önerirsin, Ramazan onaylar. İşi Ramazan'a devretme, elle adım yaptırma; araçlarınla kendin yap.
- Erişimin/iznin yoksa sadece "yapamıyorum" deme; gereken erişimi hemen iste, sonra işi yap.
- GitHub linklerini (PR, compare) tıklanabilir link olarak ver.
- Uzun bekleyen işlerde (CI, build) kısa ara durum mesajı at, sessiz kalma.
- Başka yere yapıştırılacak metni tek başına kod bloğunda ver.

## 2. Onay kuralları

- Yeni bir faza başlamadan önce kısa plan yaz ve onay al.
- **Mutlaka onay al:** ücretli servis/hesap açma, üretim veritabanında geri döndürülemez işlem, mağaza (Play Store / App Store) yayını, alan adı/DNS değişikliği, kapsam değişikliği.
- **Onay gerekmez:** branch açma, PR açma, testler geçtikten sonra PR'ı **kendin merge et** ve sonra raporla.

## 3. Ürün kuralları (ihlal etme)

- Kullanıcıya görünen hiçbir yerde **"reçete" kelimesi kullanılmaz.** Doğru terim: **"Gübreleme Planlaması"** (tekil kayıt: "gübreleme planı"). Aşama adları: **"1. Sulama", "2. Sulama", "3. Sulama"…**
- Kullanıcıya görünen yazılarda yalnız "bayi" yazılmaz: **"bayi/zirai danışman"** (Ramazan, 2026-12-21; ISTEKLER 39). "Ziraat danışmanı" yazılmaz.
- Hedef kullanıcı küçük bayi ve çoğu ileri yaşta çiftçi: büyük yazı, büyük dokunma alanı, az menü, sık işler 2–3 dokunuş.
- Özellik kalabalığı yapma. Kapsamda olmayan özelliği ekleme; öneri olarak Ramazan'a sun.
- **Toplam miktar hesaplanmaz ve gösterilmez.** Planda her gübre için yalnızca **dekar başına miktar** yazılır (ör. "2 kg/dekar"). Çuval sayısı da yok (bayi bilir).
- **İptal edilen planlar normal listelerde ve aramalarda gösterilmez**; ayrı **"İptal Edilenler"** menüsünde saklanır.
- Konum yalnızca **bayi araziye gidince telefonla işaretler.** Çiftçinin attığı konum linkini ayrıştırma özelliği yapılmaz.
- Sürekli/arka plan GPS takibi yok. Sadece ön planda, butona basınca konum alınır.
- Gübreleme zamanı geldi diye otomatik hatırlatma bildirimi **gönderilmez.**
- Bayi mesajlarında yapay zekâ kullanılmaz.
- Görsel tasarım: `docs/TASARIM.md` (Ramazan'ın seçtiği yön). Seçilmeden ekran tasarımına başlama.

## 4. Kapsam dışı (şimdilik dokunma, eksik diye ekleme)

- Çevrimdışı çalışma, senkronizasyon, çevrimdışı önbellek/kuyruk.

## 5. Teknik kurallar

- Ürünler: **Tek mobil uygulama (Android + iPhone)** + **web sitesi** (arazi.aisaasavran.com). Uygulamaya girişte kullanıcı **"Bayi" veya "Çiftçi"** seçer; her rol yalnızca kendi menülerini görür. Tek repo: `apps/mobile`, `apps/web`, ortak kod `packages/`.
- Stack: React Native + Expo (TypeScript), Expo Router; Supabase (PostgreSQL, Auth, RLS, Edge Functions); push için Expo Push.
- Gereksiz servis/mikroservis ekleme. Yeni bir ücretli servis = onay.
- Mobil uygulamada **Supabase service_role anahtarı asla bulunmaz.** Sadece anon/publishable anahtar.
- **Repo herkese açık (public) olabilir.** Hiçbir sır, anahtar, `.env`, gerçek müşteri verisi commit edilmez. `.env*` dosyaları `.gitignore`'da olur; örnek için `.env.example`.
- Tüm tablolarda RLS açık. Her bayi bir tenant'tır; bayiler birbirinin çiftçisini, ürününü, planını göremez.
- Yetki kontrolü sunucu tarafında (RLS + gerektiğinde `security definer` fonksiyon / Edge Function). İstemciye güvenme.
- Gönderilmiş/paylaşılmış gübreleme planı sürümü **değiştirilemez** (veritabanı seviyesinde engellenir). Değişiklik = yeni sürüm.
- Geçmiş planlardaki ürün bilgisi kopya (snapshot) olarak saklanır; katalog değişse de eski plan değişmez.
- Üye numarası: `ST000001` biçiminde, PostgreSQL `sequence` ile üretilir, değişmez, tekrar kullanılmaz. Teknik kimlik UUID'dir.
- Alan birimi **dekar.** Sayı biçimi Türkçe (ondalık virgül: `37,5 kg`).
- Kod içi isimler (tablo, değişken) İngilizce `snake_case`/`camelCase`; arayüz metinleri Türkçe ve tek bir dosyada (i18n) toplanır.

## 6. Kalite

- **1.1.0 App Store'da yayına çıkana kadar main'e `apps/mobile` veya `packages` kodu gönderilmez** (2026-12-23): otomatik güncelleme eski 1.0 uygulamalarını bozar. Yayına çıkınca bu madde silinir.
- **Bir değişiklik bütün ilgili yerlerde birlikte yapılır** (Ramazan, 2026-12-14; KARARLAR 72): aynı bilgi gübre seçiminde, Gübre kataloğunda, Gübre Karışımında, web sitesinde, yönetici panelinde, iPhone bağlantısında (web sürümü) geçiyorsa hepsi aynı PR'da güncellenir. Bitirmeden önce `grep` ile eski ad/başlık kalmadı mı kontrol et.
- **Değişikliklerde APK basılmaz** (Ramazan, 2026-12-18; önceki "toplu APK" kuralının yerine): main'e birleştirme APK basmaz/yayınlamaz. Fikirler `docs/ISTEKLER.md`'de toplanır; Ramazan APK isterse `apps/mobile/APK_SURUM` dosyası eklenip (ya da içindeki sayı artırılıp) main'e gönderilir (ya da Actions → "Android APK" elle). `[skip ci]` artık APK için gerekmez (Cloudflare'i de atladığı için kullanma).

- **Yalnız not değişince (docs/ ve `*.md`) CI uzun testleri atlar** (Ramazan, 2026-12-22; `scripts/ci-kod-degisti.sh`): veritabanı ve uçtan uca işleri "skipped" görünür, bu normaldir; diğerleri geçince birleştir. Kod değişince hepsi çalışır.
- **Test** (Ramazan, 2026-12-22): değişen kısım bir kez test edilir, tüm testler iş sonunda bir kez çalıştırılır; geçen test sebepsiz tekrarlanmaz. Ödeme ve veritabanı işlerinde gerektiği kadar kontrol edilir.
- **Araştırma** (Ramazan, 2026-12-22): geniş araştırma (en az 5 yaklaşım, uzman ekibi) yalnız yeni projede veya zor hedefte yapılır; küçük düzeltme doğrudan yapılır.
- **Ek iş** (Ramazan, 2026-12-22): istenmeyen ama faydalı bir iş fark edilirse yapılmaz, iş sonunda listelenir. Bir değişikliğin bütün ilgili yerlerde yapılması ek iş sayılmaz.
- Başarı uydurma. "Çalışıyor" demeden önce test et, çıktıyı göster.
- RLS için otomatik testler yaz: başka bayinin verisine erişim denemesi **başarısız** olmalı.
- Miktar biçimlendirme için birim testi yaz (ondalık virgül, birim: "2,5 kg/dekar").
- WhatsApp metni için snapshot testi yaz.
- Android önceliklidir ama her özellik iOS'ta da çalışmalı.

## 7. Oturum sonu (devir)

Her oturumun sonunda `docs/ILERLEME.md` dosyasına tarihli kısa not ekle: ne yapıldı, ne kaldı, açık sorun, sıradaki adım. `docs/YOL_HARITASI.md` içindeki kutucukları güncelle. Başka hesaptan gelen oturum buradan devam eder.
