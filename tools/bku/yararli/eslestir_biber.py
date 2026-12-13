"""Biber ruhsatlı ürünler x 5 öncelikli yararlı böcek (devir notu İŞ 2).

Kullanım: python3 tools/bku/yararli/eslestir_biber.py  ->  biber_yararli.csv + biber_yararli_ozet.json

Kurallar:
- Kaynak: veri/bku_urun_bitki_zararli.csv, bitki adı BİBER ile başlayan kayıtlar; ürün (ruhsat) başına tek satır x yararlı.
- Herbisit, toprak fumiganti ve rodentisit hariç. yasakli.csv'de kullanımı bitmiş madde içeren ürün hariç.
- Etki verisi: agrobio_es_yararli.csv + arastirma_yararli.csv (Hort 2020, makaleler) + arastirma_yararli_koppert.csv.
  Aynı madde ve yararlı için kaynaklar farklı sınıf veriyorsa EN SERT (yüksek) sınıf alınır, uyarıya yazılır.
  Kalıcılık (hafta) kaynaklardan en uzunu; bekleme_gun = hafta x 7.
- Karışım: önce karışımın kendi kaydı; yoksa her bileşen biliniyorsa en kötü bileşen. Bir bileşen bilinmiyorsa boş.
- IOBC A-D kalıcılık sınıfı kullanılmaz (doğrulanamadı). Veri uydurulmaz: bilgi yoksa boş + "Bilgi bulunamadı".
"""
import csv
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "bombus"))
from eslestir import comps, fold, key, tur, yasak_durum  # noqa: E402

YARARLI = {"Orius_laevigatus": "Orius laevigatus", "A_swirskii": "Amblyseius swirskii",
           "Phytoseiulus_persimilis": "Phytoseiulus persimilis", "Aphidius_colemani": "Aphidius colemani",
           "Nesidiocoris_tenuis": "Nesidiocoris tenuis"}
HARIC = {"Herbisit", "Toprak fumiganti"}
RODENTISIT = ["brodifacoum", "bromadiolone", "difenacoum", "difethialone", "flocoumafen", "coumatetralyl",
              "warfarin", "chlorophacinone", "zincphosphide", "cinkofosfit", "alphachloralose"]

# kaynak verisi: (madde bileşenleri) -> yararlı -> [(kaynak, sınıf, hafta)]
veri = defaultdict(lambda: defaultdict(list))
for r in csv.DictReader(open(HERE / "agrobio_es_yararli.csv", encoding="utf-8")):
    c = comps(r["etkili_madde"])
    for y in YARARLI:
        if r[f"{y}_kategori"]:
            veri[c][y].append(("Agrobio ES", int(r[f"{y}_kategori"]), r[f"{y}_kalicilik_hafta"]))
for fn in ["arastirma_yararli.csv", "arastirma_yararli_koppert.csv"]:
    for r in csv.DictReader(open(HERE / fn, encoding="utf-8")):
        if r["sinif"] and r["yararli"] in YARARLI:
            veri[comps(r["etkili_madde"])][r["yararli"]].append((r["kaynak"], int(r["sinif"]), r["kalicilik_hafta"]))


def birlestir(kayitlar):
    """Bir madde+yararlı için tüm kaynak değerleri -> (en sert sınıf, en uzun hafta, kaynaklar, çelişki var mı)."""
    sinif = max(k[1] for k in kayitlar)
    haftalar = [int(k[2]) for k in kayitlar if str(k[2]).strip() not in ("", "None")]
    hafta = max(haftalar) if haftalar else None
    return sinif, hafta, sorted({k[0] for k in kayitlar}), len({k[1] for k in kayitlar}) > 1


def etki(c, y):
    if c in veri and y in veri[c]:
        return birlestir(veri[c][y]), []
    if len(c) > 1:
        parcalar = {x: veri[(x,)].get(y) for x in c}
        eksik = [x for x, v in parcalar.items() if not v]
        if not eksik:
            b = [birlestir(v) for v in parcalar.values()]
            haftalar = [h for _, h, _, _ in b if h is not None]
            return (max(s for s, _, _, _ in b), max(haftalar) if haftalar else None,
                    sorted({k for _, _, ks, _ in b for k in ks}), any(ct for *_, ct in b)), []
        return None, eksik
    return None, list(c)


