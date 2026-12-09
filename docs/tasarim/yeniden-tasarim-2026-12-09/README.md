# Mobil yeniden tasarım — araştırma notu (2026-12-09)

**Ramazan kararı:** Mobil tasarım baştan değişecek. Önce araştırma, sonucuna göre yeni tasarım. Ramazan yön seçip
"başla" demeden uygulamaya dokunulmaz. **Yeni özellik eklenmez** (ör. Ara / WhatsApp kısayolu istemedi); yalnız görünüm
ve kullanım kolaylığı. Ramazan bugünkü görünümü beğenmiyor ("içerik iyi ama çok kötü görünüyor").

## Bugünkü görünümün sorunları (bütün ekranlar incelendi)
1. Her ekran aynı kalıp: kalın lacivert bant + siyah çerçeveli beyaz kutular + alt alta tam genişlik mavi düğmeler → form gibi.
2. Bir ekranda 3–4 eşit ağırlıkta büyük düğme; ana iş belli değil.
3. Listelerde yalnız yazı; baş harf yuvarlağı, simge, renkli durum etiketi, "›" yok.
4. Boş ekranlar tek gri satır.
5. Çiftçi ana ekranı neredeyse boş; çiftçi alt menüsünde simge yok.
6. Büyük harfli küçük etiketler ("SAVRAN ZİRAAT"), çok renk, hareket/geri bildirim yok.
7. Plan üst bandında Tarih/Alan/Durum sütunları dar ekranda kelime ortasından kırılıyor.

## Araştırmadan çıkanlar
- AI SaaSavran taste-skill (yalnız okundu): arayüz %90–95 nötr, tek vurgu rengi; vurgu renkle değil karşıtlıkla;
  cümle düzeni, büyük harfli etiket yok; boşluk ölçeği 4/8/12/16/24/32; köşe 8/12/20; tutarlı ince çizgi simge seti (Lucide);
  her dokunuşta küçük hareket.
- NN/g: gizli menü (☰) bulunabilirliği düşürür → alt çubuk (4–5 ana iş) + "Menü" (ikincil).
- Yaşlı kullanıcı araştırmaları: simge her zaman yazıyla; kaydırma gibi gizli hareket yok.
- Material 3 / M3 Expressive (2025): yuvarlak köşe, takvim penceresi, alttan açılan panel, bölmeli seçim, alttan kısa bildirim.
- Boş ekran: simge + tek cümle + tek düğme. GSMA AgriTech UX: sade, az bilişsel yük.
- Uygulama araçları (ücretsiz): react-native-reanimated (hareket), expo-haptics (titreşim), lucide-react-native (simge).

## Görsel yön seçenekleri (aynı bayi ana ekranı) — Ramazan seçecek
- `yon-A-sade.png` — A: beyaz zemin, büyük başlık, tek mavi vurgu (taste-skill'e en uygun)
- `yon-B-lacivert.png` — B: üstte lacivert alan + üzerine binen beyaz özet kartı (bugünkü kimliğe yakın)
- `yon-C-yesil.png` — C: tarım yeşili vurgu, bugünün özeti renkli kartta

## Ekran örnekleri (yön seçilince bu dilde yeniden çizilecek; Ara/WhatsApp kısayolları ÇIKARILACAK)
- `ornek-1.png` bayi çiftçi detayı · `ornek-2.png` çiftçi ana ekranı · `ornek-3.png` plan (numaralı sulama adımları) ·
  `ornek-4.png` çiftçi listesi + boş durum. Önceki 9 öneri: `../oneriler-2026-12-09/`, `../modern-kullanim-onerileri.md`.

## Kesin notlar (tasarımla birlikte yapılacak)
- Formül satırı hiçbir yerde gösterilmez (yalnız ad: "Potasyum nitrat"; "20-20-20" olduğu gibi).
- Çiftçi yazı boyutu varsayılanı bayi gibi Normal; isteyen "Yazı boyutu"ndan büyütür.
- Plan bandındaki sütunlar kırılmayacak.

## Sıradaki adım
Ramazan yön seçer (A/B/C) → seçilen yönde 4–5 ekran örneği → onay → "başla" → toplu uygulama, test, APK.
