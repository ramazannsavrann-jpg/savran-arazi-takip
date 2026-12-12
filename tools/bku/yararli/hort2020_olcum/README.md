# Hort 2020 ölçüm betikleri (2026-12-12)
Girdi: rehberin 4–7. sayfalarının, tarayıcıda 90° döndürülmüş tam sayfa PNG ekran görüntüleri (/tmp/an/p4..p7.png).
Görüntüler telif nedeniyle repoya konmadı; proje klasöründe `bku/yararli/hort2020_goruntu/` altında (işaretli `*_annot.png` dahil).
- `olc.py`: çubukları (siyah dikey kenarlar) ve üçgen uçlarını bulur.
- `box.py`: kutulu okların (All, "A,C,O,P"...) ortasını bulur.
- `build.py`: harfleri (görüntüden okunmuş) uç noktalarına sırayla atar → `hort2020_konumlar.csv`.
- `arastirma.py`: % → IOBC laboratuvar sınıfı → Hort satırları.
Yollar ölçümün yapıldığı oturuma göre (/tmp) yazılı.
