# Kesinleşmiş kararlar

Bu dosya `KAPSAM.md` ile çelişirse **bu dosya geçerlidir.** Son güncelleme: 2026-12-07.

## Ürün

1. **Terim:** "Reçete" yerine her yerde **"Gübreleme Planlaması"**. Aşamalar: **1. Sulama, 2. Sulama, 3. Sulama…** (gerektiği kadar eklenir).
2. **Hedef segment:** Sebze seracılığı (Antalya). Mısır/tahıl odaklı sıralama yapılmaz. Katalog suda çözünen gübrelere ağırlık verir.
3. **Kapsamın tamamı yapılacak, sırayla:** bayi uygulaması, çiftçi uygulaması, push bildirimleri, WhatsApp paylaşımı, harita ve rota. Sıra: `YOL_HARITASI.md`.
4. **Platform:** Android + iOS mobil uygulama. Web: **arazi.aisaasavran.com**.
5. **WhatsApp paylaşımı:** Gübreleme planı oluşturulduktan sonra plan ekranında **"WhatsApp ile Paylaş"** butonu. Bayi çalışanı WhatsApp'ta **kendi rehberinden kişiyi seçip** gönderir. Çiftçinin uygulamayı indirmiş olması gerekmez. Metin olarak gider; PDF/dosya yok.
6. **Toplam miktar yok, çuval sayısı yok.** (2026-12-07 değişikliği: önceki "dekar × miktar = toplam" fikri iptal.) Planda, uygulamada ve WhatsApp metninde her gübre için yalnızca **dekara verilecek miktar** yazılır: "20-20-20 — 2 kg/dekar".
7. **Konum:** Bayi araziye gidince "Konumu işaretle" ile telefonun GPS'inden alır. Çiftçinin gönderdiği konum linkini ekleme özelliği **yok.**
8. **Yol tarifi:** Kayıtlı konumdan telefonun harita uygulamasına yol tarifi açılır.
9. **Gübre adı:** "Bot" değil **"Bor"**. **"Şeker gübre" = amonyum sülfat** (Ramazan teyit etti; çiftçiler bu adla biliyor). Ekranda "Şeker gübre (Amonyum sülfat)" görünür.
10. **Görsel tasarım (seçildi):** B'nin lacivert üst bandı + C'nin mavi sulama şeritleri ve kalın büyük yazıları. Ayrıntı: `TASARIM.md`.
11. **Katalogdaki "Potasyum", "Fosfor", "Kalsiyum" vb. kalemler listedeki haliyle kalır.** Kullanıcı testlerinde istek gelirse değiştirilir; geliştirmeyi bekletmez.
12. **Repo herkese açık (public) kalacak.** Bu yüzden sır/anahtar/gerçek müşteri verisi kuralı kesindir.
13. **Giriş/kayıt:** **E-posta + şifre** veya **Google hesabıyla giriş**. SMS yok. (Supabase Auth: email/password + Google OAuth.) Şifre sıfırlama e-postayla.
14. **Hesaplar Ramazan Savran adına.** Google Play geliştirici hesabı **zaten var**. Apple Developer hesabı **daha sonra** alınacak; acelesi yok. iOS geliştirme ve testi sürer, App Store yayını hesap alınınca yapılır.
15. **Hazırlanacaklar:** (1) **Mobil uygulama — Android ve iPhone** (bayi ve çiftçi aynı uygulamada, girişte rol seçimi; bkz. madde 18); (2) **web sitesi** arazi.aisaasavran.com (tanıtım + yönetici paneli). Tek repo.
16. **Planlar ekranı (bayi menüsü):** Bayi sahibi ve **tüm çalışanlar**, bayi adına yazılmış bütün gübreleme planlamalarını görür. Açılışta **"Bugün"** yazılanlar listelenir. Tarih seçilebilir (Bugün / Dün / tarih seç). Üstte **çiftçi adı arama kutusu** vardır: çiftçi adı yazılınca o çiftçiye yazılmış tüm planlar (eskiler dahil) gelir. Listede her satır: çiftçi, arazi, ekili ürün, yazan çalışan, saat, durum (Gönderildi / WhatsApp'ta paylaşıldı). **İptal edilenler bu listede ve aramada görünmez.**
17. **İptal Edilenler menüsü:** İptal edilen planlar ayrı bir menüde saklanır (bayide "Diğer → İptal Edilenler", çiftçide "Planlarım" içinde ayrı "İptal Edilenler" bağlantısı). Gerekirse oradan açılıp bakılır; kendi içinde tarih ve çiftçi araması vardır. Silinmez, değiştirilemez, paylaşılamaz.
18. **Tek mobil uygulama, girişte rol seçimi:** "2 mobil uygulama" = **Android ve iPhone**. Uygulama açılınca büyük iki buton: **"Bayi girişi"** / **"Çiftçi girişi"**. Seçilen role göre kayıt/giriş yapılır ve yalnızca o rolün menüleri görünür (bayi: Çiftçiler · Ziyaret · Planlar · Harita · Diğer; çiftçi: Planlarım · Arazilerim · Profil). Seçim cihazda hatırlanır; Profil/Diğer menüsünden "Rol değiştir / çıkış" ile değiştirilir. Yetki yine sunucuda (RLS) kontrol edilir; rol seçimi sadece arayüzü belirler. Satıra dokununca plan detayı açılır. Sadece kendi bayisinin planları (RLS).
19. **Anlık senkron (2026-12-07, Ramazan):** Bir cihazda yapılan işlem (ör. bayi çalışanı Android'de gübreleme planı yazdı) aynı bayinin diğer cihazlarında (iPhone, başka Android) ve bilgisayarda (web) **sayfa yenilemeden, anında** görünür. Yöntem: Supabase Realtime (Postgres değişiklik yayını; RLS'e uyar, her kullanıcı yalnız yetkili olduğu satırların değişikliğini alır). İlgili tablolar (planlar, sürümler, çiftçiler, araziler, ziyaretler) Faz 1'de `supabase_realtime` yayınına eklenir; ekranlar Faz 7'den itibaren canlı dinler. Bu yüzden web sitesinde (arazi.aisaasavran.com) **bayi girişi ve bayi görünümü** de olur (tanıtım + yönetici paneline ek olarak). Ücretsiz plan sınırları: 200 eşzamanlı bağlantı, ayda 2 milyon mesaj — pilot için yeterli.

20. **"Görüldü" kaydı yok (2026-12-07, Ramazan):** Çiftçinin planı açıp açmadığı ("görüldü") kaydedilmez ve gösterilmez. Veritabanında böyle bir tablo yoktur.
21. **Veritabanı yetki modeli (Faz 1, 2026-12-07):** Tüm tablolarda RLS açık; giriş yapmamış kullanıcı hiçbir tabloya erişemez. Bayi üyeleri (sahip + aktif çalışanlar) kendi bayisinin her kaydını görür; çıkarılan çalışanın erişimi anında kesilir. Çiftçi yalnızca bağlı olduğu kayıtları ve **gönderilmiş/paylaşılmış** planları görür, hiçbir şey yazamaz. Sistem yöneticisi bayileri ve merkezi kataloğu yönetir, bayilerin çiftçi/plan verisini doğrudan göremez; yönetici değişiklikleri `admin_audit_log`'a yazılır. Gönderilen/paylaşılan sürüm veritabanı trigger'ı ile kilitlenir (tam yetkili bağlantı bile değiştiremez). Planda yalnızca dekar başına miktar sütunu vardır. Türkçe arama için `tr_fold` (ör. "sukru" = "Şükrü"). "Bugün" filtresi İstanbul saatine göre.

22. **E-posta doğrulama ve şifre yenileme 6 haneli kodla (2026-12-07, Faz 2):** Link yerine e-postaya 6 haneli kod gider; kullanıcı kodu uygulamaya/siteye yazar. Telefon, iPhone ve web'de aynı çalışır; e-postanın hangi cihazda açıldığı önemli değildir. Şifre en az 8 karakter. Kayıtta e-posta doğrulaması zorunlu. Şifre yenilemede oturum, yeni şifre kaydedildikten sonra açılır.
23. **E-posta gönderimi Resend ile (2026-12-07, Ramazan onayı):** Supabase'in ücretsiz e-postası saatte birkaç e-postayla sınırlı olduğu için doğrulama/şifre kodları Resend (ücretsiz plan, ayda 3.000 e-posta) üzerinden aisaasavran.com alan adından gönderilir. DNS kayıtları Cloudflare'de.
24. **Google ile giriş:** Google Cloud'da OAuth istemcisi Ramazan'ın Google hesabıyla açılır (Claude adım adım yönlendirir); istemci gizli anahtarı yalnız Supabase'e girilir, sohbete/repoya yazılmaz.

25. **Bayi başvurusu ve onay (2026-12-07, Ramazan):** Bayi olarak giren ve bir bayiye bağlı olmayan kişi başvuru formu doldurur (bayi adı, telefon, il, ilçe); bayi "inceleniyor" açılır, başvuran sahip olur. **Başvuruyu Ramazan (sistem yöneticisi) onaylar/reddeder** — web sitesindeki "Bayi başvuruları" sayfasından; işlem erişim kaydına yazılır. Onaylanmamış/askıdaki bayi veri yazamaz, yalnız okur. Onay anında sahibin telefonunda bayi menüsü kendiliğinden açılır (Realtime).
26. **Bayide tek sahip (2026-12-07, Ramazan):** Diğer herkes çalışandır. Sahiplik devri şimdilik yok.
27. **Çalışan ekleme üye numarasıyla:** Çalışan önce uygulamaya kayıt olur, üye numarasını (ST000012) sahibe söyler; sahip Diğer → Çalışanlar'dan ekler. Çıkarma onaylıdır ("Evet, çıkar"), erişim anında kesilir; geçmiş kayıtlarda adı kalır. Bir kişi aynı anda tek bayinin aktif üyesi olabilir. (Supabase güvenlik denetçisindeki "SECURITY DEFINER fonksiyonu giriş yapan kullanıcı çağırabilir" uyarıları bu 4 fonksiyon için bilinçlidir; yetki fonksiyon içinde denetlenir, testli.)

28. **Çiftçi kaydı (Faz 4):** Ad soyad + telefon zorunlu; köy/mahalle ve ilçe isteğe bağlı. Arama ad (Türkçe karaktersiz) veya telefonla. Aynı bayide aynı telefon **engellenmez** (aile aynı telefonu kullanabilir) ama kayıtta uyarı çıkar: "Bu telefonla kayıtlı çiftçi var… Yine de kaydet / Vazgeç"; düzenlemede yalnız telefon değişirse uyarır. "Ara" (telefonla arama) düğmesi yok (Ramazan, 2026-12-08).
29. **Web sitesi yayında (2026-12-08):** https://arazi.aisaasavran.com — Cloudflare Pages, GitHub'a bağlı: main'e her merge'de otomatik derlenip yayınlanır (build: `npm run build -w @savran/web`, çıktı: `apps/web/dist`, ortam değişkenleri Pages projesinde). DNS: `arazi` CNAME → `savran-arazi-takip.pages.dev` (proxied).

30. **Arazi (Faz 5):** Alan dekar ("5,5" ve "5.5" kabul), ekili ürün hızlı seçim (Domates, Biber, Hıyar, Patlıcan, Kabak, Fasulye) + serbest yazı, ekim tarihi "gün.ay.yıl". "Konumu işaretle": yalnız butona basınca ön planda tek GPS okuması, doğruluk "± 8 m" gösterilir, 50 m'den kötüyse "yeniden deneyebilirsiniz" uyarısı; arka plan konum izni Android'de engelli. "Yol tarifi": Android/web Google Haritalar; iPhone Apple Haritalar, Google Haritalar yüklüyse seçim. **Haritada iğne sürükleyerek düzeltme Faz 12 (Harita) ile yapılacak** (harita altyapısı/Google Maps anahtarı kararı orada). Çiftçi "Arazilerim"de yalnız görüntüler.
31. **Web sitesi tasarımı en sona (2026-12-08, Ramazan):** Şimdiki web görünümü iskelet; Ramazan "AI SaaSavran gibi bir şey" istiyor. Tüm fazlardan sonra ayrı iş olarak ele alınacak. Not: TASARIM.md'de önceki "AI SaaSavran ile aynı ton kullanılmaz" kuralı var — o aşamada Ramazan'la netleştirilecek.

32. **Gübre kataloğu (Faz 6):** Merkezi katalog `GUBRE_KATALOGU.md`'deki 32 ürünle yüklendi (migration `20261207225743`). Kategori sırası: NPK, Tek ve iki besinli, Mikro elementler, Biyostimülan/organik, Diğer. "kg veya L" yazan kalemlerde varsayılan birim: sıvılar L (İz element, Çinko, Çinko-Bor, Bor, Humik/Fulvik/Amino asit, Deniz yosunu), Şelatlı demir kg; planda değiştirilebilir. Arama ek adlarla: "amonyum sülfat"/"şeker" → Şeker gübre, formülle ("12-61-0" → MAP). Bayi ürünleri yalnız o bayiye görünür; aynı ad (Türkçe harfe duyarlı, `tr_fold`) engellenir; ürün silinmez, "listeden kaldır/geri al" (eski planlar etkilenmez). Bayi merkezi ürünü değiştiremez.
33. **Gübreleme planlaması (Faz 7):** Plan araziden yazılır (çiftçi ve ekili ürün araziden gelir). Sulamalar sırayla "1. Sulama, 2. Sulama…"; her sulamada en az bir gübre. Kalem: katalogdan ürün → dekar başına miktar ("2,5" veya "2.5") + birim (kg, g, L, ml — açık soru 1 cevaplanana kadar varsayılan) + isteğe bağlı marka. Kaydedilen plan **taslaktır**, çiftçi görmez; "Çiftçiye gönder" ile sürüm kilitlenir. Kilitli sürüm düzenlenince yeni sürüm (Sürüm 2…) açılır; taslak sürüm yerinde düzenlenir. Aynı anda iki cihaz düzenlerse sonradan kaydeden "plan değişti" uyarısı alır (sessizce üzerine yazılmaz). Planlar ekranında "Bugün" son sürümün yazıldığı güne göre; taslaklar listede "Taslak" etiketiyle görünür. İptal onaylıdır, geri alınmaz; iptal edilen plan yalnız "İptal Edilenler"de. Çiftçi yalnız gönderilmiş sürümleri görür. Web bayi Planlar görünümü şimdilik salt okunur (plan yazma mobilde).

## Teknik (önceki kapsamdan korunan)

- React Native + Expo + Supabase + RLS, tenant izolasyonu, service key mobilde yok.
- Plan sürümleme, iptal edilen planlar silinmez.
- Üye numarası `ST000001` (sequence).
- Abonelik: aylık/yıllık taslak 2.000 TL / 21.000 TL; pilotta kapalı tutulabilir; abonelik bitince veri korunur, çiftçi geçmişi görmeye devam eder.

## Varsayılanlar (Ramazan aksini söylemezse böyle yapılır)

- **Repo yapısı:** `apps/mobile` (Expo; bayi ve çiftçi ekranları rol klasörlerinde), `apps/web` (site + yönetici paneli), `packages/` (ortak tipler, Supabase istemcisi, i18n metinleri, tasarım bileşenleri, WhatsApp metni üretici), `supabase/` (migration, politika, Edge Function, testler).
- **WhatsApp teknik yöntem:** `whatsapp://send?text=...` (telefon numarası verilmez → WhatsApp kişi seçme ekranını açar). WhatsApp yoksa veya açılamazsa sistem paylaşım menüsü (`Share`). WhatsApp Business yüklü telefonlarda da test edilir. iOS için `LSApplicationQueriesSchemes` içine `whatsapp` eklenir.
- **Paylaşım kaydı:** Paylaş butonuna basılınca plan sürümüne "WhatsApp'ta paylaşıldı" + tarih + kullanıcı kaydedilir (mesajın gerçekten gönderildiği doğrulanamaz).
- **Güncellenen plan:** Yeni sürüm paylaşılırken metnin başında `GÜNCELLENDİ – Sürüm 2` yazar.
- **Web (arazi.aisaasavran.com):** Tanıtım sayfası + yönetici paneli + bayi görünümü (madde 19). **Vite + React** ile ayrı uygulama (`apps/web`; tanıtım sayfası arama motorlarında iyi görünsün diye Expo web yerine). Renkler, metinler, Supabase istemcisi ve biçimlendirme `packages/` içinden mobil ile ortak (Ramazan onayı, 2026-12-07).
- **Supabase projesi:** `savran-arazi-takip` (ref `votuyrcowabiflosbqxn`, Frankfurt `eu-central-1`, ücretsiz plan, SaaSavran organizasyonu). AI SaaSavran veritabanından tamamen ayrı.

## Açık sorular (bu kısımlara gelmeden Ramazan'a sor)

1. **Ölçü birimleri:** Önerilen set kg, g, L, ml (dekar başına). Ramazan onaylasın. (Veritabanında şimdilik bu 4 birim izinli; değişirse tek satırlık migration.)
2. **Sitokinin:** Bitki büyüme düzenleyicisi; şimdilik listede kalır, kullanıcı testinde/pilot öncesi mevzuat açısından tekrar sorulur.
