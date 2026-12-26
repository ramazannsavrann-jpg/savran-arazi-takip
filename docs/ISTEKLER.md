# İstek listesi (Ramazan "yap" deyince yapılır)

**Durum 2026-12-13:** aşağıdaki 1–8 maddelerin hepsi yapıldı ve yayında (APK android-v28). Kesin hâlleri `KARARLAR.md` 57–63'te. 2–4. maddeler 7. maddeyle değişti; 8. madde "Kayıtsız çiftçi" olarak, **sonradan çiftçiye bağlama olmadan** yapıldı (KARARLAR 61). Yeni istekler en alta, tarihli eklenir.

Aklına geldikçe buraya eklenir. Kod değişikliği onaysız yapılmaz.

## 2026-12-12
1. **İlaç Bilgisi kartı – etiket:** "Hasat arası süre" yazısı değişecek. Anlamı: ilaçlamadan sonra hasat için beklenecek gün.
   Ramazan: "Hasada kadar bekle" iyi değil. Anlamı: ilaçlama yapıldıktan sonra (hasat için) beklenecek gün sayısı. Kısa ve uygun ifade seçilecek.
   Bakanlık BKÜ'deki resmi terim: **"Son İlaçlama ile Hasat Arası Süre"** → bu kullanılacak.
   Kartta: "Son ilaçlama ile hasat arası: 7 gün". Web tablosu sütun başlığı (dar): "Son ilaçlama–hasat (gün)".
   Ekran alt başlığı "Hasat arası süre ve bombus" → "Son ilaçlama–hasat süresi ve bombus". Kaynak satırı "Hasat arası: Bakanlık BKÜ" → "Son ilaçlama–hasat süresi: Bakanlık BKÜ".
2. **Ziyaret eşikleri:** Gidildi/gidilmedi gün eşiklerini bayi kendisi ayarlayabilsin; haritadaki renkler bu ayara göre olsun.
3. **Harita rengi:** 7 günü geçen araziler için turuncu ve kırmızı haritada karışıyor → bu seviyeye ayırt edilir başka bir renk (ör. mor) verilecek.
4. **Ayarlar > Harita renkleri:** Harita renklendirmesini bayi Ayarlar bölümünden kendi istediği gibi ayarlasın:
   gün eşikleri (ör. 7 / 10 / 15 / 40 gün) ve her eşiğin rengi (hazır, birbirine karışmayan renk listesinden seçim). "Varsayılana dön" düğmesi olsun.
   (2. ve 3. maddeler bu ayar ekranıyla birlikte yapılır.)
5. **Yararlı böcek bilgisi sadece Biber'de:** İlaç Bilgisi ekranında yararlı böcek bölümü/filtreleri yalnız "Biber" seçiliyken görünür (Kumluca'da yararlı sadece bibere salınıyor). Veri: `tools/bku/yararli/biber_sezon.csv`. Diğer sebzelerin araştırma verisi `sebze_yararli.csv`'de duruyor, şimdilik gösterilmez.
6. **Bitki adı:** İlaç Bilgisi bitki seçiminde "Salatalık" yerine **"Hıyar"** yazsın (Bakanlık verisinde de HIYAR). Arama/filtre ve diğer ekranlarda da aynı ad.
7. **Harita renkleri sade hali (2026-12-13, 2–4. maddelerin yerine geçer):** 4 durum, 4 renk:
   - 🔵 Yakın zamanda ziyaret edildi: 0 – A gün (A bayi girer, varsayılan 15)
   - 🟡 Ziyaret sınırını aştı: A+1 – B gün (başlangıç otomatik; B bayi girer, varsayılan 30)
   - 🔴 Uzun süredir gidilmedi: B+1 gün ve üstü (otomatik)
   - ⚫ Hiç gidilmedi (ziyaret kaydı yok; gün kutusu yok)
   Renk her gün kendiliğinden değişir. Sarının başlangıcı her zaman A+1 (A=15 → 16. gün, A=12 → 13. gün); kırmızının başlangıcı B+1. A değişince ekrandaki aralık yazıları anında güncellenir. Ayarlar ekranında 2 gün kutusu (B > A kontrolü); renk değişimi renkli noktaya dokununca açılır. Yeşil, turuncu, mor kullanılmaz.
