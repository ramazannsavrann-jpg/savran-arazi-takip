# Google Play mağaza girişi ve form cevapları

Play Console'da **yeni uygulama** olarak açılır (geliştirici hesabı: Ramazan'ın kişisel hesabı; AI SaaSavran uygulamasının yanına ikinci uygulama). Kopyala–yapıştır değerleri aşağıda. Görseller: `docs/magaza/gorsel/` (gerçek ekranlar, uydurma örnek veri; `node e2e/magaza-gorselleri.mjs` ile yeniden üretilir).

## Uygulama oluştur

| Alan | Değer |
|---|---|
| Uygulama adı | Savran Arazi Takip |
| Varsayılan dil | Türkçe – tr-TR |
| Uygulama / oyun | Uygulama |
| Ücretsiz / ücretli | Ücretsiz |
| Paket adı (.aab'den gelir) | com.aisaasavran.arazitakip |

## Mağaza girişi

Ad, kısa ve tam açıklama (7 dil): [magaza-metinleri.json](magaza-metinleri.json) → `name`, `shortDescription`, `description`. Play Console'daki 2026-12 kapalı test metni eskisidir; kapalı test bitmeden dokunulmaz.

| Alan | Değer |
|---|---|
| Uygulama simgesi | `gorsel/simge-512.png` |
| Öne çıkan grafik | `gorsel/tanitim-1024x500.png` |
| Telefon ekran görüntüleri | `gorsel/1-planlar.png` … `5-ciftci.png` |
| Kategori | İş |
| E-posta | info@aisaasavran.com |
| Web sitesi | https://arazi.aisaasavran.com |

## Uygulama içeriği formları

| Form | Cevap |
|---|---|
| Gizlilik politikası | https://arazi.aisaasavran.com/gizlilik |
| Reklamlar | **Hayır** şu an. Sponsorlu katalog açılıp bir firma ödeme yapınca **Evet** yapılmalı. |
| Uygulamaya erişim | Giriş gerekir → deneme hesapları verilir (bayi + çiftçi). **Şifreler bu dosyaya yazılmaz (repo herkese açık).** |
| Hedef kitle | 18 yaş ve üzeri |
| İçerik derecelendirme | Kategori: diğer tüm uygulama türleri; şiddet, cinsellik, kumar, uyuşturucu: hayır. Kullanıcılar birbirine içerik iletebiliyor mu: evet (bayi → kendi çiftçisi, plan metni). Konum paylaşımı: hayır (konum herkese açılmaz). Dijital satın alma: **evet** (build 10'dan itibaren; bayi/zirai danışman aboneliği). |
| Veri güvenliği | [google-play-veri-guvenligi.md](google-play-veri-guvenligi.md) |
| Hesap silme bağlantısı | https://arazi.aisaasavran.com/hesap-sil |
| Resmî kurum uygulaması | Hayır. (İlaç Bilgisi kaynağı açıklamada yazılı.) |
| Finansal özellikler | Yok |
| Sağlık | Yok |
| Reklam kimliği | Kullanılmıyor |

## Kapalı test

1. Test → Kapalı test → yeni parça; ülke: Türkiye.
2. `.aab`: GitHub Releases'ta en yeni **play-vNN**.
3. Test kullanıcıları: e-posta listesi (Gmail). Hedef 15–16 kişi; 12'nin altına düşmemeli, 14 gün kesintisiz.
4. Uygulamayı daha önce GitHub APK'sı ile kuranlar Play sürümünü kurmadan önce **eskisini silmeli** (Play kendi anahtarıyla imzalar, üstüne kurulmaz). Kayıtlar sunucuda olduğu için kaybolmaz.
5. Üretim başvurusunda sorulur: kullanıcıları nasıl buldunuz, ne kadar kullandılar, hangi geri bildirimle ne değişti → test boyunca gelen geri bildirimler `docs/ISTEKLER.md`'ye tarihli yazılır.

**WhatsApp daveti (kişilere):**

```
Merhaba, gübreleme planlarını ve arazileri takip etmek için bir uygulama hazırladım: Savran Arazi Takip. Google Play'de herkese açılmadan önce birkaç kişinin 2 hafta denemesi gerekiyor.

Yardımcı olursanız telefonunuzdaki Play Store'da kullandığınız Gmail adresini bana yazmanız yeterli. Size bir bağlantı göndereceğim; açıp "Katıl"a basıp uygulamayı kuracaksınız.

• Android telefon gerekiyor (iPhone olmuyor)
• Ücretsiz, kart bilgisi istemez
• 2 hafta boyunca silmeyin, arada açıp bakın
• Beğenmediğiniz ya da anlamadığınız yeri bana yazın, düzelteyim

Teşekkür ederim.
Ramazan Savran
```

**Bağlantı mesajı (liste girildikten sonra):** `[BAĞLANTI]` Play Console'dan gelir.

```
Merhaba, uygulama hazır. Sırayla:
1) Bu bağlantıyı Gmail adresinizin olduğu telefonda açın: [BAĞLANTI]
2) "Test kullanıcısı olun" / "Katıl" düğmesine basın
3) Aynı sayfadaki Google Play bağlantısından uygulamayı kurun
Uygulamayı daha önce benden dosya olarak kurduysanız önce onu silin; kayıtlarınız kaybolmaz.
2 hafta boyunca silmemeniz çok önemli. Teşekkürler!
```
