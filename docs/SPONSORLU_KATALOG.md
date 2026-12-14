# Sponsorlu firma kataloğu (KARARLAR 71)

Ramazan'ın kararları, 2026-12-14 (Duet sohbeti + bu sohbet). Başka hesaptan gelen oturum buradan devam eder.

## Ne yapıldı (aşama 1, android-v33 ile)

- Gübre seçiminde (ve Diğer → Gübre kataloğu'nda) katalogun **en üstünde, "Sık kullanılanlar"ın üstünde**, her açık sponsor için bir satır: **"<Firma> ürünleri"** + sarı **"Sponsorlu"** etiketi + ürün sayısı. Dokununca açılır, firmanın ürünleri listelenir; bayi isterse seçer, plana diğer gübreler gibi yazılır (ürün kopyası).
- Sponsor **kapalıysa ya da hiç yoksa satır hiç görünmez**, boşluk kalmaz.
- Genel katalog **markasız** kalır; firma adı yalnız sponsor satırında.
- **İlaç tarafında reklam yok.** Satış uygulamada yok; firma bayiye kendisi satar.
- En fazla 2–3 sponsor düşünülüyor.
- **Yönetim:** web → Yönetim → **Sponsorlar**: firma ekle, ürün ekle/kaldır, **"Sponsoru aç / kapat"**. Yalnız yönetici (RLS). Kapalı sponsorun ürünleri bayilere görünmez (sunucu).
- Veritabanı: `sponsors` tablosu, `products.sponsor_id` + kategori `sponsor` (migration `sponsorlu_katalog`); testler `25_sponsorlu_katalog`.

## Ödeme (aşama 2 — mağaza yayınından sonra)

Şu an ödeme uygulamada alınmaz: **Ramazan ödemeyi alınca sponsoru açar, ödeme durunca kapatır.**

Neden: Google Play Faturalandırma yalnız **Play Store'dan indirilen** uygulamada çalışır; uygulama şimdilik APK ile dağıtılıyor (KARARLAR 50). Apple hesabı da henüz yok.

Mağazaya çıkınca yapılacak (Ramazan'ın istediği düzen):

1. Ramazan web panelde firmayı yalnız **sponsor olarak işaretler**, tarih seçmez.
2. Yalnız işaretli firmanın hesabında **"Sponsor ödemesi"** ekranı çıkar (firma için ayrı hesap türü gerekecek; şu an yalnız bayi ve çiftçi var).
3. Firma uygulama içinden **aylık abonelik** başlatır (Google Play / App Store); para her ay kendiliğinden çekilir. Mağaza kesintisi (küçük geliştiricide yaklaşık %15) Ramazan için sorun değil. **Web sitesine ödeme sistemi konmayacak.**
4. Ödeme alınınca sponsor satırı kendiliğinden görünür.
5. Ödeme çekilemezse: **1 gün ek süre**, sonra satır kalkar. Örnek: ödeme günü ayın 5'i, ödeme alınamadı → 6'sında hâlâ görünür, 7'sinde kalkar. Firma sonra öderse kendiliğinden geri gelir. Sponsor işaretli kaldıkça "Sponsor ödemesi" ekranı firmada görünmeye devam eder.

Teknik notlar (araştırıldı, 2026-12-14):

- **Apple kuralı 3.1.3(g):** uygulamada gösterilen reklam aynı uygulamadan satılıyorsa ödeme **uygulama içi satın alma** ile alınmak zorunda.
- **1 günlük ek süre mağaza ayarı değil:** Apple ek süre seçenekleri 3 / 16 / 28 gün; Google'da 0 seçilebilir ama yine de yaklaşık 1 günlük "sessiz" süre uygular. Bu yüzden iki mağazada ek süre **kapalı**, 1 gün **sunucuda** uygulanır (abonelik bitiş zamanı + 1 gün).
- Mağazalar ödeme alınamayınca denemeyi sürdürür (Apple ve Google'da toplam 60 güne kadar); bu sürede ödeme gelirse sunucuya bildirim gelir, satır geri açılır.
- Abonelik **firmanın uygulama hesabına** bağlanır (sunucuda doğrulanır), telefona değil.
- Her farklı fiyat için mağazada **ayrı abonelik ürünü** gerekir.
- Ödemeyi firmadaki kişi kendi Apple/Google hesabıyla yapar; şirket kartı o hesaba eklenmeli.
- **Fatura:** firmalar gider yazmak için genelde Türk faturası ister; mağazanın makbuzu yerine geçmeyebilir → **muhasebeciye sorulacak.**
- Sponsorun gönderdiği ürünlerin **Türkiye'de tescilli gübre** olması şartı firmaya baştan konmalı (bayi plana yazacak).
- iPhone tarafı için önce Apple Developer hesabı gerekir; ilk sponsor Android'den ödeyebilir.
