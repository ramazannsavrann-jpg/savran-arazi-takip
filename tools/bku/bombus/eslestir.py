"""Domates ruhsatlı ürünleri ile bombus bekleme sürelerini (Agrobio + Agropol) etkili madde üzerinden eşleştirir.

Kullanım: python eslestir.py ../veri/bku_urun_bitki.json  -> domates_bombus.csv, domates_bombus_ozet.json
Eşleşme seviyeleri:
  dolayli_karisimdan : bir bileşen kaynakta sadece başka bir karışımın içinde geçiyor (kontrol edilmeli)
  dogrudan      : ürünün etkili madde(ler)i kaynakta birebir (tek madde ya da aynı karışım) var
  bilesenlerden : karışımın her bileşeni kaynakta tek madde olarak var -> en uzun süre alınır
  bilgi_yok     : en az bir bileşen için hiçbir kaynakta tek madde kaydı yok
İki kaynak farklı süre veriyorsa en uzunu alınır, ikisi de yazılır. Tahmin yapılmaz.
"""
import csv
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).parent


def fold(s: str) -> str:
    s = s.replace("ı", "i").replace("İ", "i")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", s)


# Eş anlamlılar / yazım farkları -> ortak anahtar
SYN = {
    "dimethomorp": "dimethomorph",
    "hymexazol": "hymexazole",
    "kukurt": "kukurt", "sulfur": "kukurt",
    "alphacypermethrin": "alphacypermethrin",
    "zetacypermethrin": "zetacypermethrin",
    "betacyfluthrin": "betacyfluthrin",
    "primiphosmethyl": "pirimiphosmethyl",
    "primicarb": "pirimicarb",
    "propamocarbhydrochloride": "propamocarb",
    "copperoxychloride": "bakiroksiklorid",
    "copperoxychoride": "bakiroksiklorid",
    "copper": "bakir",
    "metalikbakiraesdegerbakiroksiklorid": "bakiroksiklorid",
    "metalikbakiraesdegerbakirhidroksit": "bakirhidroksit",
    "metalikbakiraesdegerbakirsulfat": "bakirsulfatpentahidrat",
    "metalikbakiraesdegerbazikbakirsulfat": "bazikbakirsulfat",
    "metalikbakiraesdegertribazikbakirsulfat": "bazikbakirsulfat",
    "metalikbakiraesdegerbordobulamaci": "bakirkalsiyumsulfat",
    "metalikbakiraesdegeryagverosinasitlerininbakirtuzlari": "bakirtuzlariyagverosinasitleri",
    "metalikbakiraesdegerbakirkalsiyumoksiklorid": "bakiroksiklorid",
    "8hydroxyquinolinesulphate": "hydroxyquinolinesulphate",
    "azadirachtina": "azadirachtin",
    "fosetyl": "fosetylal",               # PREVICUR ENERGY: Agrobio'da "Propamocarb + Fosetyl-Al"
    "indoxacarbmethyl": "indoxacarb",     # ARREZO: BKÜ'de "Indoxacarb methyl" yazılmış
    "bakirtuzlariyagverosinasitleri": "bakirtuzlariyagverosinasitleri",
    "emamectinbenzoate": "emamectinbenzoate",
    "lambdacyhalothrin": "lambdacyhalothrin",
    "reynoutriasppekstrakti": "reynoutriaspp",
    "iminoctadinetris": "iminoctadine",
    "trichodermaharzianumrifairkkrlag2400milyonsporgr": "trichodermaharzianum",
}

CONC = re.compile(r"^\s*(\*\s*)?%?\s*[\d.,]+\s*(x\s*10\s*(uzeri)?\s*\d+)?\s*(%|g/l|g/kg|gr/lt|gr/l|g|ml/l|mg/l|mg|cfu/ml|cfu/g|kob/ml|kob/g|iu/mg|clu/mg|dbm/mg)?\s*", re.I)


def key(name: str) -> str:
    n = re.sub(r"\(.*?\)", "", name)
    n = CONC.sub("", n)
    k = fold(n)
    return SYN.get(k, k)


def comps(am: str):
    return tuple(sorted({key(p) for p in re.split(r"\s*\+\s*", am) if key(p)}))


# Kaynakları oku
src_single = defaultdict(list)   # madde -> [(kaynak, gun, kategori, ticari)]
src_combo = defaultdict(list)    # (madde, madde...) -> [...]
for row in csv.DictReader(open(HERE / "agrobio.csv", encoding="utf-8")):
    c = comps(row["etkili_madde"])
    target = src_single[c[0]] if len(c) == 1 else src_combo[c]
    target.append(("Agrobio", float(row["kovan_bekleme_gun"]), row["kategori"], row["ticari_isim"]))