urunler = {}
for r in csv.DictReader(open(HERE.parent / "veri/bku_urun_bitki_zararli.csv", encoding="utf-8-sig")):
    if not r["bitki"].startswith("BİBER"):
        continue
    urunler.setdefault(r["ruhsat_id"], {"ticari_urun": r["ticari_urun"], "etkili_madde": r["etkili_madde"]})

out, haric, eksik_madde = [], Counter(), Counter()
for rid, u in sorted(urunler.items(), key=lambda x: x[1]["ticari_urun"]):
    am = u["etkili_madde"]
    t = tur(am)
    if t in HARIC or any(w in fold(am) for w in RODENTISIT):
        haric[t if t in HARIC else "Rodentisit"] += 1
        continue
    c = comps(am)
    yd = yasak_durum(c)
    if any(d == "yasakli" for d, _ in yd):
        haric["Yasaklı madde"] += 1
        continue
    ek_uyari = [m for d, m in yd if d == "sona_erecek"]
    for y, ad in YARARLI.items():
        e, eksik = etki(c, y)
        uy, row = [], {"ticari_urun": u["ticari_urun"], "etkili_madde": am, "yararli_tur": ad,
                       "zarar_sinifi": "", "bekleme_gun": "", "uyari": "", "ruhsat_id": rid, "ilac_turu": t, "kaynak": ""}
        if e:
            s, h, kaynaklar, celiski = e
            row["zarar_sinifi"] = s
            row["bekleme_gun"] = h * 7 if h is not None else ""
            row["kaynak"] = "; ".join(kaynaklar)
            if s >= 3:
                uy.append("Bu yararlı böcek salınmış serada önerilmez.")
            if celiski:
                uy.append("Kaynaklar farklı sınıf veriyor; en sert olan alındı.")
        else:
            uy.append("Bilgi bulunamadı.")
            for x in eksik:
                eksik_madde[x] += 1
        row["uyari"] = " ".join(uy + ek_uyari)
        out.append(row)

with open(HERE / "biber_yararli.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(out[0]))
    w.writeheader()
    w.writerows(out)

urun_say = len({o["ruhsat_id"] for o in out})
bilgili_urun = {o["ruhsat_id"] for o in out if o["zarar_sinifi"] != ""}
tam_urun = {rid for rid in {o["ruhsat_id"] for o in out}
            if all(o["zarar_sinifi"] != "" for o in out if o["ruhsat_id"] == rid)}
SINIF = {1: "1 zararsız", 2: "2 az zararlı", 3: "3 orta zararlı", 4: "4 zararlı"}
oz = {
    "biber_urun_toplam": len(urunler),
    "haric": dict(haric),
    "kapsamdaki_urun": urun_say,
    "en_az_bir_yararli_bilgili_urun": len(bilgili_urun),
    "bes_yararlinin_hepsi_bilgili_urun": len(tam_urun),
    "hic_bilgisi_olmayan_urun": urun_say - len(bilgili_urun),
    "hic_bilgisi_olmayan_urun_ilac_turu": dict(Counter(o["ilac_turu"] for o in out
                                                      if o["ruhsat_id"] not in bilgili_urun and o["yararli_tur"] == "Orius laevigatus")),
    "yararli_bazinda": {ad: dict(sorted(Counter(SINIF.get(o["zarar_sinifi"], "bilgi yok") for o in out
                                                if o["yararli_tur"] == ad).items())) for ad in YARARLI.values()},
    "celiskili_satir": sum(1 for o in out if "farklı sınıf" in o["uyari"]),
    "bilgisi_olmayan_madde_satir": dict(eksik_madde.most_common()),
}
json.dump(oz, open(HERE / "biber_yararli_ozet.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in oz.items() if k != "bilgisi_olmayan_madde_satir"}, ensure_ascii=False, indent=1))
