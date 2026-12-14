# Kova/bidon gübreler (güncel: 2026-12-14 14:1x)

Ramazan'ın istediği biçim: ürün adı (firma adı başına eklenmeden), firma ayrı sütunda, ambalaj (kg/L). Doz yok; dozu bayi yazıyor, amaç ürünlerin genel katalogda çıkması.
- kova_gubreler.csv: 34 ürün, 20'sinin ambalajı belli. Genta (10) ve Ekin Tarım (5) eklendi.
- Ekin Tarım sitesi kova ürünlerinin kg'ını yazmıyor (Eko-Jel 18 kg satıcıdan). Genta için 20 L / 20 kg satıcı sitelerinden.
- Genta ve satıcılar kova ile bidonu ayırmıyor; ambalaj sütununda yazan miktar var.

---
Eski notlar (doz araştırması artık gerekmiyor):

# Kova/bidon gübreler ve GTS araştırması (2026-12-14)

Sadece araştırma; uygulamaya, repoya ya da Supabase'e dokunulmadı.

## Ürünler (kova_gubreler.csv)
- 22 ürün, hepsi Türkiye'de satışta (Türk firma ya da satıcı sitelerinden): 20'si sıvı, jel ya da süspansiyon; 1'i kovada satılan KATI ürün (örnek); 1'inin formu doğrulanmadı.
- Dozu üreticinin kendi sayfasından okunan: 7 ürün. Ambalaj büyüklüğü belli olan: 12 ürün. Tescil no'su bulunan: 2 ürün.
- Resmi tescil no'su doğrulanan: yalnızca Lider Potasol (13670) ve Potasol Plus (13681). Kaynak, firmanın sitesindeki Bakanlık tescil belgeleri. 2020'de 5 yıllığına verilmişler; yenileme doğrulanmadı.
- Potasol dozları kaynağa göre çok farklı: firma damladan 2 L/da diyor, bir satıcının etiket metni 200-500 g/da, bayi 2,5 kg/da.
- Firmalar aynı ürün için hem kg hem L kullanıyor. Tescil belgesinde ambalaj "kg veya L" diye yazıyor.

## Resmi kayıt kaynağı (Ramazan'ın isteğiyle beklemede)
- GTS Online / OLT (Online Lisans Tescil İşlemleri Platformu), adresi gtsonline.tarimorman.gov.tr. Lisans ve tescil başvuruları burada yapılıyor. Sadece TCKN ve şifreyle giriliyor; firma yetkisi Bakanlıkça onaylanıyor.
- Kullanıcı rehberine göre bir tescilde şu alanlar var: tescil no, tescil adı, tür, cins, menşei, durum, firma, lisans no, gübre tür/tip, etiket alanları, ölçü birimi ve ambalaj ağırlıkları.
- Girişsiz sorgu sayfası ya da indirilebilir tescil listesi bulunamadı. Tescillerim listesi için rehberde Excel'e aktarma da anlatılmıyor.
- Gübre Takip Sistemi (gts.tarimorman.gov.tr): üretici, ithalatçı ve bayilerin karekodlu ürün giriş-çıkış ve satış kaydı. 2020 haberine göre bayilerden bütün bitki besleme ürünlerini GTS'ye girmeleri istendi. Giriş gerekiyor.
- Bakanlık siteleri bu bulut ortamından zaman aşımına düşüyor, o yüzden Bakanlığın açık bir liste yayınlayıp yayınlamadığı kontrol edilemedi. Gübrelerin Piyasa Gözetimi ve Denetimi Yönetmeliği'nde tescilli liste yayınlama zorunluluğu yok.

## Tam listeye ulaşma yolları (yapılabilirlik)
1. Bir bayinin kendi GTS hesabında ürün seçme listesi (giriş bayinin kendisinde).
2. CİMER / bilgi edinme başvurusuyla tescilli gübre listesini istemek.
3. Türkiye'den açılan Chrome'da Bakanlık BÜGEM sayfalarını kontrol etmek.
4. Firma sitelerindeki tescil belgelerini tek tek toplamak (yavaş ama açık).

## Uygulama için öneri
- Form (katı/sıvı/süspansiyon-jel) ile ambalaj tipi (kova/bidon/çuval/şişe) ayrı alanlar olsun. Kova her zaman sıvı demek değil.
- Doz birimi seçilebilir olsun (kg/da, L/da, g/da, cc/da). Aynı ürüne kg ve L ikisi de yazılıyor.
- Tescil no alanı boş bırakılabilir olsun; doldurulduğunda bayi kendi belgesinden ya da GTS'den yazsın.

## GTS'li ürünleri benim bulabileceğim yol (14 Aralık, 14:0x)
- Bakanlık listesi ve OLT/GTS girişli; tarimorman.gov.tr bu ortamdan açılmıyor. Bunları atlatmaya çalışmadım (ayna/arşiv yok).
- Açık ve bana yapılabilir yol: firmaların kendi sitelerinde yayınladığı Bakanlık tescil belgelerini toplamak. Belge GTS/OLT'deki kaydın resmi çıktısı; içinde şunlar var:
  tescil no (ör. 2024TO5284 = 2024, organik/organomineral; 2025TK12506 = kimyevi), ticari ad, firma ve lisans no, ürün türü, cinsi (Sıvı/Katı), garanti edilen içerik, ambalaj ağırlıkları/hacimleri, tarih ve 5 yıllık geçerlilik, e-Devlet doğrulama kodu.
- Örnek kapsam: Doktor Tarsa'nın tescil sayfasında 229 belge var; Toros 6 kategoride, Hektaş, İgsaş, Lider, Agrotar ve onlarca küçük firma da belge yayınlıyor. Gerçekçi tahmin: büyük ve orta firmalardan 1.000–3.000 belge. Bakanlıktaki toplam kayıt bundan çok daha fazla (on binler mertebesinde olabilir; doğrulanmadı). Belge yayınlamayan küçük firmalar eksik kalır.
- Hız: bu ortamda firma sitelerinden doğrudan indirme engelli, her belge tek tek okuma aracıyla açılıyor. 229 belge yaklaşık 1–2 saat sürer. Eski belgelerin bazıları taranmış görüntü (Potasol gibi), okuma hatası olabilir.
- Belge tek tek e-Devlet'te doğrulama koduyla doğrulanabilir (turkiye.gov.tr/tarim-ebys) ama bu liste vermez.
