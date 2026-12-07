# Yol haritası

Fazlar sırayla yapılır. Her faz: plan → onay → branch → kod + test → PR → testler geçince merge → `ILERLEME.md` notu. `[ ]` bekliyor, `[x]` bitti.

## Faz 0 — Kurulum
- [ ] Görsel tasarım yönü seçimi (`TASARIM.md`)
- [ ] Expo (TypeScript, Expo Router) proje iskeleti, ESLint/Prettier, `.gitignore`, `.env.example`
- [ ] Supabase projesi (onay ile), migration klasörü, yerel geliştirme
- [ ] GitHub Actions: lint + test

## Faz 1 — Veritabanı ve güvenlik
- [ ] Tablolar: profiles (üye no sequence), dealers, dealer_members (owner/employee), farmers (bayi kaydı), farmer_links, fields, seasons, products (merkezi + bayi), fertilization_plans, plan_versions, plan_stages, plan_items, plan_shares, visits, push_tokens, notifications, admin_audit_log
- [ ] RLS politikaları + otomatik izolasyon testleri
- [ ] Gönderilmiş sürümü değiştirmeyi engelleyen kısıt/trigger

## Faz 2 — Giriş
- [ ] Giriş yöntemi kararı (KARARLAR açık soru 1)
- [ ] Kayıt/giriş, rol yönlendirme

## Faz 3 — Bayi ve çalışan
- [ ] Bayi başvurusu, sahip, çalışan ekleme/çıkarma

## Faz 4 — Çiftçi kaydı
- [ ] Çiftçi ekle/listele/ara

## Faz 5 — Arazi
- [ ] Arazi ekle/düzenle, sezonlar
- [ ] "Konumu işaretle" (ön plan GPS) + iğne düzeltme
- [ ] "Yol tarifi" butonu (Android + iOS)

## Faz 6 — Gübre kataloğu
- [ ] Seed verisi (`GUBRE_KATALOGU.md`), kategori → ürün seçimi, bayi ürünleri

## Faz 7 — Gübreleme planlaması
- [ ] Plan oluşturma: 1./2./3. Sulama aşamaları, kalemler, otomatik toplam
- [ ] Sürümleme, iptal, iptal edilenler bölümü
- [ ] Hesaplama birim testleri

## Faz 8 — WhatsApp paylaşımı
- [ ] "WhatsApp ile Paylaş" → rehberden kişi seçimi, hazır metin
- [ ] Yoksa sistem paylaşım menüsü; WhatsApp Business testi
- [ ] Paylaşım kaydı, "GÜNCELLENDİ" başlığı, metin snapshot testleri

## Faz 9 — Ziyaret takibi
- [ ] Ziyaret kaydı, son ziyaret, kaç gün, hiç ziyaret edilmeyenler

## Faz 10 — Çiftçi uygulaması
- [ ] Bağlantı kodu / QR / link (süreli, tek kullanımlık)
- [ ] Planlarım, Arazilerim, Profil; çoklu bayi; "görüldü" kaydı

## Faz 11 — Push bildirimleri
- [ ] Expo Push, izin akışı, token yönetimi
- [ ] Plan gönderilince bayi adıyla bildirim, dokununca plan açılır
- [ ] Tekrar gönderim engeli

## Faz 12 — Harita ve rota
- [ ] Uygulama içi harita, arazi iğneleri
- [ ] Ziyaret durumuna göre renkler
- [ ] Seçilen arazilerle çok duraklı yol tarifi

## Faz 13 — Bayinin özel push mesajı
- [ ] Bayi kısa metin yazar, seçili çiftçiye gönderir

## Faz 14 — Web ve yönetici paneli (arazi.aisaasavran.com)
- [ ] Tanıtım sayfası
- [ ] Yönetici paneli: başvuru onayı, katalog, abonelik, üye no arama, erişim kayıtları

## Faz 15 — Abonelik
- [ ] Aylık/yıllık, ücretsiz tanımlama, süre bitince salt okunur mod

## Faz 16 — Test ve pilot
- [ ] Eski/küçük ekranlı Android, iOS, büyük yazı boyutu, yaşlı kullanıcı testleri
- [ ] Çoklu bayi / çoklu çiftçi senaryoları
- [ ] Mağaza yayını (onay ile)
