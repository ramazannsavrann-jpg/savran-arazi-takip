# BKÜ veri kaynağı — teknik bulgular (2026-12-12)

- robots.txt yok (404); otomatik erişimi kısıtlayan kural yayımlanmamış. Sayfa altında "Tüm Hakları Saklıdır © T.C. Tarım ve Orman Bakanlığı".
- Site yurt dışı IP'lere cevap vermiyor (GitHub Actions'tan 12/12 istek zaman aşımı). Türkiye IP'si (kullanıcının Chrome'u) ile çalışıyor.
- Ürün listesi: `GET /BKURuhsat/RuhsatIndeksGetir` (DataTables server-side JSON, `X-Requested-With: XMLHttpRequest` gerekli). recordsTotal = 5582.
  Alanlar: id, compoundName, itsRuhsatDurum, isRuhsatli, aktifMaddeId, aktifMaddeName, formulasyonId, formulasyonName, ruhsatNo, ruhsatTarihi, ...
- Ürünün bitki tavsiyeleri: `GET /BKURuhsat/RuhsataAitPublicTavsiyeleriGetir` — ürün numarası adreste YOK, oturumdan alınır:
  önce `/BKURuhsat/Details/{id}` açılmalı, sonra bu adres çağrılmalı. `length=500` ile tüm satırlar tek istekte gelir.
  Alanlar: bitkiId, bitkiAdi, zararliAdi, dozu, ilacHasatArasiSure, tavsiyeDurumu, tavsiyeTarihi (doz/zararlı dışa aktarılmaz).
- Hasat arası süre serbest metin: "21 gün", "21 Gün", "7", "7gün", "-", boş. Aynı ürün+bitkide zararlıya göre farklı değer olabilir → çelişki işaretlenir, tahmin yok.
- Bombus için ayrı alan yok.
- Tam çekim tahmini: 5582 ürün × 2 istek × 3 sn ≈ 9,3 saat (Chrome açık kalmalı) + liste için ~6 istek.
