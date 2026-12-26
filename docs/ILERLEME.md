# İlerleme ve devir notları

Her oturum sonunda en üste tarihli not ekle: yapılanlar, kalanlar, açık sorunlar, sıradaki adım.

---

## 2026-12-26 (gece) — Rehber sayfaları (yalnız site) (KARARLAR 120)

- `/rehber/` ve 5 Türkçe yazı: bayi programı seçimi, çiftçi/arazi takibi, sera gübreleme planı, aynı tanka konmayan gübreler, planı WhatsApp'tan gönderme. Yazılar `docs/rehber/*.md`, liste `apps/web/src/guide-pages.ts`, üretici `scripts/build-guide.mjs`. Yeni yazı = md dosyası + listeye bir satır.
- Tanıtım sayfasında (Türkçe) ve sayfa altında bağlantı, site haritasında kayıt. Uygulama değişmedi, güncelleme gitmez.
- **Sonra:** Google Search Console (site haritasını bildirme, aranan kelimeleri görme); hangi yazının okunduğuna göre yeni yazılar.

## 2026-12-26 (akşam) — Tanıtım sayfası, Google ve yapay zekâ (yalnız site) (KARARLAR 119)

- **Site:** oturum yokken `/` artık tanıtım (Türkçe), `/en/ /es/ /de/ /fr/ /pt/ /it/` öteki diller. Giriş `/#/giris`, hesap açma `/#/hesap-ac`; giriş ekranında sarı "Hesabınız yok mu?" kutusu. Metinler `apps/web/src/landing-text.ts`, sayfa `apps/web/src/Landing.tsx`.
- **Arama/yapay zekâ:** `scripts/build-landing.mjs` her dili düz HTML yazar (JavaScript gerekmez), başlık, paylaşım kartı, dil eşleri, schema.org ve `sitemap.xml` ekler; `robots.txt` botlara açık. `/uygulama` linki de paylaşılınca resimli kart verir.
- **Uygulama değişmedi, güncelleme gitmedi** (Ramazan: "uygulamalara güncelleme çıkmasın"). Uygulamanın yeni açılış ekranı hazır ve denendi, `acilis-ekrani` dalında bekliyor (ISTEKLER 48); bu dal `main`e birleşince telefonlara güncelleme gider.
- **3 Şubat 2027'de:** ücretsizlik yazısı ziyaretçide kendiliğinden değişir, ama hazır HTML ancak site yeniden derlenince değişir → o gün main'e herhangi bir gönderim yapılmalı.
- **Sonra:** Google Play yayınlanınca "Android için indir" (`APK_LATEST_URL`) mağaza linki olacak ve Android kurulum sorusu değişecek; soru-cevap sayfaları; Google Search Console.

## 2026-12-26 — Türkiye abonelik fiyatı 799,99 TL (KARARLAR 118)

- App Store'da yalnız Türkiye değişti: 799,99 / 4.399,99 / 7.999,99 TL, 27 Aralık 2026'da başlar (Apple bugünü kabul etmedi); diğer 174 ülke önce/sonra aynı. 599,99'luk kayıtların yerini aldı; Apple kaydında 26 Aralık için geçerli fiyat 1.199,99 / 6.599,99 / 11.999,99 görünüyor.
- Kullanım koşullarında yeni tutarlar. Uygulama güncellemesi yok.
- **Kaldı:** `MONTHLY_PRICE_TRY` 1200 → 800 (yalnız yönetici paneli varsayılanı) sonraki uygulama sürümünde. Google Play'e aynı tutarlar girilecek.

## 2026-12-26 — Sonraki güncelleme listesi (yalnız not, kod değişmedi)

- Liste: `docs/ISTEKLER.md` en altta **"Sonraki güncelleme listesi"**. Yeni eklenen: madde 47, arazide "+ Diğer" ürün düğmesi.
- **Sıradaki adım:** Ramazan "yap" deyince.

## 2026-12-25 (gece) — Amerikan İngilizcesi, bütün ülkelere para birimi, raporlarda gübre adı (KARARLAR 117)

- Uygulama, Yardım, gübre adları ve İngilizce kullanım koşullarında Amerikan yazımı; test İngiliz yazımını yakalar.
- Satışlarım: para birimi telefonun ülkesinden (bütün ülkeler), sezon yokken de doğru; ülke bilinmiyorsa yalnız sayı.
- Raporlar: hazır gübre adları seçili dilde (`Humik asit` → `Humic acid`), web sitesinde de.
- Yerel kopyada ABD, Hindistan, Almanya, Türkiye ve ülkesiz İspanyolca ayarla denendi. Yerel (native) değişiklik yok, otomatik güncellemeyle gider.
- 26 Aralık'ta yayınlanan İngilizce kullanım videolarında eski yazım (Aubergine, colours) görünür.

## 2026-12-25 — Yardım: yeni sorular ve kullanım videosu (KARARLAR 116)

- Bayi/zirai danışman Yardım'ı 20 → 47 soru, 40'ında "Videoda izle"; üstte tüm video. Yalnız Türkiye. `/destek` sayfası da aynı.
- 1.1.0 App Store'da yayında (2026-12-23), CLAUDE.md'deki gönderme yasağı kaldırıldı. Bu, 1.1.0'dan sonraki ilk otomatik güncelleme: 1.0'daki iPhone'lar da yeni kodu alır. Yerel parça karşılaştırması yapıldı (tek yeni modül `expo-iap`, isteğe bağlı yükleniyor); gerçek 1.0 telefonda denenmedi.
- Google Play sürümü (38) otomatik güncellemeden önce derlendiği için bunu sonraki derlemeyle alır.
- Çiftçi Yardım'ı 9 → 22 soru (planlar ve araziler, satışlar, İlaç Bilgisi, karışım, hesap). Sonra çiftçi videosu yapıldı (YouTube VLvdj8h9wwg): 24 soru, 19'unda "Videoda izle".
- **Kaldı (Ramazan: sonra):** yeni soruların öteki dilleri.

## 2026-12-25 — İlaç Bilgisi: hastalık/zararlı adıyla arama (KARARLAR 115)

- Migration `20261225102343_ilac_hastalik_arama` canlıda (canlı veride denendi: "külleme" 0 → 2.806 kayıt): arama anahtarına zararlı/hastalık adları eklendi. Uygulama ve web kodu değişmedi.
- Arama kutusundaki yazı aynı kalır: ekranda hastalık/zararlı yazın denmez (Ramazan, 2026-12-25).

## 2026-12-25 — Türkiye abonelik fiyatı 599,99 TL (KARARLAR 114)

- App Store'da yalnız Türkiye fiyatı değişti (599,99 / 3.299,99 / 5.999,99 TL), 26 Aralık 2026'da başlar; önce/sonra karşılaştırmada diğer 174 ülke aynı. Uygulama güncellemesi yok.
- Kullanım koşulları: Türkçede yeni tutarlar, öteki 6 dilde Türkiye fiyatı kaldırıldı.
- **Kaldı:** `packages/shared/src/subscription.ts` `MONTHLY_PRICE_TRY` hâlâ 1200 (yalnız yönetici paneli varsayılanı); `packages` değişince otomatik güncelleme gittiği için sonraki uygulama sürümünde değişecek. Google Play'e girilecek tutarlar: KARARLAR 118.

## 2026-12-23 (gece) — 1.1.0 (13) Apple incelemesinde, site yayında

