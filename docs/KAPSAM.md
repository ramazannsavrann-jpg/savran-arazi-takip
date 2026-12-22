# Savran Arazi Takip — Ürün Kapsamı (güncel)

Çelişkide `KARARLAR.md` geçerlidir.

## 1. Ürün

Küçük ve yerel zirai gübre bayilerinin çiftçilerini, arazilerini/seralarını, gübreleme planlamalarını ve arazi ziyaretlerini takip ettiği mobil öncelikli uygulama. Kurumsal ERP değildir. Kullanıcıların bir kısmı teknolojiye uzak ve ileri yaşta; uygulama sade olmalı. İlk pazar Türkiye, ilk segment sebze seracılığı.

## 2. Roller

**Bayi sahibi:** bayi hesabı, çalışan ekleme/çıkarma, çiftçi/arazi yönetimi, gübreleme planı, ziyaret, bayiye özel ürünler, abonelik.

**Bayi çalışanı:** çiftçi kaydı, çiftçi/arazi yönetimi, çiftçiyi uygulamaya bağlama, gübreleme planı oluşturma/düzenleme (yeni sürüm)/iptal, ziyaret kaydı, bayiye özel ürünler. Personel, sahiplik ve abonelik yönetemez. Bayiden çıkarılınca erişimi hemen kesilir.

**Çiftçi (ücretsiz):** kayıt olur, birden fazla bayiye bağlanabilir, kendi arazilerini ve planlarını **sadece görüntüler**, plan geçmişini ve iptal edilenleri ayrı bölümde görür.

**Sistem yöneticisi:** bayi başvurusu onayı, merkezi katalog, abonelikler, ücretsiz abonelik tanımlama, üye numarasıyla arama, erişim kayıtları. Yönetici yetkisi normal rollerden ayrıdır, erişimleri kayıt altına alınır.

## 3. Bayi–çiftçi bağlantısı

- Bayi çiftçiyi kaydeder: ad soyad (zorunlu), telefon (zorunlu), köy/ilçe (isteğe bağlı).
- Bayi kod / QR / bağlantı üretir; çiftçi bununla hesabını bayiye bağlar. Kodlar **4 rakam, 30 dakika geçerli ve tek kullanımlık** (KARARLAR 38).
- Bayiler birbirinin kayıtlarını ve çiftçinin başka hangi bayiyle çalıştığını göremez. Aynı telefon farklı bayi kayıtlarında olabilir; telefon eşleştirme yöntemi değildir.

## 4. Arazi / sera

Alanlar: arazi adı, büyüklük (**dekar**), ekili ürün (sebze önerileri: domates, biber, hıyar, patlıcan, kabak, fasulye… + serbest giriş), tohum/çeşit (isteğe bağlı), ekim tarihi (isteğe bağlı), **konum (isteğe bağlı, tek nokta)**, notlar, ziyaret geçmişi, gübreleme planı geçmişi. Sezonlar saklanır, eski sezonlar kaybolmaz.

**Konum:** Bayi araziye gidince "Konumu işaretle" butonu → ön planda tek seferlik GPS okuması, doğruluk (± m) gösterilir, kaydedilir. Harita üzerinde iğne sürüklenerek düzeltilebilir. Sürekli takip yok.

**Yol tarifi:** Konumu olan her arazide "Yol tarifi" butonu → telefonun harita uygulaması açılır (Android: Google Haritalar; iOS: Apple Haritalar, Google Haritalar yüklüyse seçenek).

## 5. Gübre kataloğu

Merkezi katalog yönetici tarafından yönetilir (ilk liste: `GUBRE_KATALOGU.md`). Bayi kendi ürünlerini ekler; bunları sadece o bayi görür. Plan kalemleri ürünün o anki bilgisini kopyalar.

Seçim ekranı: önce **kategori**, sonra ürün; birim ürünle birlikte gelir (katı → kg, sıvı → L), gerekirse değiştirilebilir.

## 6. Gübreleme planlaması

