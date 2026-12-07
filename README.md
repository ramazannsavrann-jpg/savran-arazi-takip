# Savran Arazi Takip

Küçük ve yerel zirai gübre bayilerinin çiftçilerini, arazilerini (seralarını), **gübreleme planlamalarını** ve arazi ziyaretlerini takip ettiği mobil uygulama.

- Platform: Android + iOS (React Native + Expo), Supabase (PostgreSQL + RLS)
- Web: `arazi.aisaasavran.com`
- Odak pazar: Türkiye, ilk hedef **sebze seracılığı** (Antalya)
- Proje sahibi: Ramazan Savran (AI SaaSavran)

## Dokümanlar (önce bunları oku)

| Dosya | İçerik |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Claude Code çalışma kuralları — **her oturumda ilk okunur** |
| [docs/KARARLAR.md](docs/KARARLAR.md) | Kesinleşmiş kararlar ve açık sorular — çelişkide bu dosya geçerlidir |
| [docs/KAPSAM.md](docs/KAPSAM.md) | Ürün kapsamı (güncel) |
| [docs/GUBRE_KATALOGU.md](docs/GUBRE_KATALOGU.md) | Merkezi gübre kataloğunun ilk listesi |
| [docs/YOL_HARITASI.md](docs/YOL_HARITASI.md) | Geliştirme sırası ve fazlar |
| [docs/ILERLEME.md](docs/ILERLEME.md) | Oturumlar arası devir notları |

## Klasörler

```
apps/mobile        Expo (Android + iPhone), Expo Router; src/app/dealer (bayi), src/app/farmer (çiftçi)
apps/web           arazi.aisaasavran.com (Vite + React)
packages/shared    biçimlendirme ("2,5 kg/dekar"), üye no, roller — testli
packages/i18n      bütün arayüz metinleri (Türkçe, tek dosya)
packages/theme     renkler ve yazı ölçüleri (docs/TASARIM.md)
packages/supabase-client  yalnız publishable anahtar kabul eden istemci
supabase/          migration'lar, pgTAP testleri, yerel ayar
scripts/           gizli anahtar ve yasaklı terim taramaları
```

## Komutlar

```
npm ci
npm run check                       # tarama + lint + format + tip + birim testleri
npm run web --workspace @savran/mobile   # mobil uygulamayı tarayıcıda aç
npm run dev --workspace @savran/web      # web sitesi
npx supabase start                  # yerel veritabanı (Docker gerekir)
npx supabase db reset && npx supabase test db
```

Ortam değişkenleri: `apps/mobile/.env.example`, `apps/web/.env.example` (yalnız publishable anahtar; `.env` repo'ya girmez).
