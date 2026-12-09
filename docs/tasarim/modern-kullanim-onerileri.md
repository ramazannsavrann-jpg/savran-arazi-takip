# Modern menü ve seçim alışkanlıkları — araştırma ve öneriler (2026-12-09)

Ramazan: "Modern kullanıcı alışkanlıklarına uygun menü, işleyiş, seçimleri araştır; çok eski düz mantık."
Kaynaklar: Material Design 3 (Android'in kendi tasarım dili), Nielsen Norman Group (menü araştırması), yaşlı kullanıcı
için mobil tasarım araştırmaları (JMIR mHealth 2023 sistematik derleme, Hawaii Üniv., arXiv 2025).

## Araştırmadan çıkanlar (kanıt sınıfı)

1. **Gizli menü (☰) bulunabilirliği düşürür** — NN/g 179 kişilik çalışma; menü gizliyken kullanım belirgin düşük (B: başkasının deneyi).
   Yaygın modern çözüm: **alt sekme çubuğu (en çok 4–5 ana iş) + "Menü" (ikincil işler)**. Bizde bayide yalnız ☰ var → ana işler bir dokunuş uzakta.
2. **Yaşlı kullanıcı:** simge tek başına anlaşılmıyor, kaydırma (swipe) gibi gizli hareketler zor → **simge + yazı birlikte**, kaydırarak silme gibi gizli hareket yok, her iş görünür düğmeyle (B).
3. **Material 3 bileşenleri** (Android kullanıcısının her gün gördüğü): takvim penceresi, alttan açılan seçim paneli (bottom sheet), bölmeli seçim düğmesi (segmented button), simgeli arama çubuğu, sağ altta "+" düğmesi (FAB), alttan kısa bildirim (snackbar) (A: resmî kılavuz).

## Öneriler (Ramazan seçer; "başla" deyince toplu yapılır)

| # | Şu an | Öneri | Not |
|---|---|---|---|
| 1 | Bayi: yalnız ☰ Menü | **Alt çubuk: Planlar · Çiftçiler · Ziyaret · Harita + Menü** (Menü'de katalog, iptaller, çalışanlar, abonelik, yazı boyutu, hesap) | Araştırmaya göre en önemli değişiklik |
| 2 | Tarih yazarak | **Takvimden seç, dokununca gelir** | PR #33'te yapıldı |
| 3 | Müşteri/arazi/gübre seçimi ayrı tam sayfa | **Alttan açılan panel**: üstte arama, liste, dokun → seçildi, panel kapanır | Plan yazarken sayfa değişmez |
| 4 | Filtreler ayrı yuvarlak düğmeler | Tek seçimlik filtrelerde **bölmeli düğme** (Tümü \| Uygulamada \| Bağlı değil; kg \| L) | Hangisinin seçili olduğu daha net |
| 5 | "Yeni gübreleme planı" listenin üstünde, kayınca kaybolur | Sağ altta sabit **"+ Yeni plan"** düğmesi (yazılı) | Liste kaydırılsa da hep görünür |
| 6 | Arama kutusu düz | **Büyüteç simgeli, içinde ✕ temizle**, yazdıkça sonuç | |
| 7 | İşlem sonucu ekranın üstünde kutu ("Plan gönderildi") | Altta kısa **bildirim şeridi**, gerekirse "Geri al" | Uyarılar (hata) yerinde kalır |
| 8 | İptal onayı sayfanın içinde açılıyor | Ortada **onay penceresi** (Evet, iptal et / Vazgeç) | |
| 9 | Yüklenirken boş ekran | **Aşağı çekip yenile** + yüklenirken gri iskelet kartlar | |
| 10 | Simgesiz yazı düğmeleri | Ana düğmelerde **simge + yazı** | Yalnız simge kullanılmaz |

Yapılmayacaklar (araştırma gerekçesiyle): kaydırarak silme/gönderme, yalnız simgeli düğme, çok parmak hareketi.
