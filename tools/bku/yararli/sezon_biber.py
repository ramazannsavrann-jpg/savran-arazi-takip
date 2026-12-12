"""Yararlı böcek salındıktan sonra sezon içinde hangi ilaç sıkılabilir?
Girdi: biber_yararli.csv (eslestir_biber.py çıktısı). Çıktı: biber_sezon.csv + biber_sezon_ozet.json
Kural: sınıf 1 → Sıkılabilir; 2 → Dikkatli (az zararlı); 3–4 → Sıkılmaz; bilgi yok → Bilgi yok.
Genel (biber serası, Orius + Swirskii): ikisinden kötü olan; biri bilinmiyorsa bilinen + 'eksik' notu."""
import csv, json
from collections import Counter, OrderedDict
from pathlib import Path
HERE = Path(__file__).parent
TURLER = ["Orius laevigatus", "Amblyseius swirskii", "Aphidius colemani", "Phytoseiulus persimilis", "Nesidiocoris tenuis"]
KISA = {"Orius laevigatus": "orius", "Amblyseius swirskii": "swirskii", "Aphidius colemani": "aphidius",
        "Phytoseiulus persimilis": "persimilis", "Nesidiocoris tenuis": "nesidiocoris"}
DURUM = {1: "Sıkılabilir", 2: "Dikkatli", 3: "Sıkılmaz", 4: "Sıkılmaz"}
SIRA = {"Sıkılabilir": 0, "Dikkatli": 1, "Sıkılmaz": 2}

urun = OrderedDict()
for r in csv.DictReader(open(HERE / "biber_yararli.csv", encoding="utf-8")):
    k = (r["ruhsat_id"], r["bitki"])
    u = urun.setdefault(k, {"ruhsat_id": r["ruhsat_id"], "ticari_urun": r["ticari_urun"],
                            "etkili_madde": r["etkili_madde"], "bitki": r["bitki"]})
    s = KISA[r["yararli_tur"]]
    u[s] = DURUM[int(r["zarar_sinifi"])] if r["zarar_sinifi"] else "Bilgi yok"
    u[s + "_bekleme_gun"] = r["bekleme_gun"] if u[s] == "Sıkılmaz" else ""

oz = Counter()
for u in urun.values():
    bil = [u[x] for x in ("orius", "swirskii") if u[x] != "Bilgi yok"]
    if not bil:
        g, n = "Bilgi yok", ""
    else:
        g = max(bil, key=SIRA.get)
        n = "" if len(bil) == 2 else "Tek türün bilgisi var"
    u["genel_biber_serasi"], u["genel_not"] = g, n
    oz[g] += 1
cols = ["ruhsat_id", "ticari_urun", "etkili_madde", "bitki", "genel_biber_serasi", "genel_not"]
for t in TURLER:
    cols += [KISA[t], KISA[t] + "_bekleme_gun"]
with open(HERE / "biber_sezon.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows(urun.values())
per = {KISA[t]: dict(Counter(u[KISA[t]] for u in urun.values())) for t in TURLER}
out = {"urun_bitki": len(urun), "genel_orius_swirskii": dict(oz), "ture_gore": per}
json.dump(out, open(HERE / "biber_sezon_ozet.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
