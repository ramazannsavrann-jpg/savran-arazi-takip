"""Biber, domates, salatalık, patlıcan, kabak: yararlı böcek salındıktan sonra sezon içinde hangi ilaç sıkılabilir?
Girdi: sebze_yararli.csv (eslestir_sebze.py çıktısı). Çıktı: sebze_sezon.csv + sebze_sezon_ozet.json
Kural: sınıf 1 → Sıkılabilir; 2 → Dikkatli (az zararlı); 3–4 → Sıkılmaz; bilgi yok → Bilgi yok.
Genel: domateste Nesidiocoris, diğerlerinde Orius + Swirskii: ikisinden kötü olan; biri bilinmiyorsa bilinen + 'eksik' notu."""
import csv, json
from collections import Counter, OrderedDict
from pathlib import Path
HERE = Path(__file__).parent
TURLER = ["Orius laevigatus", "Amblyseius swirskii", "Aphidius colemani", "Phytoseiulus persimilis", "Nesidiocoris tenuis"]
KISA = {"Orius laevigatus": "orius", "Amblyseius swirskii": "swirskii", "Aphidius colemani": "aphidius",
        "Phytoseiulus persimilis": "persimilis", "Nesidiocoris tenuis": "nesidiocoris"}
DURUM = {1: "Sıkılabilir", 2: "Dikkatli", 3: "Sıkılmaz", 4: "Sıkılmaz"}
# Genel sütun: o bitkide en çok salınan yararlılar (domateste Nesidiocoris; diğerlerinde Orius + Swirskii)
ANA = {"Biber": ("orius", "swirskii"), "Salatalık": ("orius", "swirskii"), "Patlıcan": ("orius", "swirskii"),
       "Kabak": ("orius", "swirskii"), "Domates": ("nesidiocoris",)}
SIRA = {"Sıkılabilir": 0, "Dikkatli": 1, "Sıkılmaz": 2}

# Şimdilik yalnız biber (Kumluca'da yararlı böcek sadece bibere salınıyor). Diğerleri için bu kümeye ekleyin.
GOSTER = {"Biber"}
urun = OrderedDict()
for r in csv.DictReader(open(HERE / "sebze_yararli.csv", encoding="utf-8")):
    if r["grup"] not in GOSTER:
        continue
    k = (r["ruhsat_id"], r["bitki"])
    u = urun.setdefault(k, {"ruhsat_id": r["ruhsat_id"], "ticari_urun": r["ticari_urun"],
                            "etkili_madde": r["etkili_madde"], "grup": r["grup"], "bitki": r["bitki"]})
    s = KISA[r["yararli_tur"]]
    u[s] = DURUM[int(r["zarar_sinifi"])] if r["zarar_sinifi"] else "Bilgi yok"
    u[s + "_bekleme_gun"] = r["bekleme_gun"] if u[s] == "Sıkılmaz" else ""

oz = Counter()
for u in urun.values():
    ana = ANA[u["grup"]]
    bil = [u[x] for x in ana if u[x] != "Bilgi yok"]
    if not bil:
        g, n = "Bilgi yok", ""
    else:
        g = max(bil, key=SIRA.get)
        n = "" if len(bil) == len(ana) else "Tek türün bilgisi var"
    u["genel"], u["genel_turler"], u["genel_not"] = g, " + ".join(ana), n
    oz[(u["grup"], g)] += 1
cols = ["ruhsat_id", "ticari_urun", "etkili_madde", "grup", "bitki", "genel", "genel_turler", "genel_not"]
for t in TURLER:
    cols += [KISA[t], KISA[t] + "_bekleme_gun"]
with open(HERE / "biber_sezon.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows(urun.values())
gruplar = sorted({u["grup"] for u in urun.values()})
out = {"urun_bitki": len(urun),
       "genel": {g: {d: oz[(g, d)] for d in ("Sıkılabilir", "Dikkatli", "Sıkılmaz", "Bilgi yok")} for g in gruplar},
       "kayit_sayisi": dict(Counter(u["grup"] for u in urun.values()))}
json.dump(out, open(HERE / "biber_sezon_ozet.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
