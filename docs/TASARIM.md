# Görsel tasarım

Durum: **Seçildi (2026-12-07).** Ramazan'ın seçimi: **B'nin lacivert üst bandı + C'nin mavi sulama şeritleri, kalın çerçeveli kartları ve kalın büyük yazıları.**

- Referans görsel: [`tasarim/secilen-tasarim.png`](tasarim/secilen-tasarim.png) (gübreleme planı ekranı)
- Karşılaştırma: [`tasarim/oneriler-A-B-C.png`](tasarim/oneriler-A-B-C.png)
- Kaynak HTML: [`tasarim/secilen-tasarim.dc.html`](tasarim/secilen-tasarim.dc.html)

Bütün ekranlar bu dille yapılır. Liste, ziyaret ve plan ekranlarının güncel hâli: KARARLAR 113.

## Renkler

| Rol | Renk |
|---|---|
| Üst bant, alt menü, kart çerçevesi, ikincil buton çerçevesi | Lacivert `#102A43` |
| Sulama başlık şeridi, ana buton (WhatsApp ile Paylaş), vurgu | Mavi `#1769D2` |
| Bant içi ayraç çizgileri, aktif menü alt çizgisi | Açık mavi `#45B6E8` |
| Sayfa zemini | Açık mavi-gri `#EAF2F8` |
| Kart zemini | Beyaz `#FFFFFF` |
| Ana yazı | `#0B1B2B` |
| İkincil yazı (kg/dekar vb.) | `#334E68` |
| Bant içi soluk yazı | `#9FB3C8` |

Koyu tema: zemin antrasit `#12161B`, kartlar `#1C232B`, yazı beyaz; mavi şeritler ve lacivert bant korunur.

## Yazı

- Yazı tipi: **Inter** (Türkçe karakter desteği tam).
- Sayfa başlığı 30 / 800; sulama başlığı 20 / 800; ürün adı 19 / 700; ikincil 16 / 400.
- **Dekara verilecek miktar 30 / 800** (ör. "2 kg/dekar") — ekranın en büyük rakamları. Toplam miktar gösterilmez.
- Bant üst etiketi: 14 / 700, büyük harf, harf aralığı 1.2.
- En küçük gövde yazısı 16; alt menü 13 / 700.

## Bileşenler

- **Üst bant (B):** lacivert; geri oku, büyük harfli ekran adı, büyük başlık, alt satır; altında 3 sütun bilgi (ör. Alan / Sürüm / Durum), her biri solda 3 px açık mavi çizgi.
- **Sulama kartı (C):** beyaz, 2 px lacivert çerçeve, 14 px köşe; üstte mavi şerit "1. Sulama"; satırlarda solda ürün adı (ve varsa marka), sağda büyük harflerle dekara miktar ("2 kg" büyük, altında "/dekar").
- **Butonlar:** yükseklik 62, köşe 14. Ana: mavi dolgu, beyaz kalın yazı. İkincil: beyaz, 2 px lacivert çerçeve.
- **Alt menü:** lacivert; Çiftçiler · Ziyaret · Planlar · Harita · Diğer; aktif öğe beyaz + açık mavi alt çizgi.
- Dokunma alanı en az 48×48 dp. Simgeler çizgi (stroke) stilinde; emoji yok.

## Sabit kurallar

- AI SaaSavran sitesiyle aynı ton kullanılmaz.
- "Reçete" kelimesi yok; "Gübreleme Planlaması".

## Logo (taslak — Ramazan, 2026-12-08)

- Dosya: [`tasarim/logo-taslak.png`](tasarim/logo-taslak.png) — mavi yapraklı fide, toprak altında devre kökleri. Renkleri uygulama renkleriyle uyumlu.
- Tasarım aşamasında (YOL_HARITASI "Son"): vektöre (SVG) çevrilecek, renkler tam uygulama renklerine eşitlenecek, simetri düzeltilecek.
- İki sürüm: **tam logo** (web, tanıtım sayfası, açılış ekranı) ve **sade simge** (telefon simgesi, sekme simgesi: yapraklar + gövde + 3–5 kalın kök, lacivert zemin). 48 px denemede devre kökleri okunmuyor.
- Android simgesinde güvenli alan (kenarlar kırpılır) gözetilir. Önce-sonra görüntüleriyle Ramazan'a sunulur, onayla uygulanır.