- PR #133: build10 → main. Site, 7 dilde kullanım koşulları / gizlilik / yardım yayında (canlıda doğrulandı). OTA bilerek yayınlanmadı.
- **DİKKAT: 1.1.0 App Store'da yayına çıkana kadar main'e `apps/mobile` veya `packages` kodu GÖNDERME.** runtimeVersion hâlâ "1.0.0"; kod gönderilirse otomatik güncelleme yeni kodu, yerel modülü olmayan eski 1.0 uygulamalarına dağıtır.
- **2026-12-23 02:54: Apple incelemesine gönderildi** (Ramazan onayladı): 1.1.0 (13) + abonelik grubu + 3 abonelik. Onaylanınca **kendiliğinden** yayınlanır (AFTER_APPROVAL). App Privacy'ye Purchase History eklendi ve yayınlandı.
- Mac'te TestFlight ile denendi: satın alma, geri yükleme (artık önce cihazdaki kayda bakar, şifre sormaz), Apple ile hesap silme, Google hesap seçimi.
- Denenmeyenler: gerçek iPhone'da QR; Apple sayfasından iptal (yalnız otomatik test); yenileme (24 Aralık 01:42).
- Deneme aboneliği örnek bayiden ayrıldı: "Deneme (abonelik testi, üyesi yok)" (…00d9). Yenileme bildirimi oraya yazılır. İş bitince bu bayi silinebilir.
- Onay gelince: ülkeleri aç (Çin hariç; Çin ek belge istiyor; onaydan önce açılırsa yurt dışı eski 1.0'ı indirir); örnek hesapların şifresini değiştir; Apple reklam kredisi (100 $) **yurt dışında** kullanılacak (Ramazan, 2026-12-23), yurt dışı açıldıktan sonra.
- Sonra (Ramazan onayıyla): canlıdaki `yedek_20261223` şemasını sil; Google Play (~31 Aralık).

## 2026-12-23 — build 10: yeni tasarım (KARARLAR 112, 113)

- Yapıldı: ürün resimleri, ziyaret listesi, plan ekranı, eşit iki düğme, aynı gün gelen planların hepsi açık; mobil ve web birlikte. Harita yuvarlaklarında gün sayısı. Mağaza görüntüleri yeni tasarımla yenilendi (49 adet).
- **7 migration canlıda** (2026-12-23, Ramazan onayladı). Yedek: canlıda `yedek_20261223` şeması (istemciye kapalı; ilaç kartları hariç bütün tablolar, işlev ve kural tanımları). Kişisel veri içerir: build 10 yayınlanıp sorunsuz çalışınca Ramazan'a sorup silinecek.
- App Store 1.1.0 **taslağı** yazıldı: `.github/appstore/` + `magaza-bilgileri.yml` (`.github/appstore/is` dosyasına `N: yaz` yazıp gönder; `durum` yalnız okur). Yayın elle, incelemeye gönderilmedi. Abonelik inceleme resmi (`gorsel/ios/abonelik.jpg`) web çiziminden; TestFlight'tan çekilenle değişecek.
- TestFlight 1.1.0 (10) iç testte (yalnız Ramazan; Mac'te TestFlight). `ios.yml` main dışından basılınca dış gruba/incelemeye göndermez. QR dosyası canlıda (#132).
- **main'e uygulama kodu göndermeyin:** otomatik güncelleme build 10 deneyenlerin telefonuna eski kodu indirir (runtimeVersion aynı).
- Kalan: deneme (abonelik, geri yükle, Apple ile hesap silme; QR için gerçek iPhone), e-posta şablonları, hukuki metin tarihi, gizlilik beyanı (satın alma geçmişi), yayın ülkeleri, incelemeye gönderme (Ramazan'a sorulacak).

## 2026-12-22 (gece) — build 10: Apple bağlantısı ve abonelik yardımı

- Yapıldı: hesap silinince Apple bağlantısı da kaldırılır (KARARLAR 111, `supabase/functions/hesap-sil`); Yardım'a 4 abonelik sorusu (7 dil).
- Apple anahtarı ve sırrı girildi, Apple kabul etti; `hesap-sil` yayında. Kalan: iPhone'da deneme. `abonelik` işlevi artık `_shared/jwt.ts` kullanır, bir sonraki yayında o dosyayla gönder.
- Yapıldı: bidon→tank; 7 dilde mağaza metinleri (`magaza-metinleri.json`, sınırlar testte) ve iPhone görüntüleri (`gorsel/ios/<dil>/`). App Store Connect'e girilmedi.
- Uyumluluk denendi (2026-12-22): canlıdaki uygulama (main) + build 10'un 7 migration'ı → uçtan uca, giriş (85) ve senkron testleri geçti; pgTAP'ta yalnız beklenen farklar (3 Şubat'ta 7 gün deneme, hesap silme bilgisine eklenen alanlar). Canlıda 13 bayi, 17 çiftçi; 2 telefon numarasının başına 0 eklenecek. Canlıya almak Ramazan'ın onayını bekliyor.
- Sıradaki: App Store Connect'e taslak giriş (Mac), 7 migration'ı canlıya alma, TestFlight sürümü. Google Play tanıtım görseli kapalı testten sonra.

## 2026-12-22 (11) — Build 10: 7 dil tamam (`build10`; canlıda değil)

- `packages/i18n`: `es/de/fr/pt/it.ts` (Yardım metin dosyasının içinde, `faq` ile) + `products.*.json`; hepsi `index.ts`'e bağlı.
- Her dilde 19 ekran telefon boyutunda gezildi: Türkçe kalıntı ve taşma yok. Metinleri ana dili konuşan biri okumadı.
- Bildirimler ve kod e-postaları kullanıcının dilinde (migration `20261222220000`); "bugün" yurt dışında telefonun saat
  diliminde (`20261222230000`, KARARLAR 106). E-posta şablonları canlıya henüz yazılmadı.
- Alan birimi: yurt dışında hektar/akre, Türkiye'de yalnız dekar (KARARLAR 107; migration yok).
- Ülkeye göre sponsor (migration `20261222240000`, KARARLAR 108).
- ABD'de kilo yerine lb (KARARLAR 109).
- iPhone QR'ı uygulamayı doğrudan açar (KARARLAR 110); gerçek iPhone'da yeni derlemeyle denenecek.
- Kullanım koşulları (abonelik, ortak), gizlilik ve destek 7 dilde; bağlantılar ekrandaki dile gider. Satışlarım'da lb.
- **Sıradaki adım:** hesap silmede Apple bağlantısını iptal, mağaza yazıları, TestFlight.

## 2026-12-22 (10) — Build 10: dil altyapısı ve İngilizce (`build10`; canlıda değil)

- `packages/i18n`: `en.ts`, `help.en.json`, `products.en.json`, `setLang`; `shared/locale.ts`; mobil `lib/language.tsx` + `app/language.tsx`;
  web `language.ts` + sayfa altında dil seçimi (yönetici her zaman Türkçe). 20 ekran İngilizce gezildi: Türkçe kalıntı ve taşma yok.
- **Sıradaki adım:** ES, DE, FR, PT, IT; sonra bildirim/e-posta dili, saat dilimi, alan birimi, ülkeye göre sponsor, iPhone QR.

## 2026-12-22 (9) — Build 10: ülke seçimi ve Ortak rolü (`build10`; canlıda değil)

- Ülke: `components/CountryField.tsx`, `packages/i18n/src/countries.json` (7 dilde ad), `shared/country.ts`. Web başvurusu ve yönetici paneli de.
- Ortak: migration `20261222210000_ortak_rolu`, pgTAP 38; `managesDealer()` ile sahip/ortak ekranları; hesap silmede devir.
- `getFarmer` telefonu artık okurken biçimlemez; eski 10 haneli kayıtları `ulke_ve_deneme` migration'ı düzeltir (canlıda 2 kayıt).
- **Sıradaki adım:** 7 dil; sonra ülkeye göre sponsor ve alan birimi, iPhone QR.

## 2026-12-22 (8) — App Store abonelikleri kuruldu; tarih aralığı canlıda

- App Store Connect'te 3 abonelik (taslak), bildirim adresleri, Supabase'de Apple anahtarı ve `abonelik` işlevi hazır. Uydurma
  abonelik numarasına Apple "bulunamadı" dedi (anahtar geçerli). **Gerçek satın alma denenmedi**; TestFlight derlemesi gerekir.
- "2 ay bedava / %8 indirimli" yazıları artık mağazanın o ülkedeki fiyatından hesaplanır (`storeSaving`).
- PR #131 canlıda: "Tarih aralığı" (ISTEKLER 46); migration `20261222170000_plan_tarih_araligi` canlıya uygulandı.
- **Sıradaki adım (Mac gerektirmeyen):** ülke alanı, 7 dil, Ortak rolü, iPhone QR.

## 2026-12-22 (7) — Build 10: mağaza aboneliği kodu (`build10` dalı; canlıda değil)

- Migration `magaza_aboneligi`, Edge Function `abonelik`, uygulamada `lib/store.ts` + Abonelik ekranı + `SubscriptionGate`.
  Birim testleri (sahte Apple/Google), pgTAP 36, tarayıcıda sahte mağazayla ekran. Gerçek mağazada **denenmedi** (anahtar yok).
- Yurt dışı adı "Savran Field" (simge altı) hazır. Sürüm 1.1.0; `runtimeVersion` "1.0.0" sabit.
- **Sıradaki adım (Mac gerektirmeyen):** ülke alanı, 7 dil, Ortak rolü, iPhone QR.
## 2026-12-22 (6b) — Yavaş internet ve kayan düğme düzeltmesi

- `useRetryWhile`: kopmadan sonra cevabı 5 sn'den uzun süren bağlantıda ekran açılmıyordu; artık bağlantı yoklanır, yükleme beklenir.
- Çiftçi sayfasında "Uygulamaya bağla" kartı sayfayla birlikte gelir (sonradan gelip alttaki düğmeleri itiyordu).

## 2026-12-22 (6) — Kullanıcı deneyimi denetiminin düzeltmeleri (ISTEKLER 44)

- **İnternet hatası "kayıt yok" sayılmaz:** `lib/auth.tsx` (`failed`), `components/ConnectionGate.tsx`, `lib/load.ts` (`useLoad`),
  `lib/retry.ts` (5 sn'de bir yeniden dener), `components/LoadingScreen.tsx`. `getField` / `getFarmer` hatada hata fırlatır.
- Form uyarısı Kaydet'in üstünde; yazılan varken Geri sorar (`components/LeaveGuard.tsx`); geçmiş yoksa Geri ana ekrana
  (`lib/back.ts`). Plan düzenleyip kaydedince Geri aynı planı yeniden açmaz. Yeni plan → arazi eklenince liste tazelenir.
- Yerel modül ve migration yok → otomatik güncelleme. Tarayıcıda denendi; gerçek iPhone'da denenecek.
- **Yurt dışı adı (Ramazan, 2026-12-22):** Türkiye'de "Savran Arazi Takip" kalır, yurt dışında uygulamanın adı farklı
  olacak; ad seçilmedi (öneri + mağazada aynı ad kontrolü build 10'da).
- **Sıradaki adım:** `build10` dalı (PR #128): abonelik ekranı ve mağaza ödemesi.

## 2026-12-22 (5) — PR #126 canlıda; build 10 kapsamı büyüdü (KARARLAR 101)

- PR #126 (çalışan düğmesi, Geri, klavye) birleşti; otomatik güncelleme ve site yayında. Gerçek iPhone'da denenecek.
- Ramazan ödemesiz ara sürümden vazgeçti: ödeme, 7 dil, yurt dışı ayarları ve Ortak rolü tek sürümde.
- **Sıradaki adım:** Ramazan "başla" deyince build 10.

## 2026-12-22 (4) — Çalışan düğmesi, üç renk, her yerde Geri, klavye (ISTEKLER 43, KARARLAR 100)

- İlk ekranda üç düğme; çalışan hesabını açınca doğrudan üye numarasını görür. Seçim cihazda ayrı anahtarda
  (`savran.role.employee`); rol yine `dealer`, sunucu değişmedi.
- Geri: `lib/tab-back.ts` (alt menü ekranları + "Diğer" panelini yeniden açma), `components/EdgeSwipeBack.tsx` (iPhone).
  Çiftçi / arazi detayında Geri artık gelinen ekrana döner; konum kaydedince arazi ekranı iki kez açılmaz (`dismissTo`).
- Klavye: `lib/keyboard.ts` (kaydırınca kapanır), `components/KeyboardDone.tsx` (iPhone "Klavyeyi kapat").
- Yerel modül ve migration yok → iPhone'a otomatik güncellemeyle; Android sonraki derlemeyle.
- **Gerçek iPhone'da denenecek:** klavye üstündeki düğmenin yeri, soldan kaydırma (tarayıcı testi bunları göremez).
- **Sıradaki adım:** Ramazan'ın onayı. Ayrıca ödeme olmadan küçük mağaza sürümü önerildi (ilk açılışta eski ekran
  görünmesin); Ramazan karar verecek.

## 2026-12-22 (3) — Çalışma kuralları CLAUDE.md'ye yazıldı

- Yalnız not: test, araştırma ve ek iş kuralları (CLAUDE.md bölüm 6). Kod değişmedi.
- **Sıradaki adım:** Ramazan "başla" deyince build 10.

## 2026-12-22 (2) — Yalnız not değişince uzun testler atlanır

- `scripts/ci-kod-degisti.sh`: değişenler yalnız `docs/` ve `*.md` ise veritabanı ve uçtan uca testleri "skipped" olur. Kod
  değişince ya da emin olunamazsa hepsi çalışır.
- CI'da ara sıra görülen "address already in use" (54324) için Supabase kapıları ayrıldı.
- **Sıradaki adım:** Ramazan "başla" deyince build 10.

## 2026-12-22 — "Ortak" rolü build 10 listesine alındı (ISTEKLER 42)

- Yalnız not; kod değişmedi. Ortak abonelik alabilir; sahip hesabını silerse bayi ortağa geçer (KARARLAR 99). Ayrıntı: `docs/BUILD10.md` madde 9. O zamana kadar ortak çalışan olarak eklenir.
- **Sıradaki adım:** Ramazan "başla" deyince build 10.

## 2026-12-21 (gece, 2) — Yardım bölümü (ISTEKLER 41)

- Uygulamada **Yardım**: bayide Diğer → Yardım, çiftçide Profil → Yardım. Her rol kendi sorularını görür; soruya dokununca
  cevap açılır, en altta info@aisaasavran.com. Metinler tek yerde: `packages/i18n/src/help.json`.
- Sitedeki `/destek` aynı dosyadan üretilir (`build-legal.mjs`); site altına "Yardım" bağlantısı eklendi.
- Test: cevaplarda tırnak içindeki düğme adları uygulamadaki yazılarla aynı olmalı (`help.test.ts`). Düğme adı değişince
  yardım metni de değişmeli.
- Build 10'dan bu işe alındı (Ramazan onayladı); abonelik soruları build 10'da eklenecek. Yerel modül yok.
- **Sıradaki adım:** build 10 ay sonunda, Ramazan "başla" deyince.

## 2026-12-21 (gece) — "Bu plandan yeni plan", çift kayıt engeli, sitede App Store düğmesi (ISTEKLER 40)

- **Bu plandan yeni plan:** plan detayında düğme; ekrandaki sürümün gübreleri ve miktarları dolu gelir, not gelmez, eski
  plan değişmez. Kayıtsız çiftçi planında da var, iptal edilen planda yok.
- **Çift kayıt engeli:** migration `20261221210000_cift_kayit_onleme` (`fertilization_plans.request_id`). Eski uygulama
  sürümleri numara göndermez, onlar için davranış aynıdır (KARARLAR 98). pgTAP: `34_cift_kayit_onleme`.
- **Site:** iPhone düğmesi App Store'a gider ("Safari'de aç, ana ekrana ekle" yazısı kalktı).
- Yeni yerel modül yok → mağaza incelemesine gitmez; iPhone'a otomatik güncellemeyle, Android sonraki derlemeyle.
- **Yapılmayacaklar (Ramazan):** arazi sayfası eski hâliyle kalır (tek liste "arazi geçmişi" istenmedi); uygulama
  kapanırsa yarım plan saklanmaz, baştan yazılır.
- **Sıradaki adım:** Ramazan "başla" deyince build 10.

## 2026-12-21 (akşam, 6) — Her yerde "bayi/zirai danışman" (ISTEKLER 39)

- `packages/i18n/src/tr.ts` (mobil + web + yönetici paneli), site tanımı, destek sayfası ve uçtan uca test güncellendi.
  Migration ve yerel modül yok → iPhone'a otomatik güncellemeyle; Android kapalı test sürümü (38) sonraki derlemeyle alır.
- App Store / Google Play metin ve görsellerine **dokunulmadı**; değişecek yerler `docs/BUILD10.md` madde 8'de.
- Gizlilik, KVKK ve kullanım koşulları değiştirilmedi (hukuki metin; Ramazan'ın onayı gerekir).
- **Sıradaki adım:** Ramazan "başla" deyince build 10.

## 2026-12-21 (akşam, 5) — WhatsApp metninin altından uygulama adı kalktı (ISTEKLER 38)

- Paylaşılan planın en altında yalnız bayi adı yazar (mobil ve web aynı metin). iPhone'a otomatik güncellemeyle; Android
  kapalı test sürümü (38) sonraki derlemeyle alır.
- "bidon → tank" (madde 37) build 10'a alındı: uygulama ve mağaza görselleri birlikte değişecek (`docs/BUILD10.md` madde 7).
- **Sıradaki adım:** Ramazan "başla" deyince build 10.

## 2026-12-21 (akşam, 4) — Kapalı test bitene kadar Play Console'a dokunulmaz (Ramazan onayladı)

- Google Play kapalı testi sürüyor (12 testçiye 2026-12-17'de ulaşıldı; 14 gün yaklaşık 2026-12-31'de dolar, kesin
  durum Play Console'da). **O zamana kadar Play Console'da hiçbir şey değiştirilmez.**
- Play'deki test sürümünde (derleme 38) Satışlarım yok ve otomatik güncelleme almaz. Bu yüzden Veri güvenliği formuna
  "Diğer finansal bilgiler", Satışlarım'ı içeren **yeni Android sürümü gönderilirken aynı anda** eklenir.
- **Sıradaki adım:** Ramazan "başla" deyince build 10 (`docs/BUILD10.md`).

## 2026-12-21 (akşam, 3) — App Privacy yayınlandı

- App Store Connect → App Privacy: **Other Financial Info** (Satışlarım) ve **Device ID** (bildirim jetonu) eklendi ve
  yayınlandı (App Functionality, kullanıcıya bağlı, takip yok). Toplam 8 veri türü; sayfa yenilenerek kontrol edildi.
- Google Play → Veri güvenliği **şimdi yapılmaz**, yeni Android sürümüyle birlikte (üstteki not).
- Purchases beyanı ve Apple `/auth/revoke` build 10'da (`docs/BUILD10.md`).

## 2026-12-21 (akşam, 2) — Google Play ödeme profili doğrulandı

- Ramazan, Play Console ödeme profilindeki banka hesabını doğruladığını bildirdi. Google Play tarafında build 10 için
  **servis hesabı** kaldı.
- **Sıradaki adım:** mağaza gizlilik beyanları. App Store: Other Financial Info + Device ID. Google Play: Diğer
  finansal bilgiler.

## 2026-12-21 (akşam) — Web çevirisi, birim yazımı, ürün sınırı, Satışlarım örneği (ISTEKLER 36)

- **Web'de Chrome çevirisi:** `/uygulama` sayfası `lang="en"` olduğu için Chrome Türkçe ekranı çeviriyordu ("kg" →
  "kilogram", "Araziyi düzenle" → "Araziyi"). `scripts/build-app-web.mjs` sayfayı `lang="tr"` + çeviri kapalı işaretler.
- **Birimler:** planda ve WhatsApp metninde **KG · gr · L** (`UNIT_LABELS`; veritabanında kg / g / L kalır, eski planlar
  da yeni yazımla görünür). Satışlarım'daki "kg" değişmedi.
- **Arazide ürün sayısı sınırı kalktı.** Veritabanındaki 80 karakter sınırı durur; aşılırsa uygulama uyarır.
- **Satışlarım → Yeni ürün sezonu** örnek yazısı "Örn. Domates".
- Migration ve yerel modül yok → iPhone'a otomatik güncellemeyle; Android sonraki derlemeyle.

## 2026-12-21 — iOS 1.0 App Store'da yayında, PR #110 canlıda

- **iOS 1.0 App Store'da onaylandı**, yalnızca Türkiye'de yayında (Ready for Distribution; App ID 6849014354).
- **PR #110 squash ile birleştirildi** (commit `e0690834`). Kapsamı: Satışlarım + ISTEKLER 28–35 (ayrıntı alttaki notta).
- **3 migration canlı Supabase'e uygulandı** (`votuyrcowabiflosbqxn`) ve `schema_migrations`'a repodaki sürüm
  numaralarıyla kaydedildi: `20261220170000_ciftci_satislari`, `20261220170100_birim_gram`, `20261220170200_ciftci_pasif`.
- **CI ve Otomatik güncelleme (OTA) başarılı.**
- **Kalan:**
  - App Privacy güncellemesi: Satışlarım için "Financial Info → Other Financial Info" (App Functionality, kullanıcıya
    bağlı, takip yok).
  - Build 10 (`docs/BUILD10.md`): ödeme modülü + Yardım + iPhone QR (Universal Links); mağaza açıklamasına ve
    "Yenilikler" metnine Satışlarım eklenecek.
- **Sıradaki adım:** App Privacy güncellemesi, ardından Ramazan "başla" deyince build 10.

## 2026-12-20 — Toplu paket: Satışlarım + ISTEKLER 28–35 (PR #110, 2026-12-21 canlıda)

- **Satışlarım (ISTEKLER 32, KARARLAR 91):** çiftçi Profil'in en üstünde. Tablolar `sale_seasons`, `sales`
  (migration `20261220170000_ciftci_satislari`), RLS yalnız sahibi; pgTAP `32_ciftci_satislari` (başka çiftçi,
  bayi sahibi, çalışan, yönetici göremez; başkasının sezonuna yazılamaz; hesap silinince gider). Hesaplar
  `packages/shared/src/sales.ts` (birim testli). Ekranlar `apps/mobile/src/app/sales/`. Gizlilik politikası (TR/EN),
  KVKK metni, App Store / Play beyan taslakları güncellendi.
- **28 çoklu ürün** (en fazla 3, "Patlıcan, Hıyar" tek alanda), **29 gram** (migration `20261220170100_birim_gram`,
  KARARLAR 92), **30 "Bayide çalışanım"** (mobil + web, KARARLAR 93), **31 Pasife al / Aktif yap** (migration
  `20261220170200_ciftci_pasif`, pgTAP `33_ciftci_pasif`, KARARLAR 94), **33 QR sayfası uygulamayı açar** (Android
  intent + mağaza bağlantıları, KARARLAR 95), **34 web "Bayiden ayrıl"** (KARARLAR 96), **35 bildirimler kapalı
  uyarısı** (KARARLAR 97).
- Yeni yerel modül YOK → hepsi otomatik güncellemeyle (OTA) gidebilir. İnternet kontrolü için NetInfo yerine
  sunucunun sağlık adresine istek; para birimi için expo-localization yerine RN yerel ayarı + Intl (eski derlemeler).
- **Testler:** Vitest 359, lint, tip, Prettier, terim ve sır taraması yerelde temiz; GitHub CI'da pgTAP + Realtime +
  giriş + uçtan uca. (Bu bulut ortamında Docker imajları indirilemediği için veritabanı testleri yalnız CI'da koştu.)
- **Canlıya alındı (2026-12-21 03:04 TR):** Ramazan PR #110'u main'e birleştirdi. 3 migration canlı Supabase'de
  (`20261220170000`, `…170100`, `…170200`; `sale_seasons`/`sales` RLS açık, `farmers.inactive_at` var). CI, Cloudflare
  Pages (web) ve "Otomatik güncelleme" (OTA) başarılı. iPhone (OTA'lı derleme) bir sonraki açılışta alır; Android Play
  derlemesi 38 ve APK'larda OTA yok, sonraki derlemeyle gelir.
- **Kalan (Ramazan):** App Store Connect gizlilik etiketine "Financial Info → Other Financial Info", Play Veri
  güvenliğine "Finansal bilgiler → Diğer finansal bilgiler". QR'ın sayfasız doğrudan açması (Universal Links / App
  Links) mağaza derlemesi ister — karar bekliyor.

## 2026-12-19 (öğleden sonra) — Çalışan ekleme sorunu düzeltildi, yeni istekler

- ST000023 (Murat Ceylan) kayıtta "Bayi" seçip kendi adına boş bir bayi açmıştı; bu yüzden Kumluca Teknik Tarım onu
  çalışan olarak ekleyemiyordu. Ramazan onayıyla o boş bayi `rejected` yapıldı, sahipliği pasife alındı (veri silinmedi).
  Teknik Tarım sahibi ST000023'ü yeniden ekleyecek.
- Yeni istekler `ISTEKLER.md` 28–31 (çoklu ürün, gram, "Bayide çalışanım", çiftçi pasife al). Kod değişikliği yok; toplu yapılacak.

## 2026-12-19 (gece, son) — Build 9 hazırlığı tamam (başlatılmadı)

- main'de build 9 için: konum izni metni düzeltmesi (#101), 6 dilde izin metni (#102, #104), `expo-localization` + desteklenen 6 dil (KARARLAR 88–89). Prebuild ile iOS `CFBundleLocalizations` ve Android `locales_config.xml` doğrulandı.
- Diğer sohbet App Store TR/EN metinlerini `docs/magaza/app-store-metinleri.md`'ye yazdı (#103); İngilizce açıklamaya "arayüz şimdilik Türkçe" notu Mac açılınca App Store Connect'e girilecek.
- **Sıradaki:** Ramazan testten sonra "build 9'u başlat" → `IOS_SURUM` artırılır. Ardından yurt dışı fazı B (dil altyapısı, 6 dil çeviri, Ülke alanı, bölüm gizleme, 1 hafta deneme) otomatik güncellemeyle; plan Ramazan'a sunulacak.

## 2026-12-19 (gece) — Build 8 onaylandı; build 9 hazırlığı (konum metni + İngilizce)

- **Build 8** TestFlight'ta "Testing" (Testçiler grubu). Gruba ekleme işi saat dilimi hatası yüzünden 45 dk bekleyip durdu; "TestFlight son derleme" işiyle eklendi; hata #99'da düzeltildi (`yeni_derleme.py` tarihleri zaman olarak karşılaştırır).
- **Konum izni metni (#101):** "Rotayı haritada aç" da o anki konumu alıyor (yalnız durak sıralaması, saklanmaz); metin buna göre düzeltildi.
- **iPhone dil desteği (KARARLAR 87):** `locales` (tr, en) + `CFBundleAllowMixedLocalizations`; prebuild ile denendi, `tr.lproj` ve `en.lproj/InfoPlist.strings` doğru üretiliyor.
- **Build 9 başlatılmadı:** Ramazan build 8'de test edecek; hazır olunca `IOS_SURUM` artırılır. Yerel değişiklik olduğu için otomatik güncelleme bu PR'larda yayınlanmaz (doğru davranış).
- **Sıradaki:** yurt dışı fazı B kısmı (dil altyapısı + çeviri + Ülke alanı + bölüm gizleme) otomatik güncellemeyle; diğer sohbetin mağaza metinleri repoya yazılınca İngilizce terimler onlarla uyumlu tutulur.

## 2026-12-19 — Destek sayfası (App Store Destek URL'si)

- `docs/magaza/destek.md` → web `/destek` (build-legal.mjs; Türkçe sayfaların alt menüsüne "Destek" eklendi). İletişim: info@aisaasavran.com, KVKK: kvkk@aisaasavran.com; sık sorulanlar (giriş, başvuru inceleniyor, çiftçi bağlama, bildirim, hesap silme).
- `app-store-gizlilik.md`: Destek URL'si dolduruldu; konum izin yazısı #97'de "Konumu belirle" olarak güncellenmiş (iPhone'a yeni build ile gider, IOS_SURUM'a dokunulmadı).
- iPad desteği kapalı kalacak (`supportsTablet: false`, Ramazan 2026-12-19).
- Sıradaki: App Store sayfa metinleri (ad, alt başlık, açıklama, anahtar kelimeler) App Store Connect'e girilecek; TestFlight testleri sonrası gönderim, yayın "elle".

## 2026-12-19 — iPhone build 8: otomatik güncelleme + rol geçişi

- **TestFlight:** Derleme 7 dış teste onaylandı (gruptan çıkarıp yeniden eklenerek incelemeye gönderildi, hemen onaylandı). Herkese açık link: https://testflight.apple.com/join/N9ANkgjH. Ramazan Mac'te (Apple Silicon) TestFlight ile kurdu, açıldı.
- **Otomatik güncelleme (KARARLAR 85):** `expo-updates` (~58.0.24), `runtimeVersion` appVersion, kanallar appstore/play/apk, `lib/ota-update.ts`, `.github/workflows/guncelleme.yml`. Bu PR yerel değişiklik içerdiği için güncelleme yayınlanmaz; build 8 derlenir.
- **Rol geçişi (KARARLAR 86):** açılışta iki mavi buton (dükkân/fide simgesi, ok), giriş ekranı üst kutusu, başvuru formu üst kutusu, kayıtlı çiftçi için "bayi kaydı yok" ekranı, "Rol değiştir" yerine "Çiftçi/Bayi ekranına geç". e2e adımları güncellendi.
- **Not:** Build 7'de otomatik güncelleme yok; build 7'deki testçiler build 8'e TestFlight'tan güncellemeli. Android otomatik güncellemeyi bir sonraki Play/APK derlemesiyle alır (Ramazan isteyince).
- **Mac'te hareketli açılış görünmedi:** kod build 7'de var; muhtemel sebep Mac'te "Hareketi azalt" ya da ilk açılıştaki bildirim izni. iPhone'da kontrol edilecek.
- **Sıradaki:** build 8 TestFlight onayı; ilk otomatik güncelleme denemesi (küçük bir yazı değişikliğiyle); Android derlemesi Ramazan isteyince.

## 2026-12-18 (gece) — Canlı ölçüm ve "Sık kullanılanlar" hızlandırma

**Canlı ölçüm (yalnız okuma, RLS altında, en çok planı olan bayi sahibi adına).** Canlıda veri az (10 bayi, 21 plan,
DB 41 MB). Isınmış bağlantıda: plan listesi ~4 ms, sık kullanılanlar ~2 ms, özet ~1,5 ms, rapor ~4,5 ms. Bir
bağlantıdaki ilk çağrı 40–115 ms (fonksiyon derlemesi; PostgREST bağlantıları açık tuttuğu için seyrek).
**İşlemci karşılaştırması** (aynı tek iş parçacıklı sorgu): Supabase ücretsiz ~480 ms, bulut çalışma makinesi
~270 ms → canlı çekirdek başına ~1,8 kat yavaş. Yük testi raporundaki "~6 kat" tahmini temkinliydi; işlemci
kapasitesi tahmini yükselir, ilk sınır yine Realtime 200 bağlantı. `max_connections` 60.

**Bulgu:** Uygulama gübre seçiminde `my_frequent_products` (kişisel, KARARLAR 70) çağırıyor; yük testinde ölçülen ve
#93'te düzeltilen `dealer_frequent_products` uygulamada kullanılmıyor. `my_frequent_products` bayinin bütün plan
kalemlerini (tarih sınırı olmadan) okuyordu.

**Yapılan:**
- Migration `sik_kullanilan_hiz`: `my_frequent_products` birleştirmelerine `v.dealer_id` ve `fp.dealer_id` koşulu.
  Yerel kopya (300 bayi, 120.000 plan, 1,44 milyon kalem): çağrı başına 6,2 ms → 0,4 ms; 900 kullanıcının
  hepsinde eski ve yeni sonuç aynı. pgTAP `31_sik_kullanilan_hiz`.
- Telefonda 5 dakikalık bellek önbelleği (`packages/shared/src/ttl-cache.ts`, `apps/mobile/src/lib/frequent.ts`):
  gübre seçimi her açıldığında yeniden istek gitmez; plan kaydı ve "Sık kullanılanlar" ayarı önbelleği boşaltır.
  Yalnız bellek, telefona yazılmaz. Web'de bu ekran yok.
- **Canlı:** migration Supabase'e uygulandı (sürüm `20261218190101`). Önce ve sonra canlıda 10 bayi kişisinin hepsi adına sonuç alındı: özet birebir aynı.
- **APK basılmadı** (Ramazan). Telefon tarafı (önbellek) bir sonraki istenen APK'ya girer.

## 2026-12-18 (gece) — Otomatik APK basımı kapatıldı

- Ramazan: "Bundan sonra değişiklik yapınca APK çıkarmıyoruz"; otomatik basımın kapatılmasını onayladı.
- `.github/workflows/apk.yml`: main'e her mobil birleştirmede ve iş akışı PR'larında çalışan tetikleyiciler kaldırıldı.
  APK yalnız `apps/mobile/APK_SURUM` dosyası eklenip (ya da içindeki sayı artırılıp) main'e gelince ya da
  Actions → "Android APK" ile elle basılır (iPhone'daki `IOS_SURUM` yöntemiyle aynı). Testler (`ci.yml`), Cloudflare ve
  iPhone iş akışı değişmedi. CLAUDE.md kuralı güncellendi.
- Son APK: android-v44 (yük testi düzeltmeleri). Bundan sonraki mobil değişiklikler bir sonraki elle basılan APK'ya girer.

## 2026-12-18 (gece) — iPhone bildirim (APNs) anahtarı

- Apple Developer → Keys: "Savran Push" APNs anahtarı oluşturuldu (Sandbox & Production, Team Scoped; süresiz). Key ID `V9RMG296BF`, Team `6V4TJ97D8Q`. `.p8` Ramazan'ın Mac'inde (İndirilenler), repoya girmez.
- Expo → Credentials → iOS `com.aisaasavran.arazitakip` → Push key yüklendi. Yeni derleme gerekmez; iPhone'a plan bildirimi artık gidebilir (TestFlight'ta denenecek).
- Önceki "Açık: APNs anahtarı yok" notları kapandı.

## 2026-12-18 (gece) — Yük testi ve hız düzeltmeleri

**Yük testi (18 Aralık, Ramazan istedi).** Canlıya dokunulmadan, bulut ortamındaki yerel PostgreSQL 16 kopyasında
(37 migration + Supabase taklidi: auth.uid, roller, Realtime yayını, boş http/pg_net/vault). Sahte veri: 300 bayi,
30.000 çiftçi (6.000'i uygulamaya bağlı), 60.000 arazi, 120.000 plan, ~1,4–1,8 milyon plan kalemi. Ölçümler RLS
altında, `authenticated` rolü ve gerçek bayi/çiftçi kimliğiyle. Rapor (Claude Doc, ayrıntılı tablolar):
https://claude.ai/artifact/AeTJSDS55rHCQeWe7x5eKw
- Sonuç: kapalı test için fazlasıyla yeter, hata 0. Ücretsiz planda ilk sınır Realtime 200 eşzamanlı bağlantı
  (tahmin 40–100 bayi aynı anda açık), sonra 500 MB veritabanı (~80.000 plan; plan ≈ 6 KB).
- Kök sorun: `list_plans` (OR + `status = case …` → plan indeksleri kullanılamıyor), `dealer_frequent_products` ve
  `dealer_report` her çağrıda bütün bayilerin satırlarını tarıyordu; çiftçinin Planlarım Realtime aboneliği filtresizdi;
  her Realtime olayı listeyi yeniden yüklüyordu (bir plan kaydı 2–3 olay).

**Düzeltmeler (bu PR).** Fonksiyon imzaları, dönen satırlar, sıra ve RLS davranışı aynı.
- Migration `20261218175233_hiz_iyilestirme.sql`:
  - `list_plans` plpgsql oldu; bayi / çiftçi / iptal kolları ayrı sorgu (`status` sabit, çiftçide
    `farmer_id = any(array(my_farmer_ids()))`), böylece `plans_dealer_*` ve `plans_farmer_idx` indeksleri kullanılıyor.
  - `dealer_frequent_products`: `plan_versions` ve `fertilization_plans` birleştirmelerine bayi koşulu.
  - `dealer_report`: çiftçi / arazi / paylaşım birleştirmelerine bayi koşulu.
  - Yeni indeksler: `plan_shares_plan_idx (plan_id, shared_at desc)` — bayi raporu her plan için paylaşımları
    plan_id ile arıyordu, bu sütunda indeks yoktu (çok paylaşımlı veride rapor ~4 sn sürüyordu; yük testi raporunda
    paylaşım verisi az olduğu için görünmemişti); `notifications_plan_idx`, `notifications_version_idx`.
- Uygulama: çiftçinin Planlarım aboneliği yalnız kendi çiftçi kayıtları (`farmer_id=in.(…)`) ve bayileri
  (`dealer_id=in.(…)`) ile sınırlı (`listMyFarmerLinkIds`, `realtimeInFilter`); bütün anlık yenilemelerde olaylar
  700 ms toplanıp ekran bir kez tazeleniyor (`batched`, `LIVE_BATCH_MS`).
- Doğrulama: aynı sahte veride eski ve yeni fonksiyonlar 745 farklı çağrıda (bayi/çalışan/çiftçi, gün, arama,
  iptal, arazi, limit, başka bayinin kimliği) karşılaştırıldı: satırlar ve sıra birebir aynı. 707 pgTAP testi + yeni
  `30_hiz_iyilestirme.test.sql` (12) geçti; `npm run check` geçti.
- Süreler (yerel kopya, JIT kapalı — canlı gibi, bir çağrı ortalaması, eski → yeni):
  plan listesi 29 → 17 ms, "bugün" 32 → 17 ms, arama 25 → 7 ms, İptal Edilenler 18 → 6 ms, çiftçinin planları
  21 → 6 ms, sık kullanılanlar 38 → 9 ms, bayi raporu ~4 sn → 25 ms (indeksle eski fonksiyon 46 ms).
- Canlı (2026-12-18 ~20:52 TR): migration Supabase'e uygulandı (sürüm `20261218175233`). Uygulamadan hemen önce ve
  sonra canlıda her etkin bayi kişisi ve bağlı her çiftçi adına (RLS altında, yalnız okuma) plan listesi, İptal
  Edilenler, bugün, arama, sık kullanılanlar, bayi raporu ve çiftçinin planları alındı: 76 sonucun hepsi birebir aynı.
  Supabase danışmanları: yeni uyarı yok (yeni indeksler yalnız "henüz kullanılmadı" bilgisinde). Uygulama tarafı
  (çiftçi filtresi, 700 ms toplama) main'e birleşince APK iş akışıyla yeni APK basılır; mağazaya yükleme yok.
- Açık: Realtime 200 bağlantı sınırı (ücretsiz plan) bayi sayısı arttıkça izlenmeli; `plan_items` veritabanı alanının
  yarısından fazlası.

## 2026-12-18 (akşam) — GDPR gizlilik politikası

- `docs/magaza/privacy-policy-en.md` eklendi → web `/privacy` (İngilizce, GDPR + UK GDPR: veri sorumlusu, bayi=veri sorumlusu/biz=işleyen (md. 28), hukuki dayanak tablosu (md. 6), yurt dışı aktarım (Türkiye'de yeterlilik kararı yok; DPF/SCC), saklama, haklar ve şikâyet hakkı, md. 27 AB temsilcisi: atanmayacak).
- Türkçe gizlilik politikasına İngilizce sürüm bağlantısı ve "Apple ile giriş" eklendi (tarih 18.12.2026). `scripts/build-legal.mjs` İngilizce sayfa desteği (lang="en", İngilizce menü) + test.
- Karar (Ramazan): AB/İngiltere temsilcisi atanmayacak; `/privacy` metni buna göre düzeltildi. Açık: metnin avukat kontrolü — yurt dışı fazında.

## 2026-12-18 (akşam, Mac) — Mağaza hesap kurulumu

- **Google Play:** Tacir (trader) beyanı zaten yapılmış. Ödeme profiline Yapı Kredi (…1555) banka hesabı eklendi; Google 2–3 gün içinde 0,35 TL'den küçük "GOOGLE" depozitosu gönderecek → Play Console → Ödeme profili → Ödeme yöntemleri → Doğrula, tutar girilecek (Ramazan söyleyince).
- **App Store Connect:** Tüzel kişi adresi güncellendi (Antalya, No 79 Daire 1). AB DSA satıcı beyanı yapıldı (adres No 79 Kumluca/Antalya, +90 532…, kvkk@aisaasavran.com; yerleşim yeri belgesi yüklendi) → "In Review". Paid Apps Agreement kabul edildi → "Processing". Banka hesabı (Yapı Kredi Kumluca 0067 00601 007, TRY) → "Processing" (24 saat). W-8BEN (ABD–Türkiye anlaşması md. 12(2)(a), %10) ve Foreign Status sertifikası → "Active".
- **App Store Küçük İşletme Programı** başvurusu gönderildi (komisyon %15); sonuç e-postayla gelecek.
- Bekleyen: Google depozito doğrulaması; Apple banka/DSA/sözleşme onayları (kendiliğinden); sonra mağaza abonelik ürünleri (KARARLAR 82, 3 Şubat 2027'den önce).
- Sıradaki (Ramazan isteği): gizlilik metnini GDPR'ye uygun hâle getirmek (KARARLAR 84).

## 2026-12-18 (akşam) — Yurt dışı kararları

- KARARLAR 84 eklendi: İlaç Bilgisi ve Yararlı böcek yalnız Türkiye; Gübre Karışımı yurt dışında kalır; ülke ayrımı bayinin kayıtlı ülkesine göre, dil telefona göre; sponsorlar ülkeye göre; yurt dışı listesi (birim, GDPR, çeviri, trader beyanı, Apple Ads 100 USD).
- Kod değişmedi (yalnız belge).
- Dikkat: **Google Play trader beyanı son günü 1 Şubat 2027** (Ramazan Play Console'da yapar).
- Sıradaki adım: Türkiye mağaza aboneliği (KARARLAR 82–83); yurt dışı fazı sonra.

## 2026-12-18 (akşamüstü) — Abonelik fiyatı ve mağaza kararı

- KARARLAR 82: aylık 1.200 / 6 aylık 6.600 / yıllık 12.000 TL, Play + App Store otomatik yenilenen abonelik, bayi hesabına bağlı (her platformda aktif), web'den satış yok. Kullanım koşulları metni güncellendi.
- Kontrol: canlı Supabase'de Apple sağlayıcısı **açık** (`/auth/v1/settings` → `apple: true`). Apple ile giriş kodu main'de; `IOS_SURUM` = 8.
- Kodda henüz değişmedi: `packages/shared/src/subscription.ts` `MONTHLY_PRICE_TRY = 1000` (yönetici paneli varsayılanı) → mağaza aboneliği fazında 1.200 yapılacak (packages değişince APK basılır, o yüzden toplu pakette).
- Bekleyen (Ramazan): Play Console ödeme profili, App Store Connect İş bölümü (sözleşme, banka, vergi), Apple Küçük İşletme Programı. Bunlar olmadan mağazada abonelik ürünü satılamaz/sınanamaz.
- Hâlâ açık: APNs anahtarı (Apple şifresi + 2FA gerekir, kodlar arkadaşın Mac'ine gidiyor).
- **KARARLAR 83:** 2 Şubat 2027 dahil ücretsiz, 3 Şubat'ta abonelik kontrolü kendiliğinden açılır (migration `abonelik_baslangic_tarihi`, canlıya uygulandı). Uygulama/web değişmedi: mevcut sürümler 3 Şubat'ta sunucunun `enforced` bilgisine göre zaten salt okunur ekranı gösterir.
- **Toplu pakete eklenecek (26 Ocak'tan önce yayında olmalı):** `enforced_from` yaklaşınca (7 gün) bayiye "3 Şubat'tan itibaren abonelik gerekiyor" uyarısı; yönetici panelinde açılış tarihini gösterme/değiştirme; `MONTHLY_PRICE_TRY` 1.200; mağaza abonelik ekranı (Play + App Store).
- Sıradaki: "Mağaza aboneliği" fazı planı Ramazan'a sunulacak, onayla başlanacak.

## 2026-12-18 — iPhone / TestFlight hazırlığı

- Apple Developer hesabı açıldı (bireysel, Team ID `6V4TJ97D8Q`). App Store Connect API anahtarı "EAS Build" (Admin, Key ID `DD87T77U63`) oluşturuldu, `.p8` Ramazan'ın PC'sine indi.
- Eklendi: `.github/workflows/ios.yml` (Expo bulutunda iOS derleme, `apps/mobile/IOS_SURUM` değişince veya elle), `eas.json` "ios" derleme + "submit.ios" profili. `apk.yml` IOS_SURUM değişikliğinde APK basmaz.
- İmza: dağıtım sertifikası + App Store profili Expo'da (etkileşimli ilk derlemeyle, 2027-12-18'e kadar). App Store Connect uygulama no `6849014354` (eas.json submit). Uygulama kimliği Push Notifications açık kaydedildi.
- **Açık: iPhone bildirimleri için APNs anahtarı yok.** EAS bunu ASC API anahtarıyla üretemiyor (Apple şifresi istiyor). Yapılacak: developer.apple.com → Keys → "Apple Push Notifications service" anahtarı oluştur, .p8'i expo.dev → proje → Credentials → iOS → Push Key'e yükle. O zamana kadar iPhone'a plan bildirimi gitmez.
- **Yapıldı:** `ASC_KEY_P8` eklendi; ilk iPhone derlemesi (1.0.0, derleme no 4) Expo'da derlendi ve App Store Connect'e yüklendi (2026-12-18 ~12.00). Apple işledikten sonra TestFlight'ta görünür. Yeni iPhone derlemesi: `apps/mobile/IOS_SURUM` içindeki sayıyı artırıp main'e gönder (APK basmaz).
- **Apple ile giriş (Ramazan "yap", 12.40):** iPhone'da giriş ve kayıt ekranında Apple'ın kendi düğmesi (`AppleSignInButton`, `lib/apple.ts`: expo-apple-authentication + Supabase `signInWithIdToken`, nonce). Android ve web'de görünmez. **Supabase'de Apple sağlayıcısı açılmalı** (Authentication → Sign In / Providers → Apple, Client IDs: `com.aisaasavran.arazitakip`). Açık: hesap silmede Apple jetonu iptali (Apple 5.1.1(v) önerisi) henüz yok.
- Her yeni iPhone derlemesi `ios.yml` içinde `yeni_derleme.py` ile Testçiler grubuna eklenir ve beta incelemesine gider.
- **TestFlight dış test (Ramazan onayı 12.19):** "Testçiler" grubu, herkese açık link https://testflight.apple.com/join/N9ANkgjH (Apple beta incelemesi bitince çalışır; derleme 4 WAITING_FOR_REVIEW). İş: `.github/workflows/testflight-dis.yml` (tek seferlik; tekrar çalıştırmayın, şifre yeniden üretilmez).
- Apple inceleme hesapları: `apple-bayi@aisaasavran.com` (bayi "Deneme Tarım (Apple inceleme)", 4 çiftçi, 3 plan) ve `apple-ciftci@aisaasavran.com`. Şifre GitHub işinde üretildi, yalnız Apple'da (TestFlight → Test Information) duruyor. Google Play'in `inceleme-*` hesaplarına dokunulmadı.
- Apple uyumluluk incelemesi (sohbet 12.13): Apple ile giriş (4.8) eksik → mağazada red; abonelik ekranı tutar gösteriyor (3.1.1 riski); APNs anahtarı; AB tüccar beyanı/AB dışı dağıtım; yaş anketi, ekran görüntüleri. Ramazan: TestFlight sonrası, "yap" deyince.
- Sıradaki: TestFlight'ta iç test (Ramazan'ın Apple hesabı), APNs anahtarı, mağaza öncesi "Apple ile giriş" kararı.
- Ramazan: ISTEKLER 26–27 iPhone ilk sürümüne de girmeyecek, test sonrası bekliyor. Mağaza öncesi karar: "Apple ile giriş" (magaza/README 4).

## 2026-12-16 (gece) — GÜNCEL DURUM (önce bunu oku)

**Kapalı test**

- 19.39'da Google Play'de **8 / 12** test kullanıcısı kayıtlı (Play Console → Kontrol paneli). **4 kişi daha** gerekiyor, hedef 14–15. 14 gün, 12 kişi tamamlanınca dolmaya başlar.
- Test listesinde 19 e-posta var. Ad ve e-postalar bu açık repoya **yazılmaz**.
- Test sürüm **38** ile sürüyor. `play-v40` hazır, **gönderilmedi**; Ramazan istemeden yeni paket/APK yok.

**Yapılan: yönetici panelinde Kullanıcılar sekmesi (KARARLAR 81, PR #71, yayında)**

- Adres: https://arazi.aisaasavran.com/#/yonetim/kullanicilar . Hesap açan herkes: ad, giriş e-postası, rol ya da "bağlanmamış", bildirim kaydı, kayıt ve son kullanım saati. Ramazan testçileri buradan kendisi takip ediyor.
- "Kimler girdi?" sorusunda artık önce bu sekmeye bakılır (sunucuda `admin_users()`, yalnız yönetici).
- Sayı Google'dan farklıdır: panelde 12 hesap vardı, 4'ü ayrı testçi değil (2 Google inceleme hesabı, Ramazan'ın ikinci hesabı, bir testçinin ikinci hesabı).
- Canlı migration: `20261216165509_yonetici_kullanicilar`.

**Bildirim (ISTEKLER 26)**

- Bugün giren iki çiftçinin telefonu sürüm 38 ile bildirime kaydoldu; birine plan bildirimi gönderildi ve telefonda görüldü. Genel bir bozukluk yok, test ortasında acil düzeltme gerekmiyor.
- Önceki testçilerin telefonları hâlâ kayıtlı değil. Sebep izin olabilir, **kesin değil**. İzin açık olduğu hâlde kaydolmayan çıkarsa uygulama hatasıdır.

**Yapılacaklar (sırayla)**

1. Katılmayan testçilere linki hatırlat → 12+ kişi.
2. Hesap açıp bayiye bağlanmayan 2 testçiye bayi kodu gönder (panelde "Bağlanmamış").
3. Bildirimi kayıtlı olmayanlardan telefon ayarında izni açıp uygulamayı yeniden açmalarını iste; panelden kontrol et.
4. İkinci yeni çiftçi telefonuna deneme planı gönder (kayıtlı, bildirim henüz denenmedi).
5. 12 kişi + 14 gün → Play Console "Üretime başvur". Testçilere 20 Ocak 2027'ye kadar silmeyin dendi.
6. Test bitince: otomatik bayi onayını kapatmayı Ramazan'a hatırlat (KARARLAR 80); ISTEKLER 26–27 + harita düzeltmesi + hızlı açılış tek pakette.

**Yayın notu:** `[skip ci]` Cloudflare Pages'i de atlar, site güncellenmez. Web değişikliği `packages/**` yüzünden `[skip ci]` ile birleştirildiyse siteyi ayrıca yayınla: Cloudflare API `POST /accounts/{id}/pages/projects/savran-arazi-takip/deployments` (`branch=main`), sonra canlı siteyi kontrol et.

## 2026-12-16 (akşam) — Kapalı test durumu (18.11; sayı ve bildirim için üstteki nota bak)

- **Sayı:** Google Play Console → Kontrol paneli, 18.11 itibarıyla **5 / 12 test kullanıcısı kayıtlı**. En az 7 kişi daha katılmalı. 14 gün, 12 kişi tamamlanınca dolmaya başlar. Listede 17 e-posta var (Play Console → Kapalı test "Alpha" → Test kullanıcıları → "Savran Arazi Takip test"). Ad ve e-postalar bu açık repoya **yazılmaz**.
- **Sürüm kararı (Ramazan):** Test sürüm **38** ile sürüyor. Düzeltmeli `play-v40` hazır, **gönderilmedi**; test geçince güncelleme olarak. Ramazan istemeden yeni paket/APK çıkarılmaz.
- **Kim girdi?** Ramazan "kimler girdi?" diye sorar: canlı Supabase `auth.users` + `dealer_members` + `farmer_links` ile bakılır, listedeki e-postalarla karşılaştırılır. Play Console isim vermez, yalnız sayı. Bir testçi iki ayrı e-postayla iki hesap açtı (tek kişi).
- **Açık sorun — bildirim (ISTEKLER 26):** Çiftçi girişi yapan iki testçinin ikisinde de telefon bildirime kaydolmadı (`push_tokens` boş, bildirimler `no_device`). Aynı sürüm Ramazan'ın telefonunda kaydoldu. Sebep bilinmiyor: izin verilmemiş olabilir ya da kayıt sessizce başarısız oluyor. Ramazan ikinci testçiye "izin sordu mu, ne dedin, telefon modeli ne?" diye soracak. **İzin verilmişse ya da hiç sorulmadıysa** uygulama hatasıdır; Claude testin bitmesini beklemeden düzeltmeyi önerdi, Ramazan henüz karar vermedi.
- **Bildirim denerken:** plan göndermeden önce `push_tokens` kaydına bak; yeni plan gerekir (aynı planın 24 saat içindeki düzeltmesi bildirim üretmez).
- **Otomatik bayi onayı açık** (KARARLAR 80); test bitince kapatılacak, Ramazan'a hatırlat.
- **Testçilere gidenler:** katılım linki https://play.google.com/apps/testing/com.aisaasavran.arazitakip , 5 resimli anlatım, 52 sn kullanım videosu (Ramazan'da). Video anlatımı: `ai-saasavran` reposu, `seslendirme` dalı, `video/narration-arazi-takip-testci-tr.txt` (ses Gemini Charon, tempo 1,1). Testçilere "**20 Ocak 2027'ye kadar silmeyin**, arada açıp kullanın, şu an ücretsiz" dendi.
- **Sıradaki adım:** girmeyenlere hatırlatma → 12 kişi → 14 gün → Play Console'da "Üretime başvur". Sonra: ISTEKLER 26–27 + harita düzeltmesi + hızlı açılış tek pakette.
- **Ertelenenler:** ~~yük testi~~ (2026-12-18 yapıldı, düzeltmeler uygulandı), sponsorlu katalogda ödeme (mağaza yayınından sonra), yabancı diller ve toprak analizi (Mart 2027).

## 2026-12-16 (akşamüstü) — Kapalı test başlıyor

- **Google onayı geldi** (sürüm 38, 15 Aralık 22:08). Ramazan uygulamayı Play'den kurdu. Test sürüm 38 ile yapılıyor; düzeltmeli Play paketi `play-v40` hazır ama **gönderilmedi** (Ramazan: test geçince güncelleme olarak). APK `android-v41` yayında.
- **Test listesi:** 16 kişi. Testçilere "20 Ocak 2027'ye kadar silmeyin" denecek.
- **Otomatik bayi onayı açık** (KARARLAR 80). **Test bitince kapatmayı Ramazan'a hatırlat.**

## 2026-12-16 — Harita sürekli yenileme düzeltmesi, daha hızlı açılış (APK bekliyor)

- **Bulgu (canlı sunucu kayıtları):** Harita ekranı açıkken kendini durmadan yeniliyordu (12 dakikada 900'den fazla). Neden: yükleme işlevi, kendi getirdiği renk ayarına bağlıydı. Aynı kalıp diğer ekranlarda ve web sitesinde arandı, yok.
- **Yapılan:** `dealer/map.tsx` yalnız bayi değişince yükler; iğneler veri/renk/rota değişince istek göndermeden çizilir. Bayi üyeliği ekranlar arasında paylaşılır (`packages/shared/src/shared-load.ts`, `apps/mobile/src/lib/memberships.ts`; yalnız bellek, telefona yazılmaz). Açılış özetindeki istekler birlikte gider.
- **Ölçüm (sahte sunucu, her cevap 150 ms, web sürümü):** Haritada 6 saniyede yenileme 31 → 1. Gerçek telefonda henüz ölçülmedi.
- **Değişmeyen:** 1 saatten uzun kapalı kalınca oturum yenileme (~1 sn, sunucu) sürer.
- **Sıradaki adım:** Sıradaki toplu APK'ya girer (Ramazan "yap" deyince). Play kapalı test paketi (sürüm 38) bu düzeltmeyi içermez.

## 2026-12-16 — Mart 2027 fikirleri not edildi (claude.ai sohbeti)

- **Yapılan:** Ramazan'ın Mart 2027'de yapmayı planladığı fikirler yazıldı: yurt dışı + yabancı diller, sade toprak analizi (`ISTEKLER.md` 24–25). Kod değişmedi.
- **Dikkat:** Mart 2027'den önce başlanmaz; başlamadan önce Ramazan'la yeniden konuşulur ve onay alınır.
- **Sıradaki adım değişmedi:** Google Play kapalı testi (aşağıdaki not).

## 2026-12-15 (gece) — Play Console formları, kapalı test sürümü

- **Yapılanlar (Ramazan onayıyla, ramazannsavrann@gmail.com hesabında):** uygulama oluşturuldu; bütün beyanlar, mağaza sayfası, kategori "İş", iletişim info@aisaasavran.com dolduruldu. Kapalı test "Alpha": ülke Türkiye, e-posta listesi "Savran Arazi Takip test" (14 kişi), geri bildirim info@aisaasavran.com. Paket: `play-v38-pr63` (sürüm kodu 38). İnceleme hesaplarıyla canlı giriş denendi, ikisi de çalışıyor.
- **Formlarda dikkat:** Logo yapay zekâ ile üretildi (Ramazan) → simge ve tanıtım görseli Play'de "yapay zekâ" etiketli; ekran görüntüleri etiketsiz. İçerik derecelendirme: çevrimiçi içerik "Evet" (katalog sunucudan), içeriğin asıl kaynağı kullanıcı paylaşımı "Hayır", engelleme/şikâyet özelliği "Hayır". Reklam kimliği: kullanılmıyor. Hizmet şartları adresi boş (isteğe bağlı; avukat kontrolünden sonra eklenebilir). Sponsorlu katalogda ödeme başlarsa Reklam beyanı "Evet" yapılmalı.
- **Durum:** 15 değişikliğin Google incelemesine gönderilmesini Ramazan onayladı (2026-12-15); güncel durum Play Console → Yayın özeti.
- **Sıradaki adım:** Google onayı → katılım bağlantısı test kullanıcılarına (mesaj `docs/magaza/google-play-girisi.md`); en az 12 kişi 14 gün aralıksız katılmalı; geri bildirimler `ISTEKLER.md`'ye tarihli. Sonra üretim başvurusu.

## 2026-12-15 (akşam) — Google Play hazırlığı, hesap silme, Raporlar, tek ürünlü kategoriler

- **İstek (Ramazan):** Arazi Takip'i Google Play kapalı testine hazırla, bekleyen istekleri (21, 22) aynı sürüme koy; fiyat şimdilik 1.000 TL.
- **Yapılanlar:** KARARLAR 75–79. Migration'lar `hesap_silme` (canlı 20261215165145), `raporlar` (canlı 20261215165147); mobil `reports.tsx`, `delete-account.tsx`; web `Reports.tsx`, `/hesap-sil`, `/gizlilik`, `/kvkk`, `/kosullar` (docs/magaza'dan derlenir); `play.yml` ile .aab. Mağaza metinleri ve görseller: `docs/magaza/google-play-girisi.md`.
- **Testler:** pgTAP 690, vitest 317, entegrasyon 85, e2e 47 adım.
- **Kalan:** (1) Play Console'da uygulamanın açılması, formlar, .aab yükleme (giriş Ramazan'ın hesabında). (2) İnceleme deneme hesapları canlıda açıldı (bayi "Deneme Tarım (Google inceleme)" + bağlı çiftçi; şifreler yalnız Ramazan'da, Play Console'a o yapıştırır). Otomatik ücretsiz deneme süresi **eklenmeyecek** (Ramazan: testte gerekmiyor); abonelik kontrolü kapalı kalır. (3) 15–16 test kullanıcısının Gmail adresi. (4) Avukat kontrolü, KVKK standart sözleşmeleri. (5) iPhone: Apple ile giriş ya da Google girişini kaldırma.

## 2026-12-15 — Mağaza ve KVKK hazırlığı (yalnız belge, kod yok)

- **İstek (Ramazan):** Gizlilik, hesap silme, KVKK metinlerini App Store ve Google Play için hazırla, kaydet.
- **Yapılan:** `docs/magaza/` — README (zorunlu işler listesi, veri envanteri, kaynaklar), gizlilik politikası, KVKK aydınlatma metni, kullanım koşulları, bayi→çiftçi aydınlatma şablonu, hesap silme tasarımı + web silme sayfası metni, Play Veri güvenliği cevapları, App Store App Privacy cevapları + inceleme notları. `[DOLDURULACAK]` yerler bilinmiyor (veri sorumlusu unvanı, adres, iletişim e-postası, saklama süreleri) — uydurulmadı.
- **Mağazadan önce yapılması zorunlu (kapsam değişikliği, Ramazan onayı gerekir):** uygulama içi + web hesap silme; Play sürümünde uygulama içi APK güncellemesini (`REQUEST_INSTALL_PACKAGES`) kapatma; iPhone'da Google girişi varken Apple ile giriş (veya Google'ı iPhone'da kaldırma); gizlilik/KVKK sayfalarını web'de yayınlama; iOS konum izni yazısını "Konumu belirle"ye göre düzeltme; Play kapalı test (12 kişi / 14 gün).
- **Avukata sorulacak:** KVKK m.9 yurt dışı aktarım (Supabase, Resend, Expo/Google/Apple, Cloudflare) — standart sözleşme + 5 iş günü bildirim; metinlerin son hâli.

## 2026-12-15 — Müşteri gözüyle inceleme + çalışan daveti (android-v34)

- **İstek (Ramazan):** Uygulamayı baştan sona müşteri gibi incele; sonra iki bayili çiftçi, bayiler arası görünürlük, kayıtsız çiftçi ve çalışan ekleme senaryolarını incele; bulunanları ve çalışan davetini yap, tek APK.
- **İnceleme:** Rapor claude.ai'de "Arazi Takip kullanılabilirlik incelemesi" (15 madde + iki bayili çiftçi görünürlük tablosu). Bayiler arası veri sızıntısı **bulunmadı** (plan, taslak, çiftçi, arazi, kayıtsız plan, çalışan, bayi sahibi + çiftçi aynı kişi: hepsi ayrı). Bulunan açık: sahip sıralı üye numaralarıyla rastgele kişiyi onaysız çalışan yapabiliyor, adını görüyordu → davet sistemi.
- **Yapılanlar:** KARARLAR 73 (çalışan daveti; migration `calisan_daveti`) ve 74 (raporun 15 maddesi; migration `bugun_gonderilen_iptalsiz`). Mobil, web sitesi ve iPhone bağlantısı birlikte. Testler: pgTAP 643, vitest 304, entegrasyon 84, realtime 3, e2e 42/42 (e2e'de çalışan adımı artık "Onayla"ya basıyor).
- **Not:** Yerelde expo/vite sunucusu `EXPO_PUBLIC_SUPABASE_URL` / `VITE_PUBLIC_SUPABASE_URL` yerel adreslerle başlatılmalı (yoksa "Supabase URL eksik"). Bu oturumda inceleme betikleri commit edilmedi.
- **Kalan / açık:** Web sitesinde çalışana "Bayiden ayrıl" yok (yalnız mobil Hesabım). Push yalnız telefonda bildirim izni ve token varsa gider (çalışan çoğunlukla bayi rolünde, token kaydı çiftçi rolünde yapılıyor; davet kartı asıl yol).
- **Sıradaki adım:** Ramazan yeni APK'yı denesin; bekleyen istek yok.

## 2026-12-14 — Gübre Karışımı kataloğa uyduruldu, 19-19-19 (APK yok)

- **İstek (Ramazan):** Karışım sayfasında "katalogda yok" çıkıyordu, başlıklar eskiydi; "değişikliği tüm kapsamlarda yap, çift iş olmasın"; "APK'sını çıkarma". Karar 72, CLAUDE.md §6'ya iki kural.
- **Yapılanlar:** Karışım başlıkları kataloğla aynı (NPK ve saf gübreler tek başlık), "katalogda yok" kaldırıldı (mobil + web), yoğurt kalsiyum ve kalsiyum-bor karışım tablosuna eklendi; 19-19-19 kataloğa (migration `katalog_19_19_19`, canlı 20261214200649). Birleştirme `[skip ci]` ile: APK basılmadı; web/iPhone bağlantısı güncellendi, Android'deki Karışım yazıları bir sonraki APK'da.

## 2026-12-14 — Toplu paket: mavi geri düğmesi, Ayarlar, kişisel sık kullanılanlar, sponsorlu katalog (android-v33)

- **İstek (Ramazan):** fikirler toplandı, "yap" dedi; tek APK. Kararlar 69–71, `docs/SPONSORLU_KATALOG.md`.
- **Yapılanlar:** geri düğmesi açık mavi; Diğer → **Ayarlar** (Yazı boyutu, Sık kullanılanlar, Harita renkleri yalnız sahip); `frequent-settings` ekranı (gün 7/15/30/60, adet 3/5); sık kullanılanlar kişinin kendi planlarından (`my_frequent_products`); sponsor satırları katalogun üstünde; web Yönetim → **Sponsorlar**. Migration'lar `kisisel_sik_kullanilanlar` (canlı 20261214194742), `sponsorlu_katalog` (canlı 20261214194800) uygulandı.
- **Açık:** sponsor ödemesi (uygulama içi abonelik) mağaza yayınından sonra; o zamana kadar Ramazan sponsoru elle açıp kapatır. Firma faturası konusu muhasebeciye sorulacak.

## 2026-12-14 — Telefon denemesinden düzeltmeler (plan yazmada geri tuşu, seçilenler, Kendim yazayım üstte, silisyum)

- **İstek (Ramazan, APK android-v31 denemesi):** plan ekranında geri → ana ekrana atıyordu; kategori kapanınca seçilen gübre görünmüyordu; "Kendim yazayım" listenin sonunda fark edilmiyordu; miktar ekranında da olsun; silisyum NPK ve saf gübrelere. Karar 68 (+66 güncellendi).
- **Canlı:** `silisyum_npk` uygulandı (sürüm 20261214185442, dosya adı eşlendi). Geri düğmesi açık mavi (karar 69).
- **Yapılanlar:** `pick-field` plan ekranını `push` ile açar (`from=pick`), "Hangi arazi?"de geri → müşteri seçimi; PlanEditor: kaydedilmemiş planda "Plan kaydedilmedi" onayı, kayıttan sonra seçim ekranı yığından çıkar; "Seçtikleriniz" kutusu; "Kendim yazayım" arama altında + sulama kartında. Migration `silisyum_npk`.

## 2026-12-14 — Katalog kategorileri, katalog araması, "Kendim yazayım", kırmızı vazgeç düğmeleri

- **İstek (Ramazan):** başka hesaplarla yapılan katalog araştırması (`katalog-arastirma` dalı) uygulamaya geçirildi; kararlar KARARLAR 66–67.
- **Yapılanlar:** migration `katalog_kategorileri` (15 kategori + boşsa gizli "Diğer"; eski kalemler taşındı; 30 yeni markasız kalem: yoğurt kalsiyum, iz element kombinasyonları, köklendirici, durdurucu, tutum, asitler, tuzluluk giderici, mikrobiyal, silisyum, fosfit…; merkezi katalog 62 ürün). `groupCatalog` (supabase-client, testli). Mobil `CatalogList`: kapanır kategoriler + tüm katalogda arama; plan yazmada "Kendim yazayım"; telefonun geri tuşu plan yazmada bir adım geri gider (açık kategori → kategori listesi → plan), plandan çıkmaz. Vazgeç/iptal düğmeleri koyu kırmızı ve kalın (mobil + web). Gübre Karışımı'nda Üre ve asitler artık "katalogda".
- **Testler:** pgTAP 586, vitest 297, giriş/katalog entegrasyon 83, e2e 41/41 (yerelde; yeni adımlar: "Kendim yazayım", katalog araması).
- **Canlı veritabanı:** `katalog_kategorileri` uygulandı (sürüm 20261214175234, dosya adı eşlendi); merkezi katalog 62 ürün.
- **Açık:** iz element kombinasyonlarının damladan verildiği her üründe doğrulanmadı (araştırma notu). Sponsorlu katalog yalnız not (yapılmadı).

## 2026-12-13 — Sık kullanılanlar

- **İstek (Ramazan):** gübre seçiminde en çok yazılan gübreler ayrı dursun; küçük olsun; dönemsel: son 30 günde en çok yazılanlar. "yap".
- **Yapılanlar:** migration `sik_kullanilanlar` (canlı 20261213142006; `public.dealer_frequent_products(p_dealer_id, p_days=30, p_limit=3)`, security invoker → RLS), `listFrequentProducts` (supabase-client), mobil `CatalogList` üstünde ince yatay satır (plan yazma ve gübre değiştirme). Karar 65.
- **Testler:** pgTAP `23_sik_kullanilanlar` (sıralama, plan başına 1, iptal/30 gün dışı sayılmaz, başka bayi göremez, anonim çağıramaz).

## 2026-12-13 — Gübre Karışımı

- **İstek (Ramazan):** hangi gübre hangisiyle aynı bidona konmaz; İlaç Bilgisi gibi ayrı bölüm, katalogda olmayanlar da olsun; çiftçiler genelde tek bidon kullanıyor; planlama yazmaya eklenmeyecek (sonra düşünülecek).
- **Yapılanlar:** sabit veri + kurallar `packages/shared/src/fertilizer-mix.ts` (veritabanı yok), mobil `FertilizerMix.tsx` (bayi Diğer → Gübre Karışımı, çiftçi 5. sekme "Karışım"), web `FertilizerMix.tsx` (üst menü). Aynı gerekçeli NPK'lar tek satırda. Kurallar/kaynaklar `docs/GUBRE_KARISIMI.md`, karar 64.
- **Testler:** vitest `fertilizer-mix.test.ts` (simetri, kalsiyum+fosfat/sülfat, magnezyum+fosfat, mikro sülfat+fosfat, arama, A/B tarafları).

## 2026-12-13 — Oturum sonu / DEVİR (başka hesap buradan devam eder)

- **Bu oturumda birleşenler:** #44 yararlı böcek (biber) + Hıyar + "Son ilaçlama ile hasat arası" · #45 harita renkleri 4 durum + ziyaret süzgeci · #46 web'den plan gönderme · #47 kayıtsız çiftçi planı · #48 Bayi / Danışman · #49 hareketli açılış ekranı. Kararlar: `KARARLAR.md` 57–63; istek listesi: `docs/ISTEKLER.md` (hepsi yapıldı).
- **Yayında:** APK **android-v28** (https://github.com/ramazannsavrann-jpg/savran-arazi-takip/releases/tag/android-v28). Telefonda "Güncelle" çıkar. Web (Cloudflare Pages) main'den kendiliğinden güncel.
- **Canlı veritabanı (votuyrcowabiflosbqxn):** uygulanan migration'lar `yararli_bocek` (20261212214809), `harita_renkleri` (20261212220319), `kayitsiz_ciftci` (20261213015123), `bayi_danisman` (20261213020116); repodaki dosya adları canlı sürümlerle aynı. Yararlı böcek verisi yüklü (1.115 / 981).
- **Testler:** pgTAP 574 geçti, vitest 272, e2e 41/41 (CI dahil).
- **Çalışma notları:** canlıya migration Supabase MCP `apply_migration` ile uygulanır; canlı kendi sürüm numarasını verir → repodaki dosya o numarayla yeniden adlandırılır. Silme (`drop function`) içeren SQL onay penceresine takılır; Ramazan yokken eklemeli (silmeyen) yol seçildi. Arayüz yazısı değişince `e2e/musteri.mjs` ve `.github/workflows/ci.yml`'deki beklenen yazılar da güncellenmeli (#48'de bu yüzden e2e bir kez kaldı). İlaç/yararlı böcek verisi `bku-veri` dalında (main'e birleşmez, veritabanı oradan okur — `ILAC_BILGISI.md`).
- **Açık sorun:** yok bilinen. Ramazan'ın telefon kontrolleri (YOL_HARITASI Faz 16) bekliyor.
- **Sıradaki adım:** Ramazan yeni APK'yı dener, geri bildirimleri `ISTEKLER.md`'ye tarihli eklenir; "yap" deyince toplu yapılır. Kalan kutucuklar: alttan açılan seçim paneli, ana düğmelerde simge + yazı (liste 3), "Son — Tasarım" bölümü, mağaza/iPhone (Ramazan isteyince).

## 2026-12-13 — Hareketli açılış ekranı

- **Ramazan'ın onayladığı tasarım (2026-12-12, acilis.mp4):** beyaz zemin; mevcut logo parçalara ayrılır: tohum düşer → toprak çizgisi ortadan açılır → devre kökleri aşağı uzar, uçlar açık mavi ışır → gövde yükselir, yapraklar açılır → "Savran Arazi Takip" yazısı. ~2,5 sn; uygulama arkada açılır; hareket azaltma açıksa gösterilmez.
- **Yapılanlar:** `AnimatedSplash.tsx` (RN Animated, ek paket yok), logo parçaları `assets/splash/` (plant/soil/roots). Sistem açılış ekranı düz beyaz (`splash/blank.png`) — **yeni APK ile gelir** (birleştirince APK kendiliğinden derlenir).

## 2026-12-13 — Bayi / Danışman

- **İstek (Ramazan):** ziraat danışmanları da bayi özelliklerini aynen kullanır; ayrı rol yok; ücret bayiyle aynı (şimdilik 2000 TL örnek); başvuruyu şimdilik Ramazan onaylar; mağazaya çıkınca ödeyen herkes girer.
- **Yapılanlar:** `dealers.kind` (dealer/consultant), `apply_for_dealer_kind(...)`; giriş "Bayi / Danışman girişi"; başvuruda "Bayi misiniz, ziraat danışmanı mı?" (mobil + web), danışmanda "Danışman / büro adı". pgTAP `22_bayi_danisman`.
- **Canlı:** `kayitsiz_ciftci` (20261213015123) ve `bayi_danisman` (20261213020116) uygulandı, dosya adları eşlendi. Eski `apply_for_dealer` silinmedi (eski APK'lar çalışsın); yeni istemci `apply_for_dealer_kind` çağırır.

## 2026-12-13 — Kayıtsız çiftçi planı

- **İstek (Ramazan):** planlama ekranında çiftçi seçiminin en üstünde "Kayıtsız çiftçi"; çiftçi/arazi kaydı yok, isim ve ekili ürün isteğe bağlı, WhatsApp ile paylaşılır. Sonradan çiftçiye bağlama YOK (Ramazan: kime ait olduğu bilinmez).
- **Yapılanlar:** migration `kayitsiz_ciftci` (`fertilization_plans.farmer_id/field_id` boş olabilir + `guest_name`; `save_guest_plan_draft`; `list_plans` kayıtsızları da listeler, isimle arar; kayıtsız plan uygulamaya gönderilemez; ziyaret yazılmaz). Mobil: "Yeni plan" → listenin üstünde "Kayıtsız çiftçi" kartı → plan yazma (isim + ürün kutuları); düzenleme; listede "Kayıtsız çiftçi · İsim". Web: liste/detay etiketi, "Çiftçiye gönder" gizli.
- **Testler:** pgTAP `21_kayitsiz_ciftci` (570), e2e 41/41.

## 2026-12-13 — Web sitesinden plan gönderme

- **İstek (Ramazan, 2026-12-13):** web plan sayfasına "WhatsApp ile Paylaş" ve "Çiftçiye gönder". Mobil ile aynı kurallar (önce kayıt, sürüm kilitlenir; iptal/eski sürümde düğme yok; yetki sunucuda). WhatsApp Web, tıklamada açılan yeni sekmede (açılır pencere engeline takılmaz).
- **Katalog / gübre seçimi:** kategori düğmeleri yeni bölmeli görünümde, iki sütun (toplu liste 4).
- **Canlı veritabanı:** `harita_renkleri` uygulandı (sürüm 20261212220319, dosya adı eşlendi).

## 2026-12-13 — Harita renkleri (4 durum, bayi ayarı) + yararlı böcek uyarı yazısı

- **İstek (Ramazan):** 4 durum: mavi "Yakın zamanda ziyaret edildi" (0–A gün), sarı "Ziyaret sınırını aştı" (A+1–B), kırmızı "Uzun süredir gidilmedi" (B+1+), siyah "Hiç gidilmedi". Yeşil/turuncu yok (harita zemini yeşil). A ve B'yi bayi sahibi Diğer → Harita renkleri'nden yazar; sonraki rengin başlangıcı kendiliğinden (15 → 16. gün). Renk, noktaya dokununca hazır listeden.
- **Yapılanlar:** `dealers.visit_recent_days/visit_warn_days/visit_color_*` (varsayılan 6/14 = önceki "7 gün ve üstü"), mobil `map-colors.tsx`, harita lejantı gün aralıklarıyla (mobil + web), canlı güncelleme. Yararlı böcek bölümüne "Bu bilgi yol göstermek içindir, kesin değildir. Uygulamadan önce yararlı böcek firmanızla iletişime geçin." (Ramazan).
- **Canlı veritabanı:** `yararli_bocek` uygulandı (sürüm 20261212214809, dosya adı eşlendi), veri yüklendi: 1.115 biber kartı eşleşti, 981'inde bilgi var.
- **Ziyaret süzgeci (toplu liste 4, madde 1):** gizli gün seçimi kalktı; Tümü · Sınırı aşan · Uzun süredir · Hiç gidilmeyen (2×2, taşmaz), günler harita ayarından; satır rengi haritayla aynı; açılış ekranındaki "N+ gün gidilmedi" N'yi ayardan alır (mobil + web).
- **Web:** sahip Harita'da "Renkleri ayarla" ile aynı ayarı yapar.

## 2026-12-13 — İlaç Bilgisi: yararlı böcek (biber), Hıyar, "Son ilaçlama ile hasat arası"

- **İstek (Ramazan, 2026-12-12/13; "yap başla"):** `docs/ISTEKLER.md` (bku-veri dalı) 1, 5, 6. maddeler. Sıra: 1) bu iş, 2) harita renkleri (4 durum, bayi ayarı), 3) kayıtsız çiftçi planı, 4) Bayi / Danışman.
- **Yapılanlar:** bitki düğmesi "Salatalık" → "Hıyar"; Bakanlık terimi "Son ilaçlama ile hasat arası" (kart, alt başlık, kaynak satırı, web sütunu). Biberde yararlı böcek: seradaki yararlıları seçme (varsayılan Orius + Swirskii), "Sadece sıkılabilenleri göster", kartta/tabloda Sıkılabilir · Dikkatli · Sıkılmaz · Bilgi yok, sıkılmazda "salmadan önce N gün bekleyin". Migration `20261213003500_yararli_bocek` (+ `private.pesticide_beneficial_apply/_load_from_github`, tam yükleme bunu da yapar).
- **Testler:** pgTAP `19_yararli_bocek`, vitest `pesticide.test.ts` (beneficialLine, safeForAll); yerelde pgTAP 547, birim 269, e2e 41/41.
- **Not:** Expo web geliştirme ekranındaki "Received false for a non-boolean attribute" uyarısı bu işten önce de vardı (yalnız geliştirme modunda).

## 2026-12-12 — İlaç Bilgisi: sera sebzesi düğmeleri ve simgeler

- **İstek (Ramazan):** pilot denemeler sera sebzelerinde. Bitki düğmeleri Domates, Biber, Salatalık, Patlıcan, Kabak ve Tümü (Tümü kalır, diğer bitkiler de orada). Beş sebzenin yanında WhatsApp simgeleri gibi küçük resim, Tümü simgesiz. Bombus kutusunda arı simgesi.
- **Yapılanlar:** `private.pesticide_crop_group()` (Bakanlıktaki "HIYAR" = Salatalık), kısıt beş gruba genişletildi, yüklü kartlar yeniden gruplandı. Simgeler 🍅 🌶️ 🥒 🍆, Kabak için standart emoji olmadığından küçük yeşil kabak çizimi (mobil `CropIcon.tsx`, web `Pesticides.tsx`). Web'de bitki seçimi açılır listeden düğmelere geçti. Bombus satırı yalnız domates kartlarında (veri yalnız domates için).
- **Canlı veritabanı:** migration `20261212193751_ilac_bilgisi_bitkiler` uygulandı (PR #42). Kart sayıları: domates 2.890 (2.572'sinde bombus), biber 1.224, salatalık 1.326, patlıcan 807, kabak 279, grupsuz 24.739; toplam 31.265, değişmedi.
- **Not:** TASARIM.md'deki "emoji yok" kuralının bilinçli istisnası, yalnız bu ekranın bitki düğmeleri ve bombus kutusu; Ramazan istedi.

## 2026-12-12 — İlaç Bilgisi menüsü (mobil + web) — TAMAMLANDI

- **İstek:** Ramazan'ın devir yazısı, İŞ 1. Bayi ve çiftçi hasat arası süreyi ve domateste bombus bekleme süresini salt okunur ayrı bir menüde görür. Plan onaylandı; iki kaynak satırı ("Hasat arası: Bakanlık BKÜ · tarih", "Bombus: üretici yan etki tabloları"), firma adı yok, doz ve ruhsat durumu yok.
- **Yapılanlar (PR #41):** `pesticide_cards` + `pesticide_dataset` tabloları (RLS açık, giriş yapan herkes yalnız okur, anon hiçbir şey). Mobil: bayi Diğer → İlaç Bilgisi, çiftçi 4. alt sekme. Web: üst menü İlaç Bilgisi (arama, bitki ve zararlı süzgeci, tablo). Metinler `tr.ts`'de, yardımcılar `packages/shared/src/pesticide.ts`.
- **Canlı veritabanı:** migration `20261212183436_ilac_bilgisi` uygulandı, ilk yükleme yapıldı: 31.265 kart, 2.184 bombus kaydı (2.572 domates kartında), kaynak tarihi 2026-12-12, tablo 24 MB.
- **3 ayda bir güncelleme:** `docs/ILAC_BILGISI.md`. Yükleme tek işlem; kaynak açılmazsa, başlık bozuksa veya veri %80'in altına düşerse hata verir ve eski veri kalır.
- **Testler:** pgTAP `17_ilac_bilgisi`, vitest `pesticide.test.ts`; CI yeşil.
- **Sıradaki:** Ramazan yeni APK'da ve web sitesinde dener. İŞ 2 (yararlı böcek) ayrı iş, bu PR'a dahil değil.

## Yeni tasarım — TAMAMLANDI (başlangıç: 2026-12-09, Ramazan "harmanla ve yap" dedi; KARARLAR 56)

Dal: `claude/yeni-tasarim-1796802391`. Limit dolarsa başka hesap buradan devam eder: kutusu boş ilk adımdan başla, her adım sonunda commit + bu listeyi güncelle.
- [x] 1. Tema ve temel bileşenler (`packages/theme`, `components/ui.tsx`, `form.tsx`): açık zemin, beyaz kart + gölge, büyük başlıklı açık üst alan, yumuşak düğmeler, simge seti (`Icon.tsx`)
- [x] 2. Gezinme: bayi alt çubuk (Planlar · Çiftçiler · + Yeni plan · Ziyaret · Diğer) + "Diğer" alttan paneli; soldan menü kaldırılır; çiftçi simgeli 3 sekme
- [x] 3. Listeler: plan / çiftçi / arazi / ziyaret satırları (baş harf/simge, durum hapı, ›), boş durumlar
- [x] 4. Plan ekranı + plan yazma: numaralı sulama adımları, formül yok (her yerde), bant kırılmaz, durum hapı
- [x] 5. Çiftçi Planlarım: en yeni plan büyük kart; çiftçi yazı varsayılanı Normal
- [x] 6. Seçimler: bölmeli süzgeç, simgeli arama + ✕, iptal onay penceresi, alttan kısa bildirim, aşağı çekip yenile
- [x] 7. Kalan ekranlar (detay/form/katalog/hesap) yeni görünümde kontrol
- [x] 8. Web sitesi aynı görünüm (giriş, bayi görünümü, yönetici paneli; formül yok)
- [x] 9. Testler: birim 249, e2e 41/41, tarama temiz. PR #36 CI yeşil, birleşti (0e68ee4). APK sürüm 18 Ramazan'a gönderildi. Sıradaki: Ramazan telefonda dener, geri bildirimler not edilir.

## 2026-12-09 — Mobil yeniden tasarım: araştırma aşaması (İŞLEM YAPILMAZ)

- **Ramazan:** "İşlem yapma, sadece not al. Mobil tasarımı değiştireceğiz; araştırma sonucuna göre yeniden tasarlayacağız." Yeni özellik eklenmez.
- **Araştırma + görseller:** `docs/tasarim/yeniden-tasarim-2026-12-09/README.md` (sorunlar, kaynaklar, A/B/C yönleri, ekran örnekleri). Liste: YOL_HARITASI "Toplu düzeltme listesi 3".
- **Bu gece yapılanlar (birleşti):** PR #29 toplu düzeltme 2, #31 web giriş sayfası, #32 Google ile kayıt ol, #33 takvimle tarih seçme (yeni bağımlılık `@react-native-community/datetimepicker`), #34 öneri görselleri. APK sürüm 16 Ramazan'a gönderildi.
- **Açık:** PR #35 (uygulama simgesi + bu notlar) CI yeşil, Ramazan "işlem yapma" dediği için birleştirilmedi — onay bekliyor.
- **Sıradaki adım:** Ramazan A/B/C yönünü seçer → seçilen yönde örnek ekranlar → "başla".


## Toplu düzeltme listesi 2 — TAMAMLANDI (başlangıç: 2026-12-09 02:35, Ramazan "başla" dedi)

Devralan oturum/hesap buradan devam eder. Dal: `claude/toplu-duzeltme-2-1796760328`, taslak PR #29. Liste: YOL_HARITASI "Toplu düzeltme listesi 2" (madde bitince [x]).
Ramazan kararları: bayide soldan açılan menü (☰ + "Menü" yazısı), çiftçide alttaki 3 sekme kalır; bayi açılış ekranı = Gübreleme Planlaması (ayrı "Özet" sekmesi yok); bayi yazıları bir kademe küçük + "Yazı boyutu" ile büyütülebilir, çiftçi tarafı büyük; fotoğraf yok; uyarı koyu turuncu.
Limit dolarsa 07:02'de hatırlatma kurulu (trig_018gAxtoyPcnSvx8YFjf3pv7). Haftalık limit dolarsa Ramazan başka hesaptan devam eder.

**Sıradaki adım:** Ramazan yeni APK'yı telefonda dener; geri bildirimler yeni toplu listeye not edilir (Ramazan "başla" demeden yapılmaz).

İlerleme (sırayla):
- [x] 1. Taslaktaki işleri bağla: durum etiketleri, üstte geri (çerçeveli düğme), yeni plan seçimi, çiftçi arazileri hatası
- [x] 2. Bayi açılış = Gübreleme Planlaması (`dealer/plans.tsx` + `components/DealerSummary.tsx`), sayılar → `plans/filtered.tsx` (today/sent_today/drafts/author), Çiftçiler'de Uygulamada süzgeci, "Özet" sekmesi kaldırıldı
- [x] 3. Soldan açılan menü (bayi): `components/DealerMenu.tsx` (+ `Icon.tsx`, logo `assets/logo-sade.png`), alt sekme çubuğu gizli; "Diğer" → "Hesabım"
- [x] 4. Ziyaret 7 gün (`STALE_VISIT_DAYS=7`, harita renkleri, web) + Ziyaret'te gün seçimi (3/7/15/30 + Başka)
- [x] 5. Arazi ekranı: tek bilgi kartı + "Araziyi düzenle", tek "Konumu belirle" (GPS'te açılır, kayıtlı konum gri işaret; `map-html` `saved`), "işaretlendi" yazısı yok
- [x] 6. Plan ekranı: sulama renkleri (`stageColor`), tarih bantta, "dekar başına" şeritte, çok sulama uyarısı (koyu turuncu) + "Planın sonu"; web bayi plan görünümü de aynı
- [x] 7. Çiftçi Planlarım: arazi başına en yeni plan (`splitLatestPerField`, birim testli), "Eski planlar (n)" → `plans/old.tsx`
- [x] 8. Yazı boyutu (`components/Text.tsx`, `lib/text-size.tsx`, `app/text-size.tsx`; bayi Normal=0,88, çiftçi Normal=1) + ince kartlar (1 px `colors.line`) + bantta logo; e2e 41/41 (menü, açılış sayıları, yazı boyutu, plan uyarısı)
- [x] 9. Web tanıtım sayfası (fotoğrafsız; Ramazan: giriş sayfası küçültüldü, Google ile giriş kaydırmadan görünür → üstte tek cümle + Android/iPhone, özellikler formun altında): `apps/web/src/Intro.tsx` giriş formunun üstünde; Android indir (`APK_LATEST_URL`), iPhone'da aç (`/uygulama/`), 4 özellik, Bayi başvurusu; logo `public/logo.png`
- [x] 10. Testler: birim 249, pgTAP 503 (17 dosya), entegrasyon 81, Realtime 3, uçtan uca 41/41; gizli bilgi + terim taraması temiz. Canlı migration `20261208235810_bayi_ozet` uygulandı (yerel dosya adı aynı; `dealer_dashboard` parmak izi yerel = canlı; yeni güvenlik uyarısı yok). PR #29 CI yeşil, 2026-12-09 00:14'te `main`'e birleşti (36e5459); APK derlemesi main'de

## 2026-12-08 — Ramazan'ın telefon denemesi: düzeltmeler (KARARLAR 52)

- **Çalışanlar (Ramazan'ın telefonunda):** başvuru → onay, harita, yol tarifi (Google Haritalar), WhatsApp ile paylaş.
- **Düzeltilenler:** plan yazmada toplu gübre seçimi + satırda miktar/birim; katalogda formül satırı kaldırıldı; arazi formunda "Diğer ürün" tekrarı; "Haritada düzelt" telefonun konumuyla açılır, "Bulunduğum yere getir" kaldırıldı; web'de yönetici+bayi sahibinin bayi sekmeleri onaydan sonra kendiliğinden gelir.
- **Testler:** uçtan uca 37/37 (yeni plan akışı: iki gübre birlikte seçim, boş miktar uyarısı, L birimi; "Diğer ürün" boş kalır), birim testleri (toplu ekleme/miktar okuma).
- **Sıradaki adım:** Ramazan'ın telefon kontrolleri (push, QR, güncelleme, büyük yazı, iPhone web) → Tasarım.

## 2026-12-08 — Faz 16 — Müşteri gibi uçtan uca kontrol

- **Yeni test `e2e/musteri.mjs` (KARARLAR 51):** temiz veritabanında 37 adım, 4 cihaz (bayi sahibi telefonu, çalışan telefonu, çiftçi telefonu, yönetici bilgisayarı) + web bayi görünümü. Hepsi geçti. CI'a ayrı iş olarak eklendi ("Müşteri gibi uçtan uca"); hata olursa ekran görüntüleri iş çıktısında.
- **Bulunan ve düzeltilen kullanım hatası:** Sahip çalışanı ekleyince çalışanın "Bayi kaydınız yok" ekranı kendiliğinden güncellenmiyordu (uygulamayı kapatıp açmak gerekiyordu; ekranda yenileme düğmesi de yok). Artık kişinin kendi üyelik kaydı canlı dinleniyor, bayi menüsü kendiliğinden açılıyor (`dealer-pending.tsx`).
- **Test aracı notları:** uygulamanın web sürümü önceki ekranı gizli tutar → testte yalnız görünen öğeler; Türkçe "İ" etiketlerinde tam eşleşme.
- **Kalan (Ramazan'ın telefonunda):** push, GPS, WhatsApp uygulaması, QR, APK güncellemesi, büyük yazı, iPhone web sürümü (liste sohbette verildi).
- **Sıradaki adım:** Ramazan'ın telefon kontrolleri → Tasarım (KARARLAR 49, logo dahil).

## 2026-12-08 — Düzeltme: bayi başvurusundan sonra boş ekran (Ramazan'ın telefonunda bulundu)

- **Belirti:** Başvuru gönderilince (ve uygulama kapatılıp açılınca) ekran boş kalıyor, yanıp sönüyordu.
- **Neden:** Bayi üyeliği yeniden yüklenirken "yükleniyor"a düşüyordu → bayi kimliği kaybolup canlı dinleme kapanıyor/açılıyor → her açılış yeni yeniden yükleme başlatıyordu (sonsuz döngü; yerelde 8 saniyede 372 sorgu).
- **Düzeltme:** `useDealerMemberships` yeniden yüklenirken aynı kullanıcının son bilgisini korur (`apps/mobile/src/lib/auth.tsx`).
- **Doğrulama (tarayıcı, yerel):** başvuru sonrası 8 sn'de 3 sorgu, "Başvurunuz inceleniyor" görünür; kapat-aç sonrası 4 sorgu, ekran dolu; yönetici onaylayınca bayi menüsü kendiliğinden açılır. Diğer canlı ekranlar aynı kalıbı kullanmıyor (kontrol edildi); web etkilenmiyor.

## 2026-12-08 — Faz 15 — Abonelik + push tekrar gönderim engeli tamamlandı

- **Abonelik (KARARLAR 47):** Ödeme uygulamada alınmaz; yönetici panelinde **Abonelik** sekmesi: kontrol anahtarı (varsayılan **kapalı**, açarken onay + kaç bayinin etkileneceği), bayi durumları (Tümü / Aboneliği yok / 7 gün içinde bitecek / Süren, arama), bayi başına "Abonelik ekle / geçmiş": Aylık / Yıllık / Ücretsiz (gün), başlangıç (süren dönemin ertesi günü), bitiş otomatik, tutar + not isteğe bağlı, geçmiş ve onaylı silme. Erişim kayıtlarında Türkçe satırlar.
- **Salt okunur:** kontrol açıkken dönemi olmayan bayi veritabanında yazamaz (tek kaynak `private.my_active_dealer_ids`), okur; çiftçi etkilenmez. Telefonda üst bantta şerit (bitti/askı kırmızı, son 7 gün sarı; Realtime ile yenilemeden gelir/gider), Diğer → **Abonelik** ekranı (tutar ve geçmiş yalnız sahibe). **Ramazan kararı:** süresi biten bayiye iletişim/yenileme bilgisi yazılmaz. Yazma hatası metni: "Yetkiniz yok ya da bayi hesabınız şu an yalnız görüntülemeye açık."
- **Push tekrar gönderim engeli (KARARLAR 48):** `claim_push_notifications` (kilitli üstlenme); `push-dispatch` Edge Function canlıda sürüm 2.
- **Veritabanı:** migration `20261208181004_abonelik` canlıya uygulandı; yerel = canlı (parmak izi aynı, 319 öğe). Yeni güvenlik uyarısı yalnız bilinçli SECURITY DEFINER (2 fonksiyon).
- **Testler:** pgTAP 496 (yeni `15_abonelik`, 43 test), birim 243 (yeni `subscription.test.ts`, audit), entegrasyon 81, Realtime 3; tarayıcıda 9 adım (yönetici web + bayi çalışanı telefonu: kontrolü aç → şerit, kayıt reddi, yıllık abonelik → şerit kalkar/kayıt olur, Abonelik ekranı tutarsız, erişim kayıtları, silme → şerit geri, kontrol kapat).
- **Kararlar:** KARARLAR 47–49 (49: tasarım en sona — mobil + web + tanıtım; AI SaaSavran dosyaları incelenip öneri sunulacak). YOL_HARITASI "Son" bölümü güncellendi.
- **Açık:** Abonelik kontrolü canlıda **kapalı**; Ramazan isteyince açılır (önce bayilere dönem tanımlanmalı). Gerçek telefonda push ve güncelleme denemesi Ramazan'da.
- **Sıradaki adım:** Faz 16 testleri (küçük ekran, büyük yazı, çoklu bayi/çiftçi senaryoları) → en son Tasarım (KARARLAR 49).

## 2026-12-08 — APK (EAS) + Firebase push + iPhone için web sürümü

- **Expo/EAS:** Ramazan'ın Expo hesabı (`rmznsvrn`), proje `@rmznsvrn/savran-arazi-takip` (projectId app.json'da). `eas.json`: `preview` = APK (müşterilere dosya), `production` = AAB (Play, sonra). İmza anahtarı Expo'da (EAS yönetir). Supabase adresi + publishable anahtar EAS ortam değişkeni. Expo erişim anahtarı Default ortamda (proxy), repoda yok.
- **Firebase (push):** proje `savran-arazi-takip-d00b3`; `google-services.json` EAS dosya değişkeni `GOOGLE_SERVICES_JSON` → `app.config.js` (repoya girmez; gizli anahtar taraması Google anahtarını engelliyor). FCM V1 servis hesabı anahtarını Ramazan Expo'ya yükledi (doğrulandı, Claude görmedi).
- **iPhone testi (KARARLAR 45):** uygulamanın web sürümü `arazi.aisaasavran.com/uygulama` (site derlemesine eklendi; CI'daki ayrı "Mobil web çıktısı" adımı web derlemesine katıldı). Tarayıcıda iPhone 13 görünümünde 5 adım geçti (giriş, Planlar, Çiftçiler, yenileme, ana site). **iPhone uygulaması unutulmayacak** → YOL_HARITASI Faz 16.
- **APK GitHub'da (KARARLAR 46):** Expo ücretsiz kuyruğu çok yavaştı → `.github/workflows/apk.yml` (eas build --local, Expo'daki imza anahtarı; `EXPO_TOKEN` GitHub gizli değeri). İlk APK (push'suz, google-services.json yerel derlemeye gelmemişti) Ramazan'a gönderildi; düzeltme: `eas env:pull` + APK'da Firebase denetimi. Expo kuyruğundaki derlemeler iptal edildi.
- **Uygulama içi güncelleme (Savran Analiz yöntemi):** açılışta `version.json` → "Yeni sürüm hazır — Güncelle" → APK iner → Android kurulum ekranı. Ortak mantık `packages/shared/src/app-update.ts` (birim testli), uygulama `src/lib/app-update.ts` + `UpdatePrompt`; izin `REQUEST_INSTALL_PACKAGES`. APK yalnız arm mimarileri (küçülme).
- **Açık:** Güncelleyicili APK'yı Ramazan bir kez elle kuracak; sonraki sürümler açılışta gelir. Gerçek telefonda push ve güncelleme denemesi Ramazan'ın telefonunda yapılacak.

## 2026-12-08 — Yönetici paneli: Çiftçiler + dağıtım kararı (APK)

- **Ramazan isteği:** Yönetici panelinde bayiler ve çiftçiler görünsün → **Çiftçiler** sekmesi (bayi seçimi, ad/telefon araması, bayi, arazi sayısı, uygulamaya bağlı mı); Bayiler kartında çiftçi sayısı + "Çiftçilerini gör". Yalnız okuma; planlar ve ziyaretler yöneticiye kapalı (KARARLAR 43).
- **Veritabanı:** migration `20261208141128_yonetici_ciftci_okuma` canlıya uygulandı; yerel = canlı (public politikaları 50/50, parmak izi aynı). Güvenlik uyarılarında yeni bulgu yok.
- **Testler:** pgTAP 453 (yönetici çiftçi/arazi/bağlantı görür, plan/ziyaret göremez, çiftçi ekleyemez/değiştiremez), entegrasyon `yonetici.test.ts` güncellendi; tarayıcıda 3 adım.
- **Dağıtım kararı (KARARLAR 44):** Mağaza yok; Android APK Ramazan'a verilecek, müşterilere o gönderecek. iPhone için Apple hesabı gerekir.
- **Ramazan'ı bekleyen:** Expo hesabı + erişim anahtarı (APK derlemesi ve push), Firebase (Android push). Adımlar sohbette verildi; Ramazan müsait olunca yapılacak.
- **Sıradaki adım:** Expo anahtarı gelince EAS projesi + APK derlemesi; Firebase ile push denemesi. Sonra Faz 15 — Abonelik.

## 2026-12-08 — Faz 14 — Web bayi görünümü ve yönetici paneli (tasarımdan bağımsız kısım) tamamlandı

- **PR #17 (Faz 13 iptali) zaten birleşmişti.**
- **Bayi web görünümü (salt okunur, canlı):** sekmeler Planlar · Çiftçiler · Ziyaret · Harita · İptal Edilenler. Çiftçi detayı (bağlı mı, araziler + son ziyaret, planları), arazi detayı (bilgiler, Yol tarifi, son ziyaret + geçmiş, sezonlar, planları), plan detayı (sulamalar, dekara miktar, not). Harita mobildeki aynı sayfa (`mapHtml` → `packages/shared/src/map-html.ts`'e taşındı; mobil de oradan kullanıyor). Adres yönlendirmesi `#/…` (ek kütüphane yok; yenilemede aynı ekran, geri tuşu çalışır).
- **Yönetici paneli:** Başvurular · Bayiler (askıya al onaylı / yeniden etkinleştir) · Üye no arama · Katalog (merkezi ürün) · Erişim kayıtları. Yeni istemci fonksiyonları `packages/supabase-client/src/admin.ts`; `parseMemberNoInput`, `classifyAudit` (`packages/shared`).
- **Veritabanı:** değişiklik yok (yönetici izinleri Faz 1/3'teki RLS ile zaten vardı). Canlıda migration uygulanmadı.
- **Testler:** birim 225 (yeni: üye no yazımı, erişim kaydı sınıflandırma), entegrasyon 81 (yeni `yonetici.test.ts`, 6 test: bayi başka bayiyi göremez/askıya alamaz, askıdaki bayi yazamaz, bayi merkezi ürün ekleyemez/değiştiremez, bayi erişim kayıtlarını göremez, yönetici çiftçi verisini göremez), pgTAP 447, Realtime 3; tarayıcıda (Playwright, yerel) 19 adım: bayi 12 + yönetici 7 (canlı çiftçi ekleme ve canlı iptal dahil).
- **Kalan (Faz 14):** tanıtım sayfası ve web görsel tasarımı — tasarım yönü Ramazan'la netleşince (KARARLAR 31). Abonelik yönetimi Faz 15.
- **Sıradaki adım:** **Faz 15 — Abonelik** planı (aylık/yıllık, ücretsiz tanımlama, süre bitince salt okunur) + telefona kurulum (Expo/EAS + Firebase, Ramazan'ın hesabıyla).

## 2026-12-08 — Faz 13 iptal edildi (Ramazan)

- Faz 13 birleştirilmişti (PR #16); Ramazan "Mesaj gönder" fikrini iptal etti. Bayinin "Mesaj gönder" ekranı, çiftçinin "Bayi mesajları" ekranı, istemci fonksiyonları, metinler ve testler kaldırıldı. `send_dealer_message` canlıdan silindi (migration `20261208102129_bayi_mesaji_iptal`; canlıda gönderilmiş mesaj yoktu). KARARLAR 41 güncellendi. Plan bildirimleri aynen çalışıyor.
- **Sıradaki adım:** **Faz 14 — tasarımdan bağımsız web işleri** (bayi web görünümü + yönetici paneli).

## 2026-12-08 — Faz 13 — Bayinin özel mesajı tamamlandı

- **Faz 12 birleştirildi** (PR #15).
- **Veritabanı (migration `20261208091053_bayi_mesaji`, canlıya uygulandı; yerel = canlı md5):** `send_dealer_message` (aktif bayi üyesi; 1–300 karakter; bağlı her çiftçi hesabına bildirim; 24 saatte en fazla 5).
- **Mobil:** Bayi çiftçi detayında "Mesaj gönder" (kalan karakter sayacı; bağlı değilse açıklama). Çiftçi Profil → "Bayi mesajları" (canlı, açınca okundu); mesaj bildirimine dokununca bu liste açılır.
- **Testler:** pgTAP 461 (yeni 15, 14 test), entegrasyon 76, birim 221; tarayıcıda 5 adım (iki cihaz, canlı).
- **Sıradaki adım:** **Faz 14 — Web ve yönetici paneli** (web tasarımı en sona — KARARLAR 31).

## 2026-12-08 — Faz 12 — Harita ve rota tamamlandı

- **Faz 11 birleştirildi** (PR #14). **Ramazan kararı:** Expo/Firebase bağlantısı (push'un gerçek telefona gelmesi) Faz 15'te telefona kurulumla birlikte yapılacak.
- **Altyapı (KARARLAR 40):** MapLibre GL JS + OpenFreeMap — ücretsiz, hesap/anahtar yok. Aynı harita sayfası telefonda WebView (`react-native-webview`), webde iframe; kütüphane sabit sürüm + SRI.
- **Harita sekmesi:** renkli iğneler (son 30 gün yeşil / 30+ turuncu / hiç kırmızı) + renk açıklaması, konumsuz arazi sayısı; iğne kartı (Yol tarifi · Rotaya ekle · Araziyi aç; dokunulan iğne ortalanır); rota (en fazla 10, en yakından sıralı, Google Haritalar çok duraklı bağlantı). Yeni konum/ziyaret canlı gelir.
- **Arazi detayı:** "Haritada düzelt" → iğne sürükle / dokun → "Bu konumu kaydet".
- **Veritabanı:** değişiklik yok (mevcut arazi + ziyaret verisi).
- **Testler:** birim 221 (yeni map.test.ts: renk, mesafe, sıralama, rota bağlantısı); tarayıcıda 4 adım (iğne renkleri, kart, rota bağlantısı, haritaya dokunarak konum düzeltme ve kayıt).
- **Not:** Telefonda harita WebView'de çalışır; gerçek cihaz denemesi Faz 15 kurulumunda. Uydu görüntüsü yok.
- **Sıradaki adım:** **Faz 13 — Bayinin özel push mesajı.**

## 2026-12-08 — Faz 11 — Push bildirimleri (sunucu + uygulama) tamamlandı

- **Faz 10 birleştirildi** (PR #13; canlıda `20261208082003_baglanti_kodu`).
- **Veritabanı (migration `20261208083140_push_bildirimleri`, canlıya uygulandı; yerel = canlı md5):** `notify_plan_sent` tetikleyicisi (KARARLAR 34/39 kuralı, tekrar engeli), `dispatch_push` (pg_net → Edge Function; Vault'ta ayar yoksa atlanır), `register_push_token` / `unregister_push_token`, `check_push_dispatch_secret` (yalnız service_role).
- **Edge Function `push-dispatch` (canlıda, verify_jwt kapalı, sırla korumalı):** Expo Push'a 100'lük parçalarla gönderir, kaldırılmış cihazı kapatır, hata olursa 5 kez dener. Sır veritabanında rastgele üretildi (Vault), kimse görmedi. Canlı deneme: anahtarsız 401, yanlış anahtar 401, veritabanından gerçek çağrı 200.
- **Mobil:** `expo-notifications` + `expo-device`; çiftçi girişinden sonra izin + cihaz kaydı, bildirime dokununca plan açılır, çıkışta cihaz kapatılır.
- **Testler:** pgTAP 447 (yeni 14, 28 test), entegrasyon 75 (yeni push.test.ts), birim 215 (gönderim çekirdeği 6 test, sahte Expo ile).
- **Açık — Ramazan'ın hesabı gerekiyor:** Gerçek telefona bildirim gelmesi için Expo projesi (EAS, ücretsiz) ve Android için Firebase/FCM (ücretsiz) bağlanmalı; iPhone için Apple geliştirici hesabı (yıllık ücretli, mağaza aşaması). O zamana kadar uygulama izin istemez/kaydetmez (projectId yok), sunucu tarafı hazır bekler.
- **Sıradaki adım:** Expo/Firebase bağlantısı için Ramazan'a en kısa adımlar; sonra **Faz 12 — Harita**.

## 2026-12-08 — Faz 10 — Çiftçi bağlantı kodu tamamlandı

- **Toplu düzeltmeler birleştirildi** (PR #12; birim migration'ı canlıda `20261208080131`).
- **Veritabanı (migration `20261208082003_baglanti_kodu`, canlıya uygulandı; yerel = canlı):** `create_link_code` (bayi; 4 rakam, 30 dakika, tek kullanımlık, yalnız SHA-256 özeti saklanır, eski kod geçersiz olur), `redeem_link_code` (çiftçi; 15 dk'da 5 yanlış deneme sınırı, `link_code_attempts`), `farmer_links` Realtime yayınına eklendi.
- **Mobil:** Bayi çiftçi detayında "Uygulamaya bağla" (büyük kod, QR, "WhatsApp ile gönder", canlı "Uygulamaya bağlı"); çiftçi "Bayi kodunu gir" ekranı (`/baglan?kod=` ile hazır yazılı), bayisi yoksa Planlarım'da büyük düğme, Profil'de bağlı bayiler + "Başka bayi ekle". QR için `react-native-qrcode-svg` + `react-native-svg` (ücretsiz, açık kaynak).
- **Web:** `arazi.aisaasavran.com/baglan?kod=…` sayfası (kodu gösterir, "Uygulamada aç").
- **Testler:** pgTAP 419 (yeni 13, 24 test), entegrasyon 73 (yeni baglanti.test.ts), birim 209; tarayıcıda 8 adım (2 telefon + web).
- **Not:** Uygulama mağazada yokken "Uygulamada aç" (savranarazi://) yalnız uygulama yüklü telefonda çalışır; web sayfası kodu gösterdiği için çiftçi kodu elle de yazabilir. Universal/App Links mağaza yayınında (Faz 15) eklenebilir.
- **Ortam notu:** Bu sanal makinede yerel 54322 portu dolu; yerel testlerde `config.jsonc` portu geçici 54332 (commit edilmedi).
- **Sıradaki adım:** **Faz 11 — Push bildirimleri** (KARARLAR 34 kuralı).

## 2026-12-08 — Toplu düzeltmeler (Ramazan'ın listesi)

- **Faz 9 birleştirildi** (PR #11).
- **Birimler yalnız kg ve L:** veritabanı kısıtları + `save_plan_draft` (migration `20261208080131_birim_kg_l`, canlıya uygulandı; yerel = canlı), uygulamada birim seçeneği kg / L; yeni gübrede **her zaman kg** seçili (katalog birimi kullanılmaz; ürün formunda ve katalog satırında birim kaldırıldı).
- **"WhatsApp'ta paylaşıldı" ekranda yok:** paylaşılan plan da "Gönderildi" görünür; paylaşım mesajı "WhatsApp açıldı. Kişiyi seçip gönderin."
- **"Sürüm N" ekranda yok:** güncellenmiş planda yalnız "Güncellendi" (bayi listesi, çiftçi Planlarım, detay, web); düzenleme başlığı "Planı düzenle"; geçmiş listesi tarih-saat ile. WhatsApp metninin başı yalnız "GÜNCELLENDİ".
- **Testler:** pgTAP 395 (yeni 12_birim_kg_l), entegrasyon 69, birim 200, realtime 3; tarayıcıda 10 adım (L varsayılanlı "İz element" seçilince de kg geliyor).
- **Ortam notu:** Yeni sanal makinede yerel 54322 portu başka bir şey tarafından tutuluyordu; yerel doğrulama için `config.jsonc` portu geçici olarak 54332 yapıldı (commit edilmedi).
- **Sıradaki adım:** **Faz 10 — Çiftçi menüleri** (bağlantı kodu / QR / link).

## 2026-12-08 — Faz 9 — Ziyaret takibi tamamlandı

- **Faz 8 birleştirildi** (PR #10).
- **Karar (Ramazan):** Şimdilik ayrı ziyaret kaydı yok; **yeni plan yazılınca** o araziye ziyaret sayılır, yeni sürüm sayılmaz (KARARLAR 37). İlk yazdığım "Ziyaret kaydet" ekranı kaldırıldı.
- **Veritabanı (migration `20261208032314_ziyaret_takibi`, canlıya uygulandı; yerel = canlı (md5)):** `list_field_visits` (son ziyaret, ziyaret eden, sayı; Tümü/Hiç gidilmeyen/30 günden eski; arama; yalnız bayi üyeleri) + yeni plan → ziyaret tetikleyicisi.
- **Mobil:** Ziyaret sekmesi (arama, filtreler, canlı), arazi detayında "Son ziyaret" + "Ziyaret geçmişi". Ortak `Chip` bileşeni.
- **Testler:** pgTAP 390 (yeni 11, 28 test), entegrasyon 69, birim 199; tarayıcıda 6 adım (başka telefonda yazılan plan Ziyaret ekranına canlı geldi).
- **Ramazan'ın toplu düzeltme listesi** (kg/L, "WhatsApp'ta paylaşıldı" ve "Sürüm N" ekrandan kalkar, yalnız "Güncellendi") YOL_HARITASI'nda; **sıradaki iş bu.**
- **Sıradaki adım:** Toplu düzeltmeler → sonra **Faz 10 — Çiftçi menüleri** (bağlantı kodu).

## 2026-12-08 — Faz 8 — WhatsApp paylaşımı tamamlandı

- **Faz 7 birleştirildi** (PR #9).
- **Metin:** `packages/shared/src/whatsapp.ts` (kalıplar `tr.whatsapp`): KAPSAM §7 biçimi, yalnız "X kg/dekar", Sürüm 2+ için başta "GÜNCELLENDİ – Sürüm N", not, bayi adı, "Savran Arazi Takip". Snapshot testi.
- **Mobil:** Plan detayında ana buton "WhatsApp ile Paylaş" → önce kayıt (sürüm kilitlenir), sonra WhatsApp numarasız açılır; açılamazsa sistem paylaşım menüsü; web'de wa.me. iOS `LSApplicationQueriesSchemes`'e `whatsapp` eklendi. "Çiftçiye gönder" ikincil buton oldu.
- **Veritabanı:** Değişiklik yok (Faz 1'deki `plan_shares` yeterli) → canlıya migration yok.
- **Testler:** pgTAP 362 (yeni 10_whatsapp_paylasimi, 16 test), entegrasyon 68, birim 190; tarayıcıda 8 adım (metin birebir, durum, çiftçiye canlı, Sürüm 2 GÜNCELLENDİ, iptalde buton kalkar).
- **Yeni kural (Ramazan):** Push bildirim zamanlaması KAPSAM §8 + KARARLAR 34'e yazıldı; Faz 11'de uygulanacak.
- **Açık:** WhatsApp Business ile gerçek telefonda deneme cihaz derlemesi gerektiriyor (Faz 15 öncesi). Hitap "Merhaba Ad Soyad," varsayılan (KARARLAR 35) — Ramazan "Bey/Hanım" isterse değişir.
- **Sıradaki adım:** **Faz 9 — Ziyaret takibi.**

## 2026-12-08 — Faz 7 — Gübreleme planlaması tamamlandı

- **Veritabanı (migration `20261207233331_gubreleme_planlamasi`, canlıda uygulandı; yerel ve canlı fonksiyon tanımı + izinleri md5 ile birebir aynı):** `save_plan_draft` (tek seferde kaydet: yeni plan / taslağı değiştir / kilitli sürümden yeni sürüm; içerik denetimi, eşzamanlı düzenlemede `plan_stale`) ve `list_plans` (Planlar / İptal Edilenler / Planlarım / arazinin planları; İstanbul günü, Türkçe harfsiz arama). İkisi de `security invoker` → RLS ve Faz 1 kilit trigger'ları aynen geçerli. Supabase güvenlik denetiminde yeni bulgu yok.
- **Mobil:** Arazi detayında "Gübreleme planı yaz" + arazinin planları; plan yazma (katalogdan ürün → dekara miktar + birim + marka; sulama ekle/sil; not); plan detayı (sulama kartları, durum, Çiftçiye gönder, Düzenle → Sürüm N+1, İptal onaylı, eski sürümleri görme); Planlar ekranı (Bugün/Dün/Tarih seç + çiftçi araması, iptaller hariç); Diğer → İptal Edilenler; çiftçi Planlarım (yalnız gönderilenler, "Güncellendi – Sürüm N") + İptal Edilenler.
- **Web:** Bayi için salt okunur, canlı Planlar listesi + plan detayı (tam bayi web görünümü Faz 14'te).
- **Canlı güncelleme:** Planlar, plan detayı ve Planlarım Realtime dinler. Testte bulunan 2 hata düzeltildi: (1) aynı plan detayı iki kez açılınca kanal adı çakışıp uygulama çöküyordu → kanal adı ekran başına tekil; (2) sayfa yenilenince abonelik oturum yüklenmeden kuruluyordu, çiftçiye güncelleme gelmiyordu → önce oturum, sonra abonelik.
- **Testler:** pgTAP 346 (yeni 09, 52 test), entegrasyon 67 (yeni plan.test.ts: izolasyon + realtime), birim 186; tarayıcıda 4 cihazla (sahip Pixel, çalışan iPhone, çiftçi Pixel, web) 17 adım geçti.
- **Karar:** KARARLAR 33. **Açık soru 1 (birimler kg/g/L/ml)** hâlâ Ramazan onayında; varsayılanla ilerlendi.
- **Not:** Realtime, RLS'i olay anında kontrol eder; taslak kaydedilip hemen gönderilirse çiftçiye bir "yenile" sinyali erken gidebilir — içerik zaten gönderilenle aynı, zararsız.
- **Sıradaki adım:** **Faz 8 — WhatsApp paylaşımı.**

## 2026-12-08 — Faz 6 — Gübre kataloğu tamamlandı

- **Veritabanı (migration `20261207225743_gubre_katalogu`, canlıda uygulandı, yerel=uzak 10/10):** 32 merkezi ürün (kategori, formül, ek adlar, varsayılan birim, sıra); aynı-ad kuralı `tr_fold` ile Türkçe harfe duyarlı (merkezi ve bayi için ayrı).
- **Mobil:** Diğer → Gübre kataloğu (kategori düğmeleri + arama + liste, bayi ürünü etiketi), "Kendi ürününü ekle", bayi ürününü düzenle / listeden kaldır / geri al. Ortak `CatalogList` bileşeni Faz 7'de ürün seçimi için kullanılacak (`onSelect`).
- **Düzeltilen hatalar (testte bulundu):** (1) kategori sırası alfabetik geliyordu; (2) "Sıvı" vs "SIVI" aynı ad sayılmıyordu (Postgres `lower` Türkçe ı/İ bilmiyor); (3) hızlı filtre/aramada geç gelen eski cevap listeyi eziyordu → `useLatest` (katalog + Çiftçiler).
- **Testler:** pgTAP 294 (yeni 08_gubre_katalogu), entegrasyon 57 (yeni katalog), birim 146; tarayıcıda Faz 6 8 adım (2 kez), Faz 4 tekrar geçti.
- **Supabase onay soruları:** Canlıda `drop`/`update` içeren migration'larda Supabase bağlantısı Ramazan'a onay soruyordu; Ramazan "her zaman izin ver" yaptı (2026-12-08).
- **Ortam notu:** Oturum yeniden başlayınca Docker kapanıyor; `/var/run/docker.pid` eski kalırsa silip `dockerd` yeniden başlatılır.
- **Sıradaki adım:** **Faz 7 — Gübreleme planlaması** (plan oluştur: 1./2./3. Sulama + kalemler [ürün seç → dekara miktar + birim], sürümleme, iptal + İptal Edilenler, Planlar ekranı [Bugün/Dün/Tarih seç + çiftçi araması, iptaller hariç], plan detayı canlı, çiftçi Planlarım).

## 2026-12-08 — Faz 5 — Arazi tamamlandı

- **Mobil:** Çiftçi detayında "Araziler" + "Arazi ekle"; Arazi formu (ad, dekar "5,5"/"5.5", ürün hızlı seçim + serbest, çeşit, ekim tarihi gün.ay.yıl, not); Arazi detayı: "Konumu işaretle" (ön plan, tek okuma, ± m, kötü doğrulukta uyarı), "Yol tarifi" (Android/web Google, iPhone Apple + Google seçimi), Düzenle, Sezonlar + "Yeni sezon"; Çiftçi rolü "Arazilerim" (bayi adıyla, salt okunur).
- **Ayarlar:** `expo-location` (yalnız "kullanırken" izni, Türkçe açıklama; Android arka plan konum izni engelli); iOS `LSApplicationQueriesSchemes: comgooglemaps`.
- **Veritabanı değişikliği yok** (Faz 1 tabloları yeterli; konumu kimin/ne zaman işaretlediğini sunucu yazıyor).
- **Düzeltilen hata:** Konum tarihi UTC günüyle gösteriliyordu (gece işaretlenince bir gün geri) → İstanbul gününe çevriliyor (`formatTrDateOfTimestamp`, testli).
- **Testler:** birim (field yardımcıları 32), entegrasyon 47 (yeni: arazi/konum/sezon/çiftçi görünümü/izolasyon); tarayıcıda Faz 5 (sahte GPS ile) 10 adım geçti.
- **Ramazan yönetici yapıldı** (canlı `platform_admins`; üye no ST000002).
- **Karar:** Haritada iğne düzeltme Faz 12'ye; web tasarımı en sona (KARARLAR 30-31).
- **Sıradaki adım:** Faz 6 — Gübre kataloğu (seed verisi `GUBRE_KATALOGU.md`, kategori → ürün seçimi, bayi ürünleri).

## 2026-12-08 — Faz 4 — Çiftçi kaydı tamamlandı + web yayında

- **Web sitesi yayında:** https://arazi.aisaasavran.com (Cloudflare Pages, GitHub bağlı → main'e her merge'de otomatik yayın). Ramazan GitHub bağlantısını yaptı; ortam değişkenleri, alan adı ve DNS (`arazi` CNAME) Claude tarafından eklendi. Canlı paket doğrulandı (canlı Supabase'e bağlı).
- **Veritabanı (migration `20261207222806_ciftci_telefon`, uzakta uygulandı, yerel=uzak 10/10):** `farmers.phone_key` (son 10 hane, sunucu doldurur), indeksler.
- **Mobil:** Çiftçiler sekmesi (büyük arama: ad Türkçe karaktersiz / telefon; "Çiftçi ekle"; liste; canlı), Yeni çiftçi / Düzenle formu (mükerrer telefon uyarısı → "Yine de kaydet"), Çiftçi detayı.
- **Canlı güncelleme iyileştirmesi:** `useLiveTable` kancası — abonelik veritabanına bağlandığı an da liste yeniden yüklenir (ilk saniyelerdeki değişiklik kaçıyordu → düzeltildi; Çiftçiler, Çalışanlar, "inceleniyor" ekranları).
- **Düzeltilen kullanım sorunu:** Telefonu değişmeyen düzenlemede gereksiz mükerrer uyarısı çıkıyordu.
- **Testler:** pgTAP 285, entegrasyon 41 (yeni çiftçi testi), birim 114; tarayıcıda Faz 4 (2 telefon) 12 adım + Faz 3 tekrar 12 adım geçti.
- **İzin notu:** Ramazan sohbette "bütün izinleri veriyorum, benden izin isteme" dedi. CLAUDE.md §2'deki onay kurallarını değiştirmek otomatik güvenlik denetimince engellendi; kural metni değişmedi — Ramazan isterse CLAUDE.md'yi kendisi günceller.
- **Açık:** Ramazan canlıda henüz kayıt olmadı → kayıt olunca hesabı `platform_admins`'e eklenecek (e-posta sohbette verildi; repoya yazılmaz). Uygulama gerçek telefonda denenmedi (Expo Go / EAS).
- **Sıradaki adım:** Faz 5 — Arazi (arazi ekle/düzenle, sezon, "Konumu işaretle", "Yol tarifi").

## 2026-12-08 — Faz 3 — Bayi ve çalışan tamamlandı

- **Veritabanı (migration `20261207220406_bayi_calisan`, uzakta uygulandı, yerel=uzak parmak izi aynı):** `apply_for_dealer`, `review_dealer_application` (yalnız yönetici), `add_dealer_employee` (üye no ile), `remove_dealer_employee` fonksiyonları; bayi durumu `rejected` eklendi; onaysız/askıdaki bayi yazamaz (`my_active_dealer_ids`); tek sahip ve kişi başı tek aktif bayi (benzersiz indeks); `dealers` ve `dealer_members` Realtime yayınında.
- **Mobil:** Bayi kaydı yoksa başvuru formu (+ çalışanlar için "üye numaranızı sahibe söyleyin"); "Başvurunuz inceleniyor" ekranı onaylanınca kendiliğinden bayi menüsüne geçer; Diğer → Çalışanlar (ekle/çıkar, canlı liste) ve Bayi bilgileri (yalnız sahip).
- **Web:** Yönetici için "Bayi başvuruları" (Onayla/Reddet, canlı); bağlı olmayan kullanıcı için başvuru formu.
- **Testler:** pgTAP 269 (yeni 06_bayi_calisan), bayi entegrasyonu 8 (toplam auth+bayi 28), birim 102; tarayıcıda 3 cihazlı uçtan uca test (sahip telefonu + yönetici web + çalışan telefonu) 12 adım geçti.
- **Açık:** Ramazan'ın hesabı canlıda henüz yok → kayıt olunca `platform_admins`'e eklenecek (yönetici olur). Web sitesi henüz yayında değil (arazi.aisaasavran.com) → başvuru onayı için yayına alma (Cloudflare Pages + DNS) onay bekliyor. Uygulama telefonda denenmedi (Expo Go / EAS).
- **Sıradaki adım:** Faz 4 — Çiftçi kaydı planı.

## 2026-12-07 — Faz 2 — Giriş tamamlandı

- **Uygulama (PR #3, main'de):** Açılışta Bayi/Çiftçi seçimi → giriş / hesap oluştur / e-postaya gelen **6 haneli kodla** doğrulama / şifremi unuttum (kod + yeni şifre) / **Google ile giriş** (PKCE). Bayi ve çiftçi bölümleri giriş ister; bayi üyeliği yoksa "Bayi kaydınız yok" ekranı (başvuru Faz 3). Profil/Diğer: ad, üye no, Rol değiştir, Çıkış yap. Web'de aynı akışla bayi girişi. Ortak mantık `@savran/supabase-client` (auth.ts) + `@savran/shared` (auth.ts).
- **Bulunan ve düzeltilen hata:** Şifre yenilemede oturum, yeni şifre kaydedilmeden açılıyordu (çıkışla yarış). Artık ara adımlar geçici istemcide; oturum yalnız şifre kaydedilince açılır (testli).
- **Testler:** Birim 84, giriş entegrasyonu 20 (gerçek Auth + Mailpit; CI'da), tarayıcıda uçtan uca (Playwright, yerel): mobil 16 adım, web 10 adım.
- **Uzak Supabase ayarları (Management API ile, Claude yaptı):** site_url `https://arazi.aisaasavran.com`; izinli dönüş adresleri `savranarazi://**`, `exp://**`, site ve localhost; şifre ≥ 8; e-posta kodu **6 hane** (uzakta 8'di, düzeltildi); e-posta doğrulama zorunlu; Türkçe kodlu şablonlar (`supabase/templates/`).
- **E-posta:** Resend ↔ Supabase entegrasyonu (Ramazan bağladı): `smtp.resend.com`, gönderen `noreply@aisaasavran.com` / "Savran Arazi Takip". Canlı gönderim testi başarılı (test kullanıcısı silindi). aisaasavran.com Resend'de zaten doğrulanmış (AI SaaSavran ile aynı alan adı; DNS'e dokunulmadı).
- **Google:** Google Cloud projesi "Savran Arazi Takip", OAuth istemcisi (Web, dönüş: `https://votuyrcowabiflosbqxn.supabase.co/auth/v1/callback`); Supabase'de Google açık, Google giriş sayfası hatasız açılıyor.
- **Erişimler (Default ortamında, proxy ile):** `api.supabase.com` (auth config okuma/yazma izinli kişisel anahtar), `api.resend.com` (yalnız gönderme izinli anahtar — alan adı yönetimi gerekirse Full access anahtar gerekir). Cloudflare bağlantısı ile aisaasavran.com DNS'i yönetilebilir.
- **Açık / doğrulanmadı:** Google onay ekranının "Publish app" ile yayına alınıp alınmadığı buradan görülemiyor; yayında değilse yalnız Ramazan'ın hesabı Google ile girebilir — ilk gerçek kullanıcı testinde kontrol edilecek. Google girişi Expo Go'da dönüş adresi nedeniyle sorun çıkarabilir; geliştirme sürümüyle (EAS) denenecek. Resend ücretsiz plan: günde 100 / ayda 3.000 e-posta; Supabase e-posta sınırı saatte 25.
- **Ramazan'ın isteği:** İşleri Claude yapsın, Ramazan'ı uğraştırmasın; yalnız hesabını gerektiren zorunlu adımlarda, en az adımla çağrılsın.
- **Sıradaki adım:** **Faz 3 — Bayi ve çalışan** (bayi başvurusu, sahip, çalışan ekleme/çıkarma) planını sun, onay al.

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
