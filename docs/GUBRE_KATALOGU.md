# Merkezi gübre kataloğu — ilk liste

Yönetici panelinden düzenlenebilir başlangıç verisi (seed). Formüller N-P₂O₅-K₂O sırasıdır. Bayi kendi ürünlerini ayrıca ekler.

## 1. NPK – suda çözünen (birim: kg)

| Görünen ad | Not |
|---|---|
| 18-18-18 | |
| 20-20-20 | |
| 20-10-20 | |
| 17-7-21 | Piyasa karşılığı doğrulanacak |
| 16-8-24 | |
| 15-30-15 | |
| 30-10-10 | |
| 10-40-10 | |
| 10-52-10 | |
| 12-0-40 | Piyasa karşılığı doğrulanacak |
| 15-15-15 | Ramazan'ın talebiyle eklendi |

## 2. Tek ve iki besinli suda çözünenler (birim: kg)

| Görünen ad | Formül | Not |
|---|---|---|
| MAP (Monoamonyum fosfat) | 12-61-0 | eklendi |
| MKP (Monopotasyum fosfat) | 0-52-34 | eklendi |
| Potasyum nitrat | 13-0-46 | eklendi |
| Potasyum sülfat | 0-0-51 | listedeki 0-0-51 |
| Kalsiyum nitrat | 15,5-0-0 + CaO | eklendi |
| Magnezyum nitrat | | |
| Magnezyum sülfat | | |
| Şeker gübre (Amonyum sülfat) | 21-0-0 + S | Çiftçi "şeker gübre" diye bilir (Ramazan teyit etti). Ekranda bu adla gösterilir, aramada "amonyum sülfat" ile de bulunur. |

## 3. Mikro elementler (birim: kg veya L)

- İz element
- Şelatlı demir
- Çinko
- Çinko-Bor
- **Bor**

## 4. Biyostimülan / organik (birim: L veya kg)

- Humik asit
- Fulvik asit
- Amino asit
- Deniz yosunu

## 5. Listedeki haliyle kalan kalemler

Ramazan kararı (2026-12-07): bu kalemler şimdilik listedeki adıyla kalır; kullanıcı testlerinde istek gelirse değiştirilir. Seed verisinde "Diğer ürünler" kategorisinde, varsayılan birim kg olarak eklenir.

| Kalem | Soru |
|---|---|
| Potasyum | Hangi ürün? (sıvı potasyum? potasyum sülfat?) |
| Fosfor | Hangi ürün? (fosforik asit? sıvı fosfor?) |
| Kalsiyum | Kalsiyum nitrattan ayrı sıvı kalsiyum mu? |
| Sitokinin | Bitki büyüme düzenleyicisi; gübre kataloğunda kalmalı mı, mevzuat kontrolü |

## Veri modeli notu

Her ürün: `category`, `display_name`, `aliases[]` (arama için), `formula` (isteğe bağlı), `default_unit`, `is_active`. Plan kalemleri ürünü kopyalar (snapshot).
