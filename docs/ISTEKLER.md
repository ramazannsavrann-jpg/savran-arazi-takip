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

## Not (yapılmayacak, Ramazan "başla" deyince)
- **Sponsorlu firma kataloğu:** gübreleme planı kataloğunun en üstünde bir kez "Ekin Tarım ürünleri · Sponsorlu" gibi satır (en fazla 2–3 sponsor, ilaç tarafında reklam yok, genel katalog markasız kalır). Firma uygulama içinden aylık abonelikle öder (Google Play / App Store); Ramazan yalnız firmayı sponsor işaretler, tarih seçmez. Mağaza ek süreleri kapalı, 1 gün ek süreyi sunucu uygular (ör. 5'inde ödeme alınamazsa 6'sında kalır, 7'sinde kalkar); ödeme gelince kendiliğinden döner; sponsor işaretli kaldıkça "Sponsor ödemesi" ekranı firmada görünür. Abonelik firmanın uygulama hesabına bağlanır; önce Android (Apple hesabı yok); fiyat başına ayrı abonelik ürünü; sponsor ürünleri tescilli gübre olmalı.

## Bekleyen istek
Şu an yok.