Bayi, seçilen arazi için plan oluşturur:

- Arazi, ekili ürün
- Aşamalar: **1. Sulama, 2. Sulama, 3. Sulama…**
- Her aşamada bir veya daha fazla gübre: ürün adı, isteğe bağlı marka, **dekara verilecek miktar** ve birim (ör. 2 kg/dekar). Toplam miktar hesaplanmaz, gösterilmez.
- İsteğe bağlı not (çiftçi uygulamasında ve WhatsApp metninde görünür)

**Durumlar:** Taslak → Gönderildi (uygulamaya) ve/veya WhatsApp'ta paylaşıldı → İptal edildi.

**Sürümleme:** Gönderilmiş/paylaşılmış sürüm değişmez; düzenleme yeni sürüm açar, eskisi saklanır. İptal edilen planlar silinmez. Takip: oluşturan, gönderen, tarih, geçerli sürüm. (Çiftçinin planı "görüldü" kaydı tutulmaz — KARARLAR madde 20.)

## 7. WhatsApp ile paylaşım

Plan oluşturulduktan sonra **"WhatsApp ile Paylaş"** butonu. WhatsApp açılır, bayi çalışanı **kendi rehberinden** kişiyi seçer, hazır metin gönderilir. Çiftçinin uygulaması olması gerekmez. Dosya/PDF yok.

Örnek metin:

```
Merhaba Ahmet Bey,

5 dekarlık domates seranız için gübreleme planlamanız hazırlanmıştır.

1. Sulama
- 20-20-20: 2 kg/dekar
- Kalsiyum nitrat: 3 kg/dekar

2. Sulama
- 16-8-24: 2,5 kg/dekar

Not: Gübrelemeyi sabah erken saatlerde yapınız.

A Tarım Bayisi
```

Güncellenmiş planda başa yalnız `GÜNCELLENDİ` eklenir (sürüm numarası yazılmaz; KARARLAR 36). İptal edilen plan paylaşılamaz.

## 8. Push bildirimleri

- Bayi planı çiftçiye uygulamadan gönderince push gider. Bildirimde **bayi adı** yer alır, dokununca ilgili plan açılır. Örnek: `A Tarım Bayisi – Yeni gübreleme planlamanız hazır. Domates Serası – 1. Sulama.`
- Gübreleme zamanı için otomatik hatırlatma **yok.**
- **Ne zaman push gider (Ramazan, 2026-12-08):**
  - Plan ilk kez oluşturulup çiftçiye gönderilince → **anında bildirim.**
  - İlk gönderimden sonraki **24 saat içinde** yapılan düzeltmeler (yeni sürüm gönderilse de) → **yeni bildirim yok.**
  - İlk gönderimden **en az 24 saat sonra** yapılan düzeltme tamamlanıp gönderilince → **yeni bildirim** ("Güncellendi").
  - Plan **iptal edilirse bildirim yok.**
- ~~Bayi kendi yazdığı kısa metni çiftçiye push olarak gönderebilir~~ — **iptal** (Ramazan, 2026-12-08; KARARLAR 41).
- Altyapı: Expo Push. Tekrar gönderim engeli (idempotency), izin yönetimi, çoklu bayi/çoklu cihazda doğru kişiye gönderim, geçersiz token temizliği.

## 9. Ziyaret takibi

Kayıt: tarih-saat, ziyareti yapan çalışan, isteğe bağlı not. Bayi; son ziyaret tarihini, kaç gündür gidilmediğini, hiç gidilmeyen arazileri, çiftçi ve arazi bazında geçmişi görür.

## 10. Harita ve rota

1. Uygulama içinde konumu kayıtlı tüm araziler haritada iğne olarak görünür.
2. Ziyaret edilen / uzun süredir edilmeyen / hiç edilmeyen araziler farklı renkte.
3. İğneye dokununca arazi özeti + "Yol tarifi".
4. Bayi birkaç arazi seçer → çok duraklı yol tarifi harita uygulamasında açılır (Google Haritalar link sınırı dikkate alınır).

