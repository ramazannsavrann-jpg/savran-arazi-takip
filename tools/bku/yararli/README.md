# Yararlı böcekler (biber fazı hazırlığı) — 2026-12-12

## Dosyalar
- `bme_ozet.csv`: BKÜ "Biyolojik Mücadele Etmeni Ruhsat" listesinden (Details/1..168 tarandı, 62 kayıt, hepsi RUHSATLI) türe göre özet.
  Kaynak: bku.tarimorman.gov.tr/BiyolojikMucadeleEtmeniRuhsat/Details/{id}. Tam liste (ürün adı, firma, tavsiye) henüz dosyaya alınmadı.
- `agrobio_es_yararli.csv`: agrobio.es yan etki tablosu (`var efectos`), 106 etkili madde × 10 yararlı.
  `*_kategori` = IOBC sınıfı 1–4 (1 zararsız <%25, 2 az zararlı %25–50, 3 orta %51–75, 4 zararlı >%75 ölüm/etki).
  `*_kalicilik_hafta` = Agrobio lejandına göre kalıcılık (hafta; yararlıyı salmadan önce beklenecek süre). Boş = bilgi yok.
  Not: Liste eski; spirotetramat (Movento), flonicamid gibi yeni maddeler YOK.

## Bulgular
- IOBC 1–4 zararlılık sınıfı doğrulandı (Sterk vd., Biobest/Koppert lejantları).
- A–D kalıcılık sınıfı (A <5 gün, B 5–15, C 16–30, D >30 gün) kaynaktan DOĞRULANAMADI → kullanılmadı.
- Movento (spirotetramat): Hort Innovation 2020 rehberi: uğur böceği, Encarsia, Aphidius, Orius, Chrysoperla için zararsız;
  avcı akarlar (N. californicus, P. persimilis) için zararlı. Yani "tamamen zararsız" değil, yararlıya göre değişir.
- "Az sayıda ilaç zararsız" iddiası: Agrobio ES'de 106 maddeden yararlıya göre 36–58'i sınıf 1 (zararsız).
  Asıl zararlılar piretroitler, organofosfatlar, neonikotinoitler (çoğu sınıf 4, 4–12 hafta kalıcı).

## Sıradaki
1. Biber ruhsatlı ürünleri BKÜ verisinden çıkar, etkili maddeyi bu tabloyla eşle.
2. Eksik maddeler (spirotetramat vb.) için Koppert One'da Orius/Swirskii/Persimilis/Aphidius seçerek bak.
