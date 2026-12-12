"""Biber, domates, salatalık (hıyar), patlıcan, kabak ruhsatlı ürünler x yararlı böcek etkisi.
Kaynak: agrobio_es_yararli.csv (IOBC 1-4 + kalıcılık hafta), arastirma_yararli.csv (Hort 2020 rehberi, makaleler; Agrobio boşsa kullanılır).
Kullanım: python3 yararli/eslestir_biber.py"""
import csv, json, sys
from collections import Counter, defaultdict
from pathlib import Path
HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "bombus"))
from eslestir import comps, key, tur, yasak_durum, KAPSAM  # noqa: E402

YARARLI = {"Orius_laevigatus": "Orius laevigatus", "A_swirskii": "Amblyseius swirskii",
           "Phytoseiulus_persimilis": "Phytoseiulus persimilis", "Aphidius_colemani": "Aphidius colemani",
           "Nesidiocoris_tenuis": "Nesidiocoris tenuis"}
# Uygulamadaki bitki seçimleri -> BKÜ bitki adları (depolanmış ürün kayıtları hariç)
GRUPLAR = {"Biber": ["BİBER"], "Domates": ["DOMATES"], "Salatalık": ["HIYAR"], "Patlıcan": ["PATLICAN"], "Kabak": ["KABAK"]}
SINIF = {"1": "zararsız", "2": "az zararlı", "3": "orta zararlı", "4": "zararlı"}

# tek madde -> {yararlı: (sınıf, hafta, kaynak)} ; karışım kayıtları ayrı
tek, karisim = defaultdict(dict), defaultdict(dict)
for r in csv.DictReader(open(HERE / "agrobio_es_yararli.csv", encoding="utf-8")):
    c = comps(r["etkili_madde"])
    hedef = tek[c[0]] if len(c) == 1 else karisim[c]
    for y in YARARLI:
        k = r[f"{y}_kategori"]
        if k and y not in hedef:
            hedef[y] = (int(k), r[f"{y}_kalicilik_hafta"], "A")
# Ek kaynaklar: arastirma_yararli.csv (repoda) + arastirma_yararli_koppert.csv (varsa; repoya eklenmez).
# Aynı madde+yararlı için birden çok değer varsa kötü (yüksek) sınıf alınır. Agrobio değeri varsa o kalır.
ek = {}
for fn in ["arastirma_yararli.csv", "arastirma_yararli_koppert.csv"]:
    f = HERE / fn
    if not f.exists():
        continue
    for r in csv.DictReader(open(f, encoding="utf-8")):
        if not r["sinif"]:
            continue
        k = (comps(r["etkili_madde"]), r["yararli"])
        s_, h_ = int(r["sinif"]), r["kalicilik_hafta"]
        if k not in ek or s_ > ek[k][0]:
            ek[k] = (s_, h_ or (ek[k][1] if k in ek else ""))
        elif h_ and (not ek[k][1] or int(h_) > int(ek[k][1])):
            ek[k] = (ek[k][0], h_)
for (c, y), (s_, h_) in ek.items():
    hedef = tek[c[0]] if len(c) == 1 else karisim[c]  # karışım satırı tek maddeye yazılmaz
    if y not in hedef:
        hedef[y] = (s_, h_, "K")


def etki(c, y):
    if c in karisim and y in karisim[c]:
        return karisim[c][y], "dogrudan"
    if len(c) == 1:
        return tek[c[0]].get(y), "dogrudan"
    parts = [tek[x].get(y) for x in c]
    if all(parts):  # karışımda en kötü bileşen esas
        s = max(p[0] for p in parts)
        h = max(int(p[1] or 0) for p in parts)
        return (s, str(h) if h else "0", "".join(sorted({p[2] for p in parts}))), "bilesenlerden"
    return None, "bilgi_yok"


out, ozet, eksik = [], Counter(), Counter()
for r in csv.DictReader(open(HERE.parent / "veri/bku_urun_bitki.csv", encoding="utf-8-sig")):
    grup = next((g for g, ons in GRUPLAR.items() if any(r["bitki"].startswith(o) for o in ons)), None)
    if not grup:
        continue
    if tur(r["etkili_madde"]) not in KAPSAM:
        continue
    c = comps(r["etkili_madde"])
    if any(t == "yasakli" for t, _ in yasak_durum(c)):
        continue
    for y, ad in YARARLI.items():
        e, sev = etki(c, y)
        row = {"ruhsat_id": r["ruhsat_id"], "ticari_urun": r["ticari_urun"], "etkili_madde": r["etkili_madde"],
               "grup": grup, "bitki": r["bitki"], "yararli_tur": ad, "zarar_sinifi": "", "zarar": "", "bekleme_gun": "",
               "eslesme": sev, "uyari": ""}
        if e:
            s, h, _ = e
            row["zarar_sinifi"], row["zarar"] = s, SINIF[str(s)]
            row["bekleme_gun"] = str(int(h) * 7) if h not in ("", None) else ""
            if s >= 3:
                row["uyari"] = "Bu yararlı böcek salınmış serada önerilmez."
        else:
            row["uyari"] = "Yararlı böceğe etkisi bilgisi bulunamadı."
            eksik[r["etkili_madde"]] += 1
        ozet[(grup, ad, row["zarar"] or "bilgi yok")] += 1
        out.append(row)

with open(HERE / "sebze_yararli.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(out[0]))
    w.writeheader(); w.writerows(out)
urunler = {(o["ruhsat_id"], o["bitki"]) for o in out}
bilgili = {(o["ruhsat_id"], o["bitki"]) for o in out if o["zarar"]}
oz = {"urun_bitki": len(urunler), "en_az_bir_bilgili": len(bilgili),
      "dagilim": {f"{g} | {a} | {b}": n for (g, a, b), n in sorted(ozet.items())},
      "eksik_madde_sayisi": len({key(m) for m in eksik})}
json.dump(oz, open(HERE / "sebze_yararli_ozet.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(oz, ensure_ascii=False, indent=1))
em = Counter()
for m, n in eksik.items():
    for x in comps(m):
        if not any(tek[x].get(y) for y in YARARLI):
            em[x] += n
print("Hiç bilgisi olmayan maddeler (satır sayısı):")
for m, n in em.most_common(): print(f"  {m}: {n}")