## 11. Uygulamalar ve ekranlar

Tek mobil uygulama (**Android ve iPhone**) ve bir web sitesi:

- **Mobil uygulama** — açılışta "Bayi girişi" / "Çiftçi girişi" seçimi; her rol yalnızca kendi menülerini görür. Seçim cihazda hatırlanır, Profil/Diğer'den değiştirilir.
- **Web (arazi.aisaasavran.com)** — tanıtım sayfası + yönetici paneli + bayi görünümü.

**Anlık senkron:** Bir cihazda yapılan işlem aynı bayinin diğer telefonlarında ve bilgisayarda yenilemeden görünür (Supabase Realtime, RLS'e uyar).

Giriş: e-posta + şifre veya Google hesabı.

**Çiftçi:** Planlarım · Arazilerim · Profil (bağlı bayiler).

**Bayi:** Çiftçiler · Ziyaretler · Planlar · Harita · Diğer.

**Planlar ekranı:** Bayi sahibi ve tüm çalışanlar, bayi adına yazılmış bütün gübreleme planlamalarını görür.

- Açılışta **Bugün** yazılan planlar listelenir. Üstte hızlı filtre: Bugün · Dün · Tarih aralığı (ilk gün – son gün).
- Üstte büyük **çiftçi arama kutusu**: çiftçi adı yazılınca o çiftçinin bütün planları (eski tarihler dahil, en yeni üstte) gelir.
- **İptal edilen planlar bu ekranda ve aramada görünmez.** Ayrı **Diğer → İptal Edilenler** menüsünde, kendi tarih ve çiftçi aramasıyla saklanır; sadece görüntülenir.
- Her satır: çiftçi adı, arazi adı, ekili ürün, yazan çalışan, saat/tarih, durum (Gönderildi / WhatsApp'ta paylaşıldı).
- Satıra dokununca plan detayı açılır (paylaşma ve düzenleme buradan).
- Sadece kendi bayisinin planları görünür.
 Hızlı işlemler: çiftçi ekle, arazi ekle, plan oluştur, gönder/paylaş, ziyaret kaydet (2–3 dokunuş).

## 12. Tasarım

Mavi–beyaz; ayrıntılar `TASARIM.md`. Taslak palet: mavi `#1769D2`, lacivert `#102A43`, açık mavi `#45B6E8`, beyaz `#FFFFFF`. Koyu tema (antrasit zemin, beyaz yazı). Büyük rakam ve dokunma alanı, az menü, anlaşılır simge, sistem yazı boyutu büyütmeye uyum. Logo: toprak üstünde iki yapraklı fide, toprak altında devre yolu gibi kökler.

## 13. Üye numarası

`ST000001`… otomatik, benzersiz, sıralı, değişmez, silinen numara tekrar kullanılmaz, telefondan bağımsız; UUID teknik kimlik. Destek/yönetici aramasında kullanılır.

## 14. Abonelik

Bayi ücretli (aylık/yıllık, taslak 2.000 TL / 21.000 TL — pazar araştırmasıyla netleşecek), çiftçi ücretsiz. Yönetici ücretsiz abonelik tanımlayabilir. Pilotta kapalı olabilir. Süre bitince bayi yazamaz ama veri korunur; çiftçi geçmişi görür.

## 15. Güvenlik kontrol listesi

- Bayi diğer bayinin çiftçi, ürün, plan, ziyaretini göremez.
- Çiftçi yalnızca bağlı olduğu kayıtları görür, hiçbir şey değiştiremez.
- Çalışan ≠ sahip yetkileri; çıkarılan çalışanın erişimi kesilir.
- Gönderilmiş sürümler değiştirilemez.
- Bağlantı kodları süreli, tek kullanımlık, tahmin edilemez.
- Yönetici yetkisi ayrı ve kayıtlı.

## 16. Kapsam dışı

Hesap silme / KVKK süreçleri / bayi kapatma; çevrimdışı çalışma ve senkronizasyon.