for row in csv.DictReader(open(HERE / "agropol.csv", encoding="utf-8")):
    c = comps(row["etkili_madde"])
    target = src_single[c[0]] if len(c) == 1 else src_combo[c]
    target.append(("Agropol", float(row["ari_bekleme_gun"]), "", ""))

# Bombusla ilgisi olmayan / püskürtülmeyen gruplar (bilgi yok ama ayrı raporlanır)
def tur(am: str) -> str:
    a = fold(am)
    if any(w in a for w in ["tetradeca", "feromon", "tuzak", "dispenser"]):
        return "Feromon/tuzak"
    if any(w in a for w in ["bacillus", "trichoderma", "beauveria", "paecilomyces", "pythium", "pseudomonas", "burkholderia", "gliocladium", "liocladium"]):
        return "Biyolojik"
    if any(w in a for w in ["naphth", "nitrophenol", "nitroguaiacol", "gibberell", "ethephon", "chlormequat", "paclobutrazol", "indol3ylbutyric", "acetamide", "aceticacid"]):
        return "Bitki gelişim düzenleyici"
    if any(w in a for w in ["metamsodium", "metampotassium", "dazomet", "dimethyldisulfide", "allylisothiocyanate", "fosfin", "ethandinitril"]):
        return "Toprak fumiganti"
    if any(w in a for w in ["pendimethalin", "metribuzin", "clethodim", "rimsulfuron", "metolachlor", "quizalofop", "fluazifop", "haloxyfop", "cycloxydim", "bifenox", "prosulfocarb", "propaquizafop", "benoxacor"]):
        return "Herbisit"
    return "Fungisit/İnsektisit/Akarisit/diğer"


def bilgi(c):
    if c in src_combo:
        return "dogrudan", src_combo[c], []
    if len(c) == 1 and c[0] in src_single:
        return "dogrudan", src_single[c[0]], []
    eksik = [x for x in c if x not in src_single]
    if not eksik:
        allv = [v for x in c for v in src_single[x]]
        return "bilesenlerden", allv, []
    # Eksik bileşen kaynakta sadece karışım içinde geçiyorsa: dolaylı (tek başına süresi bilinmiyor)
    dol = {x: [v for k2, vs in src_combo.items() if x in k2 for v in vs] for x in eksik}
    if all(dol[x] for x in eksik):
        allv = [v for x in c if x in src_single for v in src_single[x]] + [v for x in eksik for v in dol[x]]
        return "dolayli_karisimdan", allv, eksik
    return "bilgi_yok", [], [x for x in eksik if not dol[x]]


def main():
    rows = json.load(open(sys.argv[1], encoding="utf-8"))
    dom = [r for r in rows if r["bitki"].upper().startswith("DOMATES")]
    urun = {}
    for r in dom:
        u = urun.setdefault(r["ruhsat_id"], {"ticari_urun": r["ticari_urun"], "etkili_madde": r["etkili_madde"], "bitkiler": set()})
        u["bitkiler"].add(r["bitki"])
    out = []
    for rid, u in sorted(urun.items(), key=lambda x: x[1]["ticari_urun"]):
        c = comps(u["etkili_madde"])
        sev, vals, eksik = bilgi(c)
        gun = max((v[1] for v in vals), default=None)
        kat = "x" if any(v[2] == "x" for v in vals) else ("→" if any(v[2] == "→" for v in vals) else ("o" if vals and all(v[2] == "o" for v in vals if v[0] == "Agrobio") and any(v[0] == "Agrobio" for v in vals) else ""))
        out.append({
            "ruhsat_id": rid,
            "ticari_urun": u["ticari_urun"],
            "etkili_madde": u["etkili_madde"],
            "domates_kayitlari": " | ".join(sorted(u["bitkiler"])),
            "tur": tur(u["etkili_madde"]),
            "eslesme": sev,
            "bombus_bekleme_gun": (int(gun) if gun is not None and gun == int(gun) else gun),
            "agrobio_kategori": kat,
            "kaynaklar": "; ".join(sorted({f"{v[0]}: {v[1]:g} gün" for v in vals})),
            "bilgisi_olmayan_bilesen": ", ".join(eksik),
        })
    keys = list(out[0])
    with open(HERE / "domates_bombus.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader()
        w.writerows(out)
    from collections import Counter
    oz = {
        "domates_urun": len(out),
        "eslesme": Counter(o["eslesme"] for o in out),
        "bilgi_yok_tur": Counter(o["tur"] for o in out if o["eslesme"] == "bilgi_yok"),
        "bilgi_yok_madde": Counter(m for o in out if o["eslesme"] == "bilgi_yok" and o["tur"] == "Fungisit/İnsektisit/Akarisit/diğer" for m in o["bilgisi_olmayan_bilesen"].split(", ")),
    }
    json.dump(oz, open(HERE / "domates_bombus_ozet.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps(oz, ensure_ascii=False, indent=1))


main()
