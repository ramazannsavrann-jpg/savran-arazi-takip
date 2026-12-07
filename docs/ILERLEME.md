# İlerleme ve devir notları

Her oturum sonunda en üste tarihli not ekle: yapılanlar, kalanlar, açık sorunlar, sıradaki adım.

---

## 2026-12-07 — Faz 1 — Veritabanı ve güvenlik tamamlandı

- **Tablolar (4 migration, uzakta uygulandı, sürümler yerel dosya adlarıyla eşli):** profiles (üye no `ST000001`, sequence, değiştirilemez, istemci numara üretemez), dealers, dealer_members, platform_admins, admin_audit_log, farmers, farmer_links, link_codes (yalnız hash), fields (tek nokta konum), seasons, visits, products (merkezi + bayi), fertilization_plans, plan_versions, plan_stages, plan_items (yalnız dekar başına miktar + ürün kopyası), plan_shares, push_tokens, notifications.
- **Güvenlik:** Tüm tablolarda RLS; sütun bazlı yazma izinleri (created_by, dealer_id vb. istemciden değiştirilemez); bileşik yabancı anahtarlarla bayi karışması imkânsız. Gönderilmiş/paylaşılmış sürüm trigger ile kilitli; iptal geri alınamaz, iptal edilen plan paylaşılamaz; plan silinemez.
- **Anlık senkron:** 10 tablo `supabase_realtime` yayınında. Uçtan uca test (`npm run test:realtime`): A bayisinin bir cihazında yazılan plan diğer cihazına anında geliyor, B bayisine hiçbir olay gitmiyor, gönderilince bağlı çiftçiye geliyor.
- **Testler:** pgTAP 227 test (izolasyon, çiftçi erişimi, sürüm kilidi, iptal, arama, İstanbul günü, yayın) + Realtime e2e 3 test + Vitest 56 test. CI'a Realtime testi ve "veritabanı tipleri güncel mi" kontrolü eklendi.
- **Ortak kod:** `packages/shared` → `trFold` (Türkçe arama anahtarı, SQL `tr_fold` ile aynı); `packages/supabase-client` → üretilmiş `Database` tipleri.
- **Kararlar:** "Görüldü" kaydı yok (KARARLAR 20); yetki modeli özeti (KARARLAR 21).
- **Uzak doğrulama:** Yerel ve uzak şema parmak izi (fonksiyon, politika, izin, trigger, kısıt, indeks, sütun, yayın) birebir aynı. Supabase güvenlik uyarısı: 0.
- **Açık / not:** Supabase performans uyarıları yalnız bilgi düzeyinde (boş veritabanında "kullanılmamış indeks"; "oluşturan kişi" sütunlarında indekssiz yabancı anahtar) — pilot için sorun değil, veri büyüyünce tekrar bakılır. Bayi oluşturma/çalışan ekleme fonksiyonları Faz 3'te, bağlantı kodu üret/kullan Faz 10'da.
- **Yerel test notu:** `db reset` sonrası Realtime birkaç saniye geç açılıyor; test bunu bekliyor (her denemede yeni istemci).
- **Sıradaki adım:** **Faz 2 — Giriş** planını Ramazan'a sun, onay al.

## 2026-12-07 — Faz 0 — Kurulum tamamlandı

- **Repo iskeleti (npm workspaces):** `apps/mobile` (Expo SDK 58, RN 0.88, Expo Router, TypeScript; açılışta "Bayi girişi / Çiftçi girişi", seçim cihazda hatırlanır, bayi 5 sekme / çiftçi 3 sekme yer tutucu, "Rol değiştir" Diğer/Profil'de; seçilen tasarım renkleri + Inter), `apps/web` (Vite + React iskelet), `packages/shared` ("2,5 kg/dekar" Türkçe biçimlendirme, üye no, roller), `packages/i18n` (tüm metinler), `packages/theme`, `packages/supabase-client` (secret/service_role anahtarını reddeder).
- **Supabase:** proje `savran-arazi-takip` açıldı (ref `votuyrcowabiflosbqxn`, Frankfurt, ücretsiz plan, 0 $). İlk migration (`private` şeması) yerelde ve uzakta uygulandı. Yerel geliştirme Docker ile çalışıyor; pgTAP 4/4 geçti.
- **CI (`.github/workflows/ci.yml`):** gizli anahtar taraması, "yasaklı terim" taraması, ESLint, Prettier, tip, Vitest (49 test), web derleme, Expo web çıktısı; ayrı iş: Supabase start + db reset + pgTAP.
- **Yeni karar (KARARLAR madde 19):** Anlık senkron — bir cihazda yapılan işlem diğer telefonlarda ve bilgisayarda yenilemeden görünür (Supabase Realtime). Web sitesine bayi görünümü eklendi. Yol haritasına Faz 1/7/14 maddeleri işlendi.
- **Not:** Uzak migration'lar Supabase MCP `apply_migration` ile uygulanıyor; uygulanan sürüm numarası yerel dosya adıyla eşlenmeli (`list_migrations` ile kontrol).
- **Açık:** Uygulama simgesi/açılış görseli Expo varsayılanı (logo tasarımı sonra). Google OAuth ayarı Faz 2'de.
- **Sıradaki adım:** **Faz 1 — Veritabanı ve güvenlik** planını Ramazan'a sun, onay al.

## 2026-12-07 — Son düzeltmeler

- Toplam miktar kaldırıldı; sadece dekara miktar gösterilir (uygulama + WhatsApp).
- Giriş: e-posta + şifre veya Google. Hesaplar Ramazan adına; Google Play hesabı var, Apple sonra.
- Ürünler: tek mobil uygulama (Android + iPhone, girişte Bayi/Çiftçi seçimi) + web sitesi.
- Düzeltme: "2 mobil uygulama" = Android + iPhone. **Tek uygulama**, girişte Bayi/Çiftçi seçimi, role göre menü.
- İptal edilen planlar listelerde ve aramada görünmez; ayrı "İptal Edilenler" menüsünde.
- Eklendi: Bayi menüsünde **Planlar ekranı** (bugün yazılanlar + tarih filtresi + çiftçi adına göre arama; tüm çalışanlar görür).
- Sıradaki adım: **Faz 0 — Kurulum** planını Ramazan'a sun, onay al, başla.

## 2026-12-07 — Tasarım seçildi

- Ramazan tasarımı seçti: B'nin lacivert üst bandı + C'nin mavi sulama şeritleri ve kalın büyük yazıları (`docs/TASARIM.md`, `docs/tasarim/`).
- Şeker gübre = amonyum sülfat teyit edildi. Potasyum/Fosfor/Kalsiyum vb. listedeki haliyle kalıyor. Repo public kalıyor.
- Sıradaki adım: **Faz 0 — Kurulum** planını Ramazan'a sun, onay al, başla.

## 2026-12-07 — Başlangıç (claude.ai sohbeti)

- Yapıldı: Kapsam incelendi, kararlar alındı, dokümanlar yazıldı (CLAUDE.md, KARARLAR, KAPSAM, GUBRE_KATALOGU, YOL_HARITASI, TASARIM).
- Ekran tasarımı için 3 görsel yön hazırlandı (claude.ai Design artifact'ı); Ramazan seçecek.
- Kod yok.
- Açık sorular: `KARARLAR.md` → "Açık sorular" (giriş yöntemi, mağaza hesapları, belirsiz katalog kalemleri, birimler, repo görünürlüğü).
- Sıradaki adım: Tasarım yönü seçilince `TASARIM.md`'ye işle, sonra **Faz 0 — Kurulum** planını Ramazan'a sun, onay al.