8. **Kayıtsız (hızlı) plan – ÖNERİ, Ramazan'ın kararı bekleniyor (kapsam değişikliği):**
   Şu an plan için çiftçi + arazi kaydı gerekiyor; WhatsApp paylaşımı zaten var (çiftçinin uygulaması gerekmez).
   Öneri: "Hızlı plan" düğmesi → çiftçi/arazi kaydı yok; sadece ekili ürün (+ isteğe bağlı isim, dekar) ve gübreler → "WhatsApp ile Paylaş".
   Planlar ayrı "Hızlı planlar" listesinde durur; istenirse sonra "Çiftçiye bağla" ile bir çiftçi/araziye taşınır. Haritada ve ziyaret takibinde görünmez.

## 2026-12-13 (yapıldı)
9. Yararlı böcek bölümüne "kesin değildir, firmanızla iletişime geçin" yazısı (KARARLAR 58).
10. Web sitesinden plan gönderme: "WhatsApp ile Paylaş" + "Çiftçiye gönder" (KARARLAR 60).
11. Kayıtsız çiftçi planı (KARARLAR 61).
12. Bayi / Danışman girişi (KARARLAR 62).
13. Hareketli açılış ekranı (KARARLAR 63).

## 2026-12-14 (yapıldı)
14. Katalog kategorileri, kapanır kategoriler + arama, plan yazarken "Kendim yazayım" (KARARLAR 66).
15. Vazgeç / iptal düğmeleri koyu kırmızı ve kalın (KARARLAR 67).

## 2026-12-14 (yapıldı, toplu paket)
16. Geri düğmesi açık mavi (KARARLAR 69).
17. Diğer → Ayarlar + kişiye özel sık kullanılanlar (KARARLAR 70).
18. Sponsorlu firma kataloğu, aşama 1 (KARARLAR 71, `SPONSORLU_KATALOG.md`). Aşama 2 (uygulama içi abonelik) mağaza yayınından sonra.

## 2026-12-15 (yapıldı, toplu paket — android-v34)
19. Çalışan daveti: Onayla / Reddet, Daveti geri al, 7 gün, iki sınır, Bayiden ayrıl, "yöneticinize iletin" yazısı (KARARLAR 73).
20. Müşteri gözüyle inceleme raporundaki 15 madde (KARARLAR 74).

## Çalışma düzeni (Ramazan, 2026-12-14)
Her küçük fikir için APK basılmaz: fikirler bu dosyada toplanır, Ramazan "yap" deyince hepsi birlikte yapılır, tek APK.

## 2026-12-15 (yapıldı, Google Play paketiyle birlikte)
21. **Tek ürünlü kategoriler başlıksız, en altta (Ramazan, 2026-12-15 — "Öneri A" seçildi):**
    Kategoride tek ürün varsa (bugün: Durdurucu, pH düzenleyici, Tuzluluk giderici, Mikrobiyal gübre, Sıvı potasyum)
    kategori başlığı gösterilmez; ürün açılır kategorilerin **altında**, doğrudan kutucukla seçilen düz satır olarak durur (1 dokunuş).
    - Tekliler kendi aralarında **alfabetik** sıralanır.
    - Kural sayıya göre çalışır: kategoride 2+ ürün olunca (bayi ürünü, sponsor ürünü dahil) o kategori kendiliğinden açılır kategori olur.
    - **"Kendim yazayım" yeri değişmez** (en son konduğu yer: arama kutusunun altı — KARARLAR 68).
    - Arama aynı kalır ("durdurucu" yazan yine bulur).
    - Her yerde birlikte: gübre seçimi, Gübre kataloğu, Gübre Karışımı, web sitesi, iPhone bağlantısı (KARARLAR 72).
