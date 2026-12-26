# Yol haritası

Fazlar sırayla yapılır. Her faz: plan → onay → branch → kod + test → PR → testler geçince merge → `ILERLEME.md` notu. `[ ]` bekliyor, `[x]` bitti.

## Mart 2027 planı (Ramazan, 2026-12-16 — fikir; Mart 2027'den önce başlanmaz, ayrıntı `ISTEKLER.md` 24–25)
- [ ] Yurt dışı: İngilizce → İspanyolca → Hollandaca → Fransızca; farklı mağaza adı; marka yerine etken madde / içerik
- [ ] Toprak analizi değerleri (sade, elle giriş, fotoğrafsız)

## Ramazan'ın istekleri 2026-12-12/13 (hepsi yapıldı — APK android-v28; ayrıntı `ISTEKLER.md`, KARARLAR 57–63)
- [x] İlaç Bilgisi: "Son ilaçlama ile hasat arası", "Hıyar" (#44)
- [x] Gübre Karışımı bölümü (bayi, çiftçi, web)
- [x] Gübre seçiminde "Sık kullanılanlar" (son 30 gün)
- [x] Yararlı böcek bilgisi yalnız biberde + "kesin değildir" uyarısı; canlı veri yüklü (#44, #45)
- [x] Harita renkleri 4 durum (mavi/sarı/kırmızı/siyah), gün sınırları bayi ayarında; ziyaret süzgeci 2×2 (#45)
- [x] Web'den plan gönderme (WhatsApp + Çiftçiye gönder), katalog kategori düğmeleri (#46)
- [x] Kayıtsız çiftçi planı (#47)
- [x] Bayi / Danışman girişi ve başvuruda tür (#48)
- [x] Hareketli açılış ekranı (#49)

## Toplu düzeltme listesi 4 (Ramazan, 2026-12-09 — not; Ramazan "başla" demeden yapılmaz)
- [x] **Ziyaret süzgeci gizli menü gibi** (2026-12-13: 4 durum, haritayla aynı) (Ramazan): "Tümü · Hiç gidilmeyen · 7+ gün gidilmedi" tek satıra sığmıyor, "7+ gün gidilmedi" alt satıra düşüyor; gün seçenekleri (3 · 7 · 15 · 30 · Başka) yalnız "7+ gün"e basınca çıkıyor, seçimden sonra gizleniyor → ne olduğu anlaşılmıyor. Süzgeç tek satıra sığmalı (kısa adlar ya da yatay kaydırma) ve gün seçimi görünür, anlaşılır olmalı (ör. "Gidilmeyen: 7 gün ▾" gibi tek düğme ya da her zaman görünen gün seçimi)
- [x] **Bölmeli seçim satıra sığmayınca** (2026-12-13: Ziyaret 2×2, katalog 2 sütun; Çiftçiler 360 px'te sığıyor) ikinci satıra kayıyor (Ziyaret, Çiftçiler, katalog): tüm ekranlarda kontrol
- [x] **Gübre kataloğu / gübre seçimi kategori düğmeleri** (2026-12-13) eski görünümde kaldı (kalın çerçeveli yuvarlak düğmeler) → yeni bölmeli görünüm
- [x] Sitede plan sayfasına "Çiftçiye gönder" / "WhatsApp ile paylaş" — Ramazan 2026-12-13 (yapıldı)

## Toplu düzeltme listesi 3 (Ramazan, 2026-12-09 — öneriler, seçim bekliyor)
Ayrıntı ve kaynaklar: `docs/tasarim/modern-kullanim-onerileri.md`. Ramazan seçer, "başla" deyince toplu yapılır.
- [x] **Formül satırı hiçbir yerde gösterilmez (Ramazan kararı, 2026-12-09):** gübrenin altında formül yazmaz — yalnız ad (ör. "Potasyum nitrat", "Kalsiyum nitrat"; adı zaten formül olan "20-20-20" olduğu gibi kalır). Plan ekranı, plan yazma, katalog, web, çiftçi ekranları; WhatsApp metni de kontrol edilecek.
- [x] **Hata (Ramazan, 2026-12-09):** plan üst bandındaki Tarih / Alan / Durum sütunları dar ekranda kelime ortasından kırılıyor ("8.12.202 / 6", "Uygulam a + Whats App"). Tarih tek satır sığmalı; durum bantta değil altta etiket olarak gösterilmeli.
- [x] **Uygulama simgesi** eskiydi (logo yalnız uygulama içindeydi) — PR #35'te düzeltildi.
- [x] Çiftçi tarafı yazı boyutu varsayılanı bayi gibi Normal olacak; isteyen "Yazı boyutu"ndan büyütür (Ramazan, 2026-12-09).
- [x] **Görünüm yenileme (araştırma yapıldı, yön seçimi bekliyor):** A sade/aydınlık · B lacivert kimlik · C doğa yeşili. Yeni özellik eklenmeyecek (Ara/WhatsApp kısayolu yok); yalnız görünüm ve kullanım kolaylığı. Görseller sohbette gönderildi.
- [x] Tarih takvimden seçilir, dokununca liste gelir (Planlar, ekim tarihi, sezon başlangıcı) — PR #33
- [x] Bayi gezinme: alt çubuk (Planlar · Çiftçiler · Ziyaret · Harita) + Menü (ikincil işler) — NN/g: gizli menü bulunabilirliği düşürür
- [ ] Müşteri / arazi / gübre seçimi alttan açılan panelde (arama + liste)
- [x] Tek seçimlik filtreler bölmeli düğme (Tümü | Uygulamada | Bağlı değil; kg | L)
- [x] Sağ altta sabit "+ Yeni plan" düğmesi
- [x] Arama çubuğu: büyüteç + ✕ temizle
- [x] İşlem sonucu altta kısa bildirim şeridi (gerekirse "Geri al")
- [x] İptal onayı ortada onay penceresi
- [x] Aşağı çekip yenile + yüklenirken iskelet kartlar
- [ ] Ana düğmelerde simge + yazı

## Toplu düzeltme listesi 2 (Ramazan'ın telefon denemesi, 2026-12-08 — toplu yapılacak)
Ramazan: "Her dediğimi aynı anda yapma, not al, toplu yaparız." Liste birikir; Ramazan "başla" deyince hepsi tek seferde yapılır, test edilir, yeni APK çıkar. **2026-12-09: hepsi yapıldı (KARARLAR 54–55).**
- [x] Planın durumunda nasıl gönderildiği: "Uygulamaya gönderildi" / "WhatsApp'ta paylaşıldı" / "Uygulama + WhatsApp" (KARARLAR 36 değişir) — *taslak hazır*
- [x] Geri tuşu en üstte, sabit ("‹ Geri"); alttaki "Geri" yazıları kalkar — *taslak hazır*
- [x] Bayi açılış ekranı **Özet**: bugün yazılan/gönderilen plan, bu ay, gönderilmeyi bekleyen, çiftçi/bağlı/arazi, ziyaret uyarıları — *taslak hazır, test sürüyor*
- [x] "Yeni gübreleme planı" düğmesi (Planlar + Özet): önce müşteri, birden çok arazisi varsa arazi seçimi — *taslak hazır*
- [x] Hata: bayi sahibi çiftçi rolüne geçince bayinin arazileri "Arazilerim"de görünüyor → yalnız kendisine bağlı kayıtlar — *taslak hazır*
- [x] Arazi detayında Konum kartındaki "… tarihinde işaretlendi" yazısı kaldırılacak
- [x] **Özet'te her sayı tıklanır, ilgili listeye gider** (Ramazan): bugün yazılan → bugün yazılan planlar listesi; bugün gönderilen → bugün gönderilenler (hangi çiftçiye hangi plan); gönderilmeyi bekleyen → taslaklar; çiftçi → çiftçi listesi; uygulamaya bağlı → bağlı çiftçiler; hiç gidilmeyen / 30+ gün → o arazilerin listesi
- [x] **Özet'te çalışan bazında bugün yazılan plan sayısı** (ör. "Ayşe: 3 plan"); tıklayınca o çalışanın bugün hangi çiftçiye hangi planı yazdığı/gönderdiği listesi
- [x] **Ziyaret süresi 30 gün yerine 7 gün** (Ramazan: seracılıkta 30 gün olmaz): Ziyaret sekmesi filtresi, Özet'teki uyarı, Harita iğne renkleri (7+ gün turuncu) ve kırmızı yazı 7 güne iner (KARARLAR 37/40 değişir)
- [x] **Ziyaret süresi bayinin seçtiği gün sayısına göre:** Ziyaret sekmesinde "… günden uzun gidilmeyen" filtresinde gün sayısını bayi kendisi yazar/seçer (varsayılan 7); liste en uzun süredir gidilmeyenden başlar
- [x] **Uygulama içinde "Yazı boyutu" ayarı** (Ramazan: yazılar ona büyük geliyor): bayide Menü → Yazı boyutu, çiftçide Profil → Yazı boyutu: Normal · Büyük · Çok büyük; seçim telefonda hatırlanır. Şu an uygulama telefonun yazı boyutu ayarına uyuyor; varsayılan boyutlar ileri yaştaki kullanıcı için bilerek büyük (TASARIM.md)
- [x] **Arazi detayındaki "Düzenle" belirsiz** (Ramazan: sadece ekim tarihini düzeltecekmiş gibi duruyor): adı **"Araziyi düzenle"** olacak; arazi bilgileri (ad, alan, ekili ürün, çeşit, ekim tarihi, not) tek kartta toplanıp düğme o kartın içine/hemen altına gelecek
- [x] **"Konumu işaretle" + "Haritada düzelt" tek düğme: "Konumu belirle"** (Ramazan: biri fazla gibi): harita telefonun o anki konumuyla açılır, iğne orada; araziysen "Bu konumu kaydet", değilsen iğneyi sürükle. Kayıtlı konum varsa o da görünür. Arazi ekranında Yol tarifi + Konumu belirle kalır (Claude önerisi; Ramazan itiraz etmezse)
- [x] **Tasarım (toplu işle birlikte — Ramazan, 2026-12-08):** örnek görseller `docs/tasarim/ornek-2026-12-08/`. Lacivert + mavi kalır (logoyla uyumlu); **fotoğraf yok**; kartlar ince çerçeveli, tek düğme/kart sistemi; logo üst bantta
- [x] **Bayi açılış ekranı = Gübreleme Planlaması** (Özet ayrı sekme değil): en üstte "Yeni gübreleme planı", altında tıklanır sayılar (bugün yazılan / gönderilen / bekleyen), bugünkü planlar listesi (durum etiketiyle), çalışanlar · bugün, çiftçi / uygulamada / 7+ gün gidilmedi
- [x] **Yazı boyutu:** bayi tarafı normal boyut (bir kademe küçülür) + kendisi büyütebilir; çiftçi tarafı büyük yazı
- [x] **Menü:** bayide soldan açılan menü (☰) mi, alt menü mü — karar: bayide soldan açılan menü, çiftçide alt sekmeler (KARARLAR 55)
- [x] **Tanıtım sayfası (web):** fotoğrafsız; tek cümle + "Uygulamayı indir (Android)" / "iPhone'da aç" / "Giriş yap" + 4 kısa özellik + "Bayi başvurusu yap" (örnek 5)
- [x] **Çiftçi plan ekranında birden çok sulama uyarısı** (Ramazan): planda 2+ sulama varsa en üstte, bandın hemen altında koyu renkli, kalın yazılı uyarı: "Bu planda 2 sulama var. Hepsini görmek için aşağı kaydırın ↓" (renk: **koyu turuncu** — Ramazan onayı). Son sulamanın altında "Planın sonu"
- [x] **Çiftçide hep en yeni plan görünsün, eskiler arşivde** (Ramazan): Planlarım'da her arazi için yalnız **son gönderilen plan** en üstte görünür; aynı araziye yeni plan gönderilince öncekiler **"Eski planlar"** bölümüne iner (silinmez, süre sınırı yok). "Eski planlar"a dokununca liste açılır, plana dokununca görüntülenir. Bayinin Planlar listesi değişmez (tarihe göre hepsi)
- [x] **Plan ekranı (çiftçi + bayi) düzeni** (Ramazan): (a) her sulamanın şerit rengi farklı (1. Sulama mavi, 2. Sulama başka renk, 3. Sulama başka…) — ayırt edilsin; renkler yüksek kontrastlı, sıralı ve hep aynı; (b) üstteki lacivert bantta planın **tarihi** (ör. "8 Aralık 2026") — yeni/eski karışmasın; (c) her satırdaki "/dekar" kalkar, sulama şeridinin sağına bir kez **"dekar başına"** yazılır; altta yalnız rakam ve birim ("2,5 kg"). WhatsApp metni değişmez ("2,5 kg/dekar")

## Faz 0 — Kurulum
- [x] Görsel tasarım yönü seçimi (`TASARIM.md`)
- [x] Repo iskeleti: `apps/mobile` (Expo, TypeScript, Expo Router; Android + iPhone), `apps/web`, `packages/`, `supabase/`; ESLint/Prettier, `.gitignore`, `.env.example`
- [x] Supabase projesi (onay ile; `savran-arazi-takip`, ücretsiz), migration klasörü, yerel geliştirme (Docker), pgTAP testleri
- [x] GitHub Actions: lint + tip + test + gizli anahtar ve yasaklı terim taraması + veritabanı testi

## Faz 1 — Veritabanı ve güvenlik
- [x] Tablolar: profiles (üye no sequence), dealers, dealer_members (owner/employee), farmers (bayi kaydı), farmer_links, link_codes, fields, seasons, products (merkezi + bayi), fertilization_plans, plan_versions, plan_stages, plan_items, plan_shares, visits, push_tokens, notifications, platform_admins, admin_audit_log
- [x] RLS politikaları + otomatik izolasyon testleri (pgTAP, 227 test)
- [x] Gönderilmiş sürümü değiştirmeyi engelleyen kısıt/trigger
- [x] **Anlık senkron altyapısı:** ilgili tablolar `supabase_realtime` yayınına eklenir; RLS ile yalnız yetkili satırların değişikliği yayınlanır (uçtan uca Realtime testi CI'da)

## Faz 2 — Giriş
- [x] Giriş yöntemi kararı: e-posta + şifre veya Google hesabı
- [x] Açılış ekranı: "Bayi girişi" / "Çiftçi girişi" seçimi, cihazda hatırlama, rol değiştirme
- [x] Supabase Auth: e-posta/şifre + Google OAuth, şifre sıfırlama (6 haneli kod); role göre menüler; web bayi girişi; Resend e-postası

## Faz 3 — Bayi ve çalışan
- [x] Bayi başvurusu (form) + yönetici onayı (web "Bayi başvuruları"), tek sahip, çalışan ekleme (üye no)/çıkarma, bayi bilgileri; onaysız bayi yazamaz

## Faz 4 — Çiftçi kaydı
- [x] Çiftçi ekle/listele/ara (ad + telefon araması, mükerrer telefon uyarısı, düzenle, canlı liste)

## Faz 5 — Arazi
- [x] Arazi ekle/düzenle, sezonlar (çiftçi detayında "Araziler"; çiftçi rolünde "Arazilerim")
- [x] "Konumu işaretle" (ön plan GPS, doğruluk ± m) — iğne düzeltme Faz 12'ye taşındı
- [x] "Yol tarifi" butonu (Android + iOS)

## Faz 6 — Gübre kataloğu
- [x] Seed verisi (`GUBRE_KATALOGU.md`, 32 ürün), kategori → ürün seçimi (ortak `CatalogList`), bayi ürünleri (ekle/düzenle/kaldır)

## Faz 7 — Gübreleme planlaması
- [x] Plan oluşturma: 1./2./3. Sulama aşamaları, kalemler (ürün + dekara miktar + birim; toplam yok)
- [x] Sürümleme, iptal, iptal edilenler bölümü
- [x] **Planlar ekranı:** bayinin tüm planları; varsayılan "Bugün", Bugün/Dün/Tarih seç filtresi, çiftçi adına göre arama, satırda çiftçi/arazi/ürün/yazan çalışan/saat/durum; sahip ve tüm çalışanlar görür; **iptaller hariç**
- [x] **İptal Edilenler menüsü** (bayide Diğer altında; çiftçide Planlarım içinde ayrı bağlantı): tarih + çiftçi araması, sadece görüntüleme
- [x] Miktar biçimlendirme birim testleri (Faz 0'da `packages/shared`)
- [x] **Canlı güncelleme:** Planlar ekranı ve plan detayı Realtime dinler; başka cihazda yazılan plan yenilemeden görünür (Android ↔ iPhone ↔ web)

## Faz 8 — WhatsApp paylaşımı
- [x] "WhatsApp ile Paylaş" → rehberden kişi seçimi, hazır metin
- [x] Yoksa sistem paylaşım menüsü
- [x] Paylaşım kaydı, "GÜNCELLENDİ" başlığı, metin snapshot testleri

## Toplu düzeltme listesi (Ramazan, 2026-12-08 — Faz 9'dan sonra birlikte yapılacak)
- [x] Birimler yalnız **kg** ve **L**; g ve ml kaldırılır (veritabanı kısıtı + arayüz). Yeni kalemde birim her zaman **kg** gelir (katalogdaki varsayılan birim kullanılmaz — ürünlerin birimi bilinmiyor); bayi isterse L seçer.
- [x] Ekranlarda **"WhatsApp'ta paylaşıldı"** durumu gösterilmez (liste, detay, durum etiketi). Paylaşım kaydı arka planda kalır.
- [x] Ekranlarda **"Sürüm 1 / Sürüm 2"** gösterilmez; güncellenmiş planda yalnız **"Güncellendi"** yazar (bayi ve çiftçi ekranları, sürüm listesi). WhatsApp metninin başı da yalnız **"GÜNCELLENDİ"** olur.
- [x] WhatsApp Business ile ayrı test gerekmez (bayi "WhatsApp ile Paylaş" der, rehberindeki kişiye atar).

## Faz 9 — Ziyaret takibi
- [x] Ziyaret = yeni plan yazılması (KARARLAR 37), son ziyaret, kaç gün, hiç ziyaret edilmeyenler, arazi ziyaret geçmişi

## Faz 10 — Çiftçi menüleri (aynı uygulama, çiftçi rolü)
- [x] Bağlantı kodu / QR / link (4 rakam, 30 dakika, tek kullanımlık — KARARLAR 38)
- [x] Planlarım, Arazilerim, Profil (bağlı bayiler + "Başka bayi ekle"); çoklu bayi (görüldü kaydı yok — KARARLAR 20)

## Faz 11 — Push bildirimleri
- [x] Expo Push, izin akışı, token yönetimi (sunucu + uygulama kodu; gerçek telefonda deneme Expo/Firebase hesabı bağlanınca)
- [x] Plan gönderilince bayi adıyla bildirim, dokununca plan açılır
- [x] Bildirim kuralı (KARARLAR 34): ilk gönderimde anında; ilk gönderimden sonraki 24 saat içindeki düzeltmelerde yok; 24 saatten sonra gönderilen düzeltmede yeni bildirim; iptalde yok — sunucuda kontrol + test
- [x] Tekrar gönderim engeli (teslimde kilitli üstlenme — KARARLAR 48)
- [x] Expo projesi (EAS, @rmznsvrn/savran-arazi-takip) + Android için Firebase (FCM V1 anahtarı Expo'da)
- [ ] Gerçek telefonda push denemesi (APK kurulunca)

## Faz 12 — Harita ve rota
- [x] Harita altyapısı kararı: MapLibre + OpenFreeMap (ücretsiz, anahtarsız — KARARLAR 40)
- [x] Haritada iğne sürükleyerek konum düzeltme (Faz 5'ten taşındı)
- [x] Uygulama içi harita, arazi iğneleri
- [x] Ziyaret durumuna göre renkler
- [x] Seçilen arazilerle çok duraklı yol tarifi (en fazla 10, en yakından sıralı)

## Faz 13 — Bayinin özel push mesajı — İPTAL (KARARLAR 41)
- [x] ~~Bayi kısa metin yazar, seçili çiftçiye gönderir~~ — yapıldı, sonra Ramazan'ın kararıyla kaldırıldı

## Faz 14 — Web ve yönetici paneli (arazi.aisaasavran.com)
- [ ] Tanıtım sayfası — en sonda tasarımla birlikte (KARARLAR 31/49, "Son" bölümü)
- [x] **Bayi web görünümü:** bayi bilgisayardan giriş yapar; Planlar · Çiftçiler (→ çiftçi → arazi) · Ziyaret · Harita · İptal Edilenler, salt okunur, canlı (Realtime) — KARARLAR 42
- [x] Yönetici paneli: başvuru onayı, bayiler (askıya al / yeniden etkinleştir), merkezi katalog, üye no arama, erişim kayıtları
- [x] Yönetici paneli: **Çiftçiler** (bütün bayiler, yalnız okuma — KARARLAR 43)
- [x] Yönetici paneli: **Abonelik** (kontrol anahtarı, dönem ekle/sil, bayi durumları — KARARLAR 47)

## Faz 15 — Abonelik
- [x] Aylık/yıllık, ücretsiz tanımlama, süre bitince salt okunur mod (KARARLAR 47; ödeme uygulama dışında, yönetici tanımlar)
- [x] Abonelik kontrolü anahtarı (varsayılan kapalı — pilot)
- [x] Bayi telefonunda uyarı şeridi (bitti / son 7 gün) + Diğer → Abonelik ekranı
- [ ] Abonelik kontrolünü açmak — **yalnız Ramazan söyleyince** (en az 2–3 ay kapalı — KARARLAR 50)

## Faz 16 — Test ve pilot
- [x] **Müşteri gibi uçtan uca kontrol (Claude — KARARLAR 51):** bütün akışlar sıfırdan (yeni bayi kaydı → başvuru → onay → çalışan → çiftçi/arazi → plan → paylaşım; çiftçi kaydı → bağlantı kodu → Planlarım; yönetici paneli; iki cihaz canlı), ekran görüntülü; kalıcı otomatik test olarak CI'a (`npm run test:e2e`, 42 adım)
- [ ] Ramazan'ın telefon kontrolleri (push, GPS, WhatsApp, QR, APK güncellemesi, büyük yazı, iPhone web sürümü)
- [ ] Eski/küçük ekranlı Android, iOS, büyük yazı boyutu, yaşlı kullanıcı testleri
- [x] Çoklu bayi / çoklu çiftçi senaryoları (2026-12-15: iki bayili çiftçi, bayiler arası görünürlük, kayıtsız çiftçi, bayi değiştiren çalışan — sızıntı yok; çalışan daveti eklendi, KARARLAR 73)
- [x] **Müşteri gözüyle kullanılabilirlik incelemesi** (2026-12-15, KARARLAR 74)
- [x] **Android APK** — GitHub'da derlenir, Release olarak yayınlanır (KARARLAR 44/46)
- [x] Uygulama içi güncelleme: açılışta "Yeni sürüm hazır — Güncelle" (KARARLAR 46)
- [x] Push için Firebase (FCM) bağlantısı — Ramazan'ın Google hesabıyla
- [ ] Google Play yayını — kapalı test hazırlandı (2026-12-15, KARARLAR 75); 12 kişi / 14 gün → üretim başvurusu
- [x] iPhone testi için uygulamanın web sürümü: arazi.aisaasavran.com/uygulama (KARARLAR 45)
- [x] **iPhone uygulaması:** Apple Developer hesabı → EAS ile iOS derlemesi → TestFlight testi → App Store yayını (2026-12-21: iOS 1.0 onaylandı, yalnızca Türkiye'de yayında)
- [x] Satışlarım + ISTEKLER 28–35 canlıda (2026-12-21, PR #110; iPhone'a otomatik güncellemeyle)
- [x] App Store Connect → App Privacy: "Other Financial Info" (Satışlarım) ve "Device ID" (bildirim jetonu) yayınlandı (2026-12-21)
- [ ] Google Play → Veri güvenliği: Satışlarım için "Diğer finansal bilgiler" (kapalı test bitince, yeni Android sürümüyle birlikte; önce değil)
- [ ] Build 10 mağaza sürümü (`BUILD10.md`): ödeme modülü, Yardım, iPhone QR (Universal Links); mağaza açıklamasına Satışlarım

## Son — Tasarım: mobil uygulama + web sitesi (Ramazan, 2026-12-08 — KARARLAR 49)
Bütün özellikler bittikten sonra yapılır.
- [ ] AI SaaSavran reposundaki tasarım dosyalarını incele (yalnız okuma), `TASARIM.md` ve KARARLAR 31 ile karşılaştır
- [ ] Ramazan'a kısa öneri sun, onay al ("AI SaaSavran ile aynı ton kullanılmaz" kuralını netleştir)
- [ ] Logo: taslağı (`docs/tasarim/logo-taslak.png`) vektöre çevir, tam logo + sade simge (TASARIM.md "Logo")
- [ ] Mobil uygulama ekranları ve görselleri (simge, açılış görseli dahil)
- [x] Web sitesi: tanıtım sayfası, 7 dil (2026-12-26, KARARLAR 119)
- [ ] Web sitesi: bayi görünümü, yönetici paneli
- [ ] Hedef kullanıcı kuralları: büyük yazı, büyük dokunma alanı, az menü
