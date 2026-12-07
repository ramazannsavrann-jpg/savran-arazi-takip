# Kesinleşmiş kararlar

Bu dosya `KAPSAM.md` ile çelişirse **bu dosya geçerlidir.** Son güncelleme: 2026-12-07.

## Ürün

1. **Terim:** "Reçete" yerine her yerde **"Gübreleme Planlaması"**. Aşamalar: **1. Sulama, 2. Sulama, 3. Sulama…** (gerektiği kadar eklenir).
2. **Hedef segment:** Sebze seracılığı (Antalya). Mısır/tahıl odaklı sıralama yapılmaz. Katalog suda çözünen gübrelere ağırlık verir.
3. **Kapsamın tamamı yapılacak, sırayla:** bayi uygulaması, çiftçi uygulaması, push bildirimleri, WhatsApp paylaşımı, harita ve rota. Sıra: `YOL_HARITASI.md`.
4. **Platform:** Android + iOS mobil uygulama. Web: **arazi.aisaasavran.com**.
5. **WhatsApp paylaşımı:** Gübreleme planı oluşturulduktan sonra plan ekranında **"WhatsApp ile Paylaş"** butonu. Bayi çalışanı WhatsApp'ta **kendi rehberinden kişiyi seçip** gönderir. Çiftçinin uygulamayı indirmiş olması gerekmez. Metin olarak gider; PDF/dosya yok.
6. **Çuval sayısı yok.** Sadece dekar başı miktar ve toplam miktar.
7. **Konum:** Bayi araziye gidince "Konumu işaretle" ile telefonun GPS'inden alır. Çiftçinin gönderdiği konum linkini ekleme özelliği **yok.**
8. **Yol tarifi:** Kayıtlı konumdan telefonun harita uygulamasına yol tarifi açılır.
9. **Gübre adı:** "Bot" değil **"Bor"**. **"Şeker gübre" = amonyum sülfat** (Ramazan teyit etti; çiftçiler bu adla biliyor). Ekranda "Şeker gübre (Amonyum sülfat)" görünür.
10. **Görsel tasarım (seçildi):** B'nin lacivert üst bandı + C'nin mavi sulama şeritleri ve kalın büyük yazıları. Ayrıntı: `TASARIM.md`.
11. **Katalogdaki "Potasyum", "Fosfor", "Kalsiyum" vb. kalemler listedeki haliyle kalır.** Kullanıcı testlerinde istek gelirse değiştirilir; geliştirmeyi bekletmez.
12. **Repo herkese açık (public) kalacak.** Bu yüzden sır/anahtar/gerçek müşteri verisi kuralı kesindir.

## Teknik (önceki kapsamdan korunan)

- React Native + Expo + Supabase + RLS, tenant izolasyonu, service key mobilde yok.
- Plan sürümleme, iptal edilen planlar silinmez.
- Üye numarası `ST000001` (sequence).
- Abonelik: aylık/yıllık taslak 2.000 TL / 21.000 TL; pilotta kapalı tutulabilir; abonelik bitince veri korunur, çiftçi geçmişi görmeye devam eder.

## Varsayılanlar (Ramazan aksini söylemezse böyle yapılır)

- **Tek uygulama, rol bazlı ekranlar.** Bayi sahibi/çalışan ve çiftçi aynı uygulamayı indirir; girişten sonra role göre ekran açılır. (Mağazada tek kayıt, tek bakım.)
- **WhatsApp teknik yöntem:** `whatsapp://send?text=...` (telefon numarası verilmez → WhatsApp kişi seçme ekranını açar). WhatsApp yoksa veya açılamazsa sistem paylaşım menüsü (`Share`). WhatsApp Business yüklü telefonlarda da test edilir. iOS için `LSApplicationQueriesSchemes` içine `whatsapp` eklenir.
- **Paylaşım kaydı:** Paylaş butonuna basılınca plan sürümüne "WhatsApp'ta paylaşıldı" + tarih + kullanıcı kaydedilir (mesajın gerçekten gönderildiği doğrulanamaz).
- **Güncellenen plan:** Yeni sürüm paylaşılırken metnin başında `GÜNCELLENDİ – Sürüm 2` yazar.
- **Web (arazi.aisaasavran.com):** İlk aşamada tanıtım sayfası + yönetici paneli. Mümkünse Expo web çıktısıyla aynı kod tabanı.

## Açık sorular (bu kısımlara gelmeden Ramazan'a sor)

1. **Giriş yöntemi:** Telefon + SMS kodu (yaşlı kullanıcıya en kolay, SMS ücretli) mi, e-posta mı? Öneri: telefon + SMS. Maliyet onayı gerekir.
2. **Hesaplar:** Google Play geliştirici hesabı (tek seferlik ücret) ve Apple Developer hesabı (yıllık ücret) kimin adına açılacak?
3. **Ölçü birimleri:** Önerilen set kg, g, L, ml (dekar başına). Ramazan onaylasın.
4. **Sitokinin:** Bitki büyüme düzenleyicisi; şimdilik listede kalır, kullanıcı testinde/pilot öncesi mevzuat açısından tekrar sorulur.