22. **Raporlar ekranı (Ramazan, 2026-12-15; taslak resmi sohbette çizildi):**
    Diğer menüsünde tek "Raporlar" ekranı. **Mobil öncelikli** (web sitesini az kişi kullanır; web'e aynısı sonra/sade).
    **Grafik yok**, sade sayı + liste.
    - **Tarih:** Bugün / Bu hafta / Bu ay / **Tarih aralığı** (başlangıç–bitiş seçilir).
    - **Kim:** Hepsi / kişi kişi (bayi sahibi, danışman ve çalışanlar). **Çalışan da bütün raporları görür ve oluşturur**
      (küçük işletmede patron uygulamayı kullanmayabilir). Başka bayinin verisi asla görünmez (RLS).
    - **Ziyaretler:** gidilen çiftçi sayısı, gidilen arazi sayısı, **seçilen tarihler arasında gidilmeyen** arazi sayısı.
    - **Gübreleme planları:** yazılan / çiftçiye gönderilen / iptal edilen; kişi kişi dağılım (ör. "Ahmet 9 · Emre 5").
    - **En çok yazılan gübreler:** "20-20-20 · 11 planda" biçiminde, çoktan aza; "Tümünü gör". **Toplam miktar (kg/L) yazılmaz.**
    - **Ekili ürünler:** "Domates · 6 arazi · 31 dekar".
    - **Her satır dokunulabilir → ayrıntı listesi** (seçili tarih aralığı ve kişiye göre süzülü):
      gidilen → çiftçi · arazi · ziyaret tarihi · giden kişi (dokununca arazi); gidilmeyen → çiftçi · arazi · son ziyaret
      ("Hiç gidilmedi"); plan sayıları ve kişi satırı → planlar (dokununca plan); gübre → o gübrenin yazıldığı planlar
      (çiftçi · arazi · tarih · yazan; dokununca plan); ekili ürün → o ürünün arazileri.
    - **WhatsApp ile paylaş:** raporun metin özeti.
    - İptal edilen planlar "İptal edilen" sayısı dışında hiçbir sayıya ve listeye girmez.

23. Google Play hazırlığı, hesap silme, bilgi sayfaları, aylık fiyat 1.000 TL (KARARLAR 75, 78).

## Mart 2027 planı (Ramazan, 2026-12-16 — yalnız fikir, şimdi yapılmaz)

Ramazan bunları **Mart 2027'de** yapmayı planlıyor. O zamana kadar kod, mağaza ve APK'ya dokunulmaz. Zamanı gelince önce
Ramazan'la yeniden konuşulur, kısa plan yazılır, onay alınır. "Öneri" yazanlar Claude'un önerisidir, karar değildir.

24. **Yurt dışına açılma ve yabancı diller:**
    - **Dil sırası (Ramazan):** İngilizce → İspanyolca → Hollandaca → Fransızca (Fas için).
    - **Mağaza adı:** Türkiye'de "Savran Arazi Takip" kalır, yurt dışında farklı ad düşünülüyor. Öneri: "Savran Fields"
      (marka ve mağaza uygunluğu kontrol edilmedi). Öneri: ikinci uygulama açılmaz; tek uygulama, ad dile göre değişir.
    - **Ürün adları (Ramazan):** yabancı dillerde marka yerine etken madde / içerik yazılması düşünülüyor.
      Öneri: gübrede içerik (ör. potasyum nitrat 13-0-46), ilaçta etken madde + oran + IRAC/FRAC kodu.
    - **Hasat süresi ülkeye göre değişebilir:** ülke + ürün + bitki bazında tutulmalı, Türkiye verisi başka ülkede gösterilmemeli.
      Öneri: resmî veri eklenene kadar yabancı dillerde ilaç bölümü süre ve doz göstermesin ya da kapalı olsun.
    - **Birim (öneri):** yabancı dillerde dekar yerine hektar, kg/ha; çevirme otomatik ve testli.
    - **Ayrıca gerekecek:** Avrupa için GDPR metinleri, yurt dışı fiyatı, mağaza sayfası çevirileri.
    - **Çin:** araştırıldı, önerilmiyor (Google Play yok, yerel şirket/ortak ve resmî kayıt gerekiyor).
    - Bugünkü kurallarla çakışanlar o zaman netleşir: "alan birimi dekar" (CLAUDE.md 5) ve "gübrenin altında formül yazmaz"
      (2026-12-09). Türkçe sürümde ikisi de değişmez.
25. **Toprak analizi (sade):** büyük bir özellik olmayacak, **fotoğraf yükleme yok** (Ramazan).
    - Öneri: bayi birkaç değeri elle girer (pH, tuz/EC, azot, fosfor, potasyum); arazide kayıtlı durur, gübreleme planı
      yazarken görünür.
    - "Şu zamanda şu kadar gübre" diyen otomatik hesap mümkün ama ayrı ve zor iş: ürün bazında güvenilir kaynak tablosu ve
      gerçek raporlarla deneme ister; toplam miktar hesaplanmaz kuralıyla (CLAUDE.md 3) birlikte ayrıca karar gerekir.

## Kapalı testten gelenler (2026-12-16, bekliyor — test sonrası güncellemeyle)

26. **Bildirim kaydı sessizce başarısız olabiliyor:** Bir testçinin telefonunda (Xiaomi görünümlü) çiftçi girişi yapılmış ve bildirimler açıkken
    `register_push_token` hiç çağrılmadı (3 plan bildirimi `no_device`). Aynı Play sürümü (38) Ramazan'ın telefonunda kaydoldu, yani paket
    sağlam; sebep bilinmiyor, çünkü `registerForPush` hatayı yutuyor (`lib/push.ts`, `catch → 'failed'`). Öneri (Claude):
    - hata olursa birkaç kez aralıklı yeniden dene; uygulamaya her dönüşte (AppState) kaydı tekrarla,
    - başarısızlık sebebini sunucuya yaz (izin yok / jeton alınamadı / hata kodu), yönetici görebilsin,
    - izin kapalıysa Planlarım'da "Bildirimleri açın" düğmesi (telefon ayarına götürür).
    - Güncelleme (2026-12-16 gece): iki yeni çiftçi telefonu sürüm 38 ile sorunsuz kaydoldu; genel bozukluk yok, acil değil.
27. **Yanlış girişten dönüş:** Çiftçi yanlışlıkla "Bayi / Danışman girişi" seçince "Bayinizi kaydedin" formunda kalıyor; "Rol değiştir" en altta.
    Öneri (Claude): formun üstüne "Çiftçi misiniz? Çiftçi girişine geçin" düğmesi.
    **Yapıldı (2026-12-19, KARARLAR 86; iPhone build 8).**

## 2026-12-19 öğleden sonra — bekleyen (Ramazan: "sonra tüm işleri toplu yaparız")

28. **Arazide birden çok ürün:** Bir araziye 2–3 ürün seçilebilsin (ör. 4 dekar serada patlıcan ve hıyar).
    Ürün başına ayrı dekar/bölüm **olmayacak**; sadece birden çok ürün seçimi.
29. **Gram birimi:** Gübreleme planında miktar birimlerine kg ve litrenin yanına **gram** eklensin.
30. **Kayıtta "Bayide çalışanım" seçeneği:** Bayi açmaz; üye numarasını gösterip "Bu numarayı bayi sahibinize verin" der.
    Sebep: çalışanlar "Bayi" ya da "Danışman" seçip kendi bayilerini açıyor, sonra bir kişi tek bayide olabildiği için
    çalışan olarak eklenemiyor (`add_dealer_employee` → `member_of_other_dealer`). O zamana kadar çalışanlar **"Çiftçi"**
    olarak kaydolup üye numarasını bayi sahibine verir.
31. **Çiftçiyi pasife al / aktif yap:** Çiftçi detayında tek düğme "Pasife al" ↔ "Aktif yap" (şu an sadece Düzenle var:
    ad, telefon, köy, ilçe). Pasif çiftçi listeden ve haritadan kalkar, ona yeni plan yazılamaz; eski plan ve ziyaretler
    silinmez, bağlı çiftçi eski planlarını görür. Pasifler menüde ayrı "Pasif çiftçiler" bölümünde durur, oradan geri
    alınır.

## 2026-12-20 — toplu paket (Ramazan: "sırayla uygula, her madde için testleri çalıştır")

Sıra: 32 (Satışlarım), 28, 29, 30, 31, 33, 34, 35. Mağaza güncellemesi gerektiren (yeni native modül vb.) bir şey çıkarsa
önce Ramazan'a sorulur; diğerleri otomatik güncellemeyle (OTA) gider.

32. **Çiftçi satış takibi ("Satışlarım", yalnız çiftçi menüsünde):**
    - Yalnız çiftçinin kendi bilgisi: bayi ve sistem yöneticisi paneli **görmez** (RLS: yalnız sahibi okur/yazar).
    - Yalnız çevrimiçi kayıt; internet yokken "Satış ekle" kapalı, altında "İnternet bağlantısı gerekli".
    - "+ Ürün sezonu ekle": serbest isim (ör. "Biricik domatesim", "Bana Mercedes aldıran biber") + sezon bitiş tarihi;
      istediği kadar ekler.
    - Satış kaydı: ürün sezonu (son kullanılan hazır gelir), tarih, miktar, birim (kg / kasa / adet), birim fiyat,
      Komisyoncu / Direkt satış (son seçim hazır gelir), komisyon oranı % (son yazılan oran hazır gelir, değiştirilebilir).
    - Net = miktar × fiyat − komisyon. Komisyon dışında kesinti yok.
    - Ana ekran: en üstte devam eden sezonların toplam NET kazancı; altında her ürün sezonu kartı net rakamıyla.
      Biten sezonlar "Geçmiş sezonlar" bölümünde.
    - Kart içi: toplam miktar, ortalama fiyat, toplam komisyon, net; altında satış kayıtları (en yeni üstte); kayda
      dokununca düzenle / sil / başka karta taşı.
    - Sezon bitişi: satış **tarihi** bitiş tarihinden sonraysa "Eski sezona mı, yeni sezona mı?" sorulur. "Eski" →
      eklenir, sonraki satışta yine sorulur; soruda "Bitiş tarihini uzat" seçeneği de var. "Yeni" → yeni sezon adı
      (önceki addan otomatik öneri, değiştirilebilir) ve bitiş tarihi sorulur, bir daha sorulmaz. Bitişten önceki
      tarihli satış soru sormadan eski sezona girer.
    - Yurt dışına uygun: metinler çeviri dosyasında, "komisyon / aracı payı" genel ifade, para birimi telefonun ülkesinden.
    - Gizlilik politikasına bir cümle; App Store gizlilik etiketi ve Google Play Veri güvenliği formuna
      "Finansal bilgi → Diğer finansal bilgiler" eklenecek (Ramazan, mağaza panelinde).
33. **Bağlama QR'ı uygulamayı açsın:** QR doğrudan uygulamayı açar; uygulama yüklü değilse
    `arazi.aisaasavran.com/baglan` sayfasında App Store ve Google Play bağlantıları çıkar.
34. **Web sitesinde "Bayiden ayrıl":** Çalışan web sitesinden de bayiden ayrılabilsin (şu an yalnız mobilde).
35. **Bildirimler kapalı uyarısı:** Bildirim izni kapalıysa profilde ve plan ekranında "Bildirimler kapalı, plan gelince
    haber alamazsınız" uyarısı ve telefonun uygulama ayarlarını açan "Aç" düğmesi.

**Bu pakette YAPILMAZ:** ödeme modülü ve Yardım bölümü (build 10, ayrıca "başla" denecek), Android harita yenileme ve
Android bildirim sorunu (kapalı test sonrası, madde 26), yurt dışı dil fazı.

## 2026-12-21 — küçük düzeltmeler

36. **Web ve yazım düzeltmeleri:** Web'de "Araziyi düzenle" başlığı tam görünsün; planda birimler **KG, gr, L** yazsın;
    arazide ürün sayısı sınırı ve "En fazla 3 ürün" yazısı kalksın (madde 28'i değiştirir); Satışlarım → Yeni ürün
    sezonu örneği "Örn. Domates" olsun.

37. **Gübre Karışımı'nda "bidon" yerine "tank" (Ramazan, 2026-12-21 — build 10'da yapıldı, 2026-12-22):** Ekranda görünen
    bütün "bidon" yazıları "tank" olur: "Aynı tanka konur mu?", kural kutusu, "… ile aynı tanka", "İki tankınız varsa",
    "A tankı / B tankı", kavanoz denemesi notu. Yer: `packages/i18n/src/tr.ts` → `fertMix` (mobil ve web aynı metni kullanır).
    Birlikte güncellenir: `docs/magaza/google-play-girisi.md` (Gübre Karışımı satırı), `docs/GUBRE_KARISIMI.md` ve bu
    ekranı gösteren mağaza görselleri (ekran görüntüsü yeniden çekilir). Yalnız metin değişikliği; yeni native modül gerekmez.

38. **WhatsApp metninin altından uygulama adı kalktı (Ramazan, 2026-12-21 — yapıldı):** Paylaşılan planın en altında
    yalnız bayi adı yazar; "Savran Arazi Takip" satırı yok. Bağlantı kodu mesajı değişmedi.

39. **Her yerde "bayi/zirai danışman" (Ramazan, 2026-12-21 — yapıldı):** Uygulama, site, yönetici paneli, bağlantı kodu
    mesajı ve destek sayfasında yalnız "bayi" yazan yerler "bayi/zirai danışman" oldu. "Ziraat danışmanı" yazılmaz. Başvuru
    formunda kişi türünü seçtiği için "Bayi" ve "Zirai danışman" ayrı kalır. Videolar bu işe dahil değil. Mağaza tarafı:
    `docs/BUILD10.md` madde 8.

40. **"Bu plandan yeni plan", çift kayıt engeli, sitede App Store (Ramazan, 2026-12-21 — yapıldı):** Plan detayındaki
    düğme aynı arazi için gübreleri dolu yeni plan açar. Zayıf internette iki kez "Kaydet" tek plan oluşturur (KARARLAR 98).
    Sitedeki iPhone düğmesi App Store'a gider. İstenmedi: tek liste arazi geçmişi, yarım planın saklanması.

41. **Yardım bölümü (Ramazan, 2026-12-21 — yapıldı):** Bayide Diğer, çiftçide Profil; sorular ve cevaplar
    `packages/i18n/src/help.json`, sitedeki `/destek` ile ortak. Abonelik soruları ödeme gelince (build 10) eklenir.

42. **"Ortak" rolü (Ramazan, 2026-12-22 — listeye alındı, henüz yapılmadı):** Bayi sahibi, ortağını çalışan olarak değil
    "Ortak" olarak kaydedebilsin. Build 10 ile yapılır; ayrıntı `docs/BUILD10.md` madde 9.

43. **Çalışan düğmesi, üç renk, her yerde Geri, klavye (Ramazan, 2026-12-22):** İlk ekranda "Bayi/zirai danışman
    çalışanıyım" düğmesi; bayi mavi, çalışan mor, çiftçi yeşil. Her ekranda Geri gelinen ekrana döner; "Diğer"den açılan
    ekrandan dönünce panel yeniden açılır; iPhone'da kaydırarak geri ve "Klavyeyi kapat" (KARARLAR 100).

44. **Kullanıcı deneyimi denetimi düzeltmeleri (Ramazan, 2026-12-22):** internet yokken doğru uyarı, form uyarıları, Geri,
    küçük ekran. Yapıldı; ayrıntı `ILERLEME.md`.

45. **Yurt dışında farklı uygulama adı (Ramazan, 2026-12-22):** Türkiye'de "Savran Arazi Takip" kalır. Yurt dışında
    simge altı ve uygulama içi "Savran Field", mağazada "Savran Field Tracker". Build 10 ile (`BUILD10.md` madde 10).

46. **Tarih aralığı (Ramazan, 2026-12-22 — yapıldı):** Planlar'da (bayi ana ekranı), İptal Edilenler'de ve web sitesinde
    "Tarih seç" yerine "Tarih aralığı": İlk gün ve Son gün takvimden seçilir, liste hemen gelir. İkisi aynıysa tek gün.

## Bekleyen istek

Build 10 ile yapılacak: madde 42 ("Ortak" rolü) ve madde 37 (bidon → tank; uygulama ve mağaza görselleri aynı anda değişsin diye). Test sonrası güncellemede yapılacak: madde 26. Toplu yapılacak (2026-12-20 paketi): madde 28–35 — **yapıldı ve canlıda (PR #110, 2026-12-21; KARARLAR 91–97).** Kalan (Ramazan): App Store Connect
gizlilik etiketine "Financial Info → Other Financial Info", Play Veri güvenliğine "Finansal bilgiler → Diğer finansal
bilgiler". **Kodda hazır, APK bekliyor:** Harita sürekli yenileme düzeltmesi + daha hızlı açılış
(2026-12-16, `ILERLEME.md`). Mart 2027 fikirleri yukarıda (madde 24–25).

## Sonraki güncelleme listesi (Ramazan "yap" deyince; her hesap/sohbet buradan alır)

47. **Arazide "+ Diğer" ürün düğmesi (Ramazan, 2026-12-26 — henüz yapılmadı):** Arazi formunda ekili ürün düğmelerinin
    (Domates … Fasulye) yanına "+ Diğer" düğmesi. Dokununca "Diğer ürün" kutusu açılır, dokunulmazsa gizli kalır. Kutu
    bugün de var (`apps/mobile/src/components/FieldForm.tsx`); iş, onu daha görünür bir düğmeye bağlamak.
    Not (Claude): düzenlenen arazide listede olmayan ürün varsa kutu açık gelmeli. Yerel değişiklik yok; main'e birleşince
    otomatik güncellemeyle telefonlara gider.

48. **Uygulamada yeni açılış ekranı (Ramazan, 2026-12-26 — kod hazır, yayınlanmadı):** Giriş düğmelerinin üstünde Plan ·
    Çiftçi · Ziyaret tanıtımı, 7 dilde. `acilis-ekrani` dalında (`apps/mobile/src/components/OpeningIntro.tsx`,
    `app/index.tsx`, i18n `roleSelect.intro`). O daldan yalnız `apps/mobile` ve `packages/i18n/src/{tr,en,es,de,fr,pt,it}.ts`
    alınır. Aynı sırada artık kullanılmayan `web.intro` metinleri (`lead` dışında) silinebilir.

49. **"Lansman fiyatı" yazısı ve haziran zammı (Ramazan, 2026-12-26 — yalnız not, henüz yapılmadı):**
    - Abonelik ekranında paketlerin üstünde lacivert kutu: "Lansman fiyatı" / "31 Mayıs 2027'ye kadar geçerlidir."
      Seçilen örnek 1 numara (sade): haziran fiyatı paketlerde yazmaz. "%50 indirim" gibi bir ifade kullanılmaz.
    - Haziran 2027'de Türkiye aylık fiyatı 1.000 TL olur. **Eski üyeler de yeni fiyata geçer**; fiyat sabitleme sözü
      verilmez. 6 aylık ya da yıllık alan, ödediği süre bitene kadar etkilenmez.
    - Not (Claude, onaylanmadı): aynı oranla 6 aylık 5.500 TL, yıllık 10.000 TL olur; "%8 indirimli" ve "2 ay bedava"
      etiketleri değişmez. Yazı yalnız Türkiye'de ve yalnız 31 Mayıs 2027'ye kadar görünmeli (yurt dışı fiyatları aynı).
      Zamdan önce Apple ve Google'ın mevcut abonede üye onayı isteyip istemediği kontrol edilecek (henüz bakılmadı).

Aynı sürüm için daha önce not edilen: `MONTHLY_PRICE_TRY` 1200 → 800 (`ILERLEME.md` 2026-12-26, KARARLAR 118).
