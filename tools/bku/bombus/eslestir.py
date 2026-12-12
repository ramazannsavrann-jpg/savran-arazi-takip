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
    "uzeri8cfug": "",                     # REMEDİER: sayı bilgisi "+" ile ayrılmış, madde değil
    "fosetyl": "fosetylal",
    "myclobutanyl": "myclobutanil",
    "formetanatehydrochloride": "formetanate",
    "pyrethrins": "pyrethrin",
    "malation": "malathion",
    "polyoxinb": "polyoxin",
    "copperhydroxide": "bakirhidroksit",
    "cuprousoxide": "bakiroksit",
    "wettablesulfur": "kukurt",               # PREVICUR ENERGY: Agrobio'da "Propamocarb + Fosetyl-Al"
    "indoxacarbmethyl": "indoxacarb",     # ARREZO: BKÜ'de "Indoxacarb methyl" yazılmış
    "bakirtuzlariyagverosinasitleri": "bakirtuzlariyagverosinasitleri",
    "emamectinbenzoate": "emamectinbenzoate",
    "lambdacyhalothrin": "lambdacyhalothrin",
    "reynoutriasppekstrakti": "reynoutriaspp",
    "iminoctadinetris": "iminoctadine",
    "trichodermaharzianumrifairkkrlag2400milyonsporgr": "trichodermaharzianum",
}

CONC = re.compile(r"^\s*(\*\s*)?%?\s*[\d.,]+\s*(x\s*10\s*(uzeri)?\s*\d+)?\s*(%|g/l|g/kg|gr/lt|gr/l|g|ml/l|mg/l|mg|cfu/ml|cfu/g|kob/ml|kob/g|iu/mg|clu/mg|dbm/mg)?\s*", re.I)


# Biyolojiklerde ırk/sayı bilgisi atılır, tür adına indirgenir
BIO = ["paecilomyceslilacinus", "paecilomycesfumosoroseus", "bacillusthuringiensis", "bacillusthuringgiensis",
       "bacillusamyloliquefaciens", "bacillussubtilis", "beauveriabassiana", "pythiumoligandrum", "pseudomonasfluorescens",
       "burkholderiarinojensis", "trichodermaharzianum", "trichodermaaspellerum", "trichodermaasperellum", "gliocladiumvirens", "liocladiumvirens"]


def key(name: str) -> str:
    n = re.sub(r"\(.*?\)", "", name)
    n = CONC.sub("", n)
    k = fold(n)
    for b in BIO:
        if b in k:
            k = {"bacillusthuringgiensis": "bacillusthuringiensis", "liocladiumvirens": "gliocladiumvirens",
                 "trichodermaaspellerum": "trichodermaasperellum"}.get(b, b)
            break
    return SYN.get(k, k)


def comps(am: str):
    return tuple(sorted({key(p) for p in re.split(r"\s*\+\s*", am) if key(p)}))


# Kaynakları oku. Öncelik: Agrobio Türkiye broşürü > Agrobio İspanya veri tabanı (agrobio.es) > Agropol > Araştırma (Koppert One).
ORDER = ["Agrobio", "Agrobio_ES", "Agropol", "Arastirma"]
single = {k: defaultdict(list) for k in ORDER}   # madde -> [(kaynak, gun, kategori, not)]
combo = {k: defaultdict(list) for k in ORDER}    # (madde, ...) -> [...]


KAT_ES = {"->": "→", "^": "o", "x": "x", "0": "uyumlu", "O": "uyumlu"}


def load(src, fname, daycol, katcol=None, notcol=None, katmap=None, gunsuz=False):
    f = HERE / fname
    if not f.exists():
        return
    for row in csv.DictReader(open(f, encoding="utf-8")):
        kat = row.get(katcol, "") if katcol else ""
        if katmap:
            kat = katmap.get(kat, "")
        if not row.get(daycol) and not (gunsuz and kat):
            continue
        c = comps(row["etkili_madde"])
        t = single[src][c[0]] if len(c) == 1 else combo[src][c]
        t.append((src, float(row[daycol]) if row.get(daycol) else None, kat, row.get(notcol, "") if notcol else ""))


load("Agrobio", "agrobio.csv", "kovan_bekleme_gun", "kategori", "ticari_isim")
load("Agrobio_ES", "agrobio_es.csv", "bombus_bekleme_gun", "isaret", "not", katmap=KAT_ES, gunsuz=True)
load("Agropol", "agropol.csv", "ari_bekleme_gun")
load("Arastirma", "arastirma.csv", "bombus_bekleme_gun", "kategori", "kaynak", gunsuz=True)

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
    return "Hastalık/zararlı ilacı"


# Bakanlık yasaklı aktif madde listesi (2026_yili_yasakli_aktif_maddeler.xlsx) ile ruhsatlı ürünlerde eşleşenler
YASAK = {}
for row in csv.DictReader(open(HERE / "yasakli.csv", encoding="utf-8")):
    YASAK[key(row["etkili_madde"])] = row
BUGUN = "2026-12-12"


def yasak_durum(c):
    notlar = []
    for x in c:
        for k, row in YASAK.items():
            if x == k or x.startswith(k):
                if row["durum"] == "sona_erecek" and row["kullanim_sonu"] > BUGUN:
                    notlar.append(("sona_erecek", f"{row['etkili_madde']}: kullanım {row['kullanim_sonu']} tarihinde sona erecek"))
                elif row["durum"] == "celiskili":
                    notlar.append(("kontrol", row["not"]))
                else:
                    notlar.append(("yasakli", f"{row['etkili_madde']}: kullanımı {row['kullanim_sonu']} tarihinde sona erdi"))
    return notlar


def ilk_gunlu(d, k):
    """Öncelik sırasına göre gün değeri olan ilk kaynağı döndürür; hiçbirinde gün yoksa ilk talimatı."""
    yedek = None
    for src in ORDER:
        if k in d[src]:
            if any(v[1] is not None for v in d[src][k]):
                return d[src][k]
            yedek = yedek or d[src][k]
    return yedek


def tek(x):
    return ilk_gunlu(single, x)


def bilgi(c):
    cv = ilk_gunlu(combo, c)
    if cv:
        return "dogrudan", cv, []
    if len(c) == 1 and tek(c[0]):
        return "dogrudan", tek(c[0]), []
    found = {x: tek(x) for x in c}
    eksik = [x for x in c if not found[x]]
    if not eksik:
        return "bilesenlerden", [v for x in c for v in found[x]], []
    dol = {}
    for x in eksik:
        for src in ORDER:
            vs = [v for k2, v2 in combo[src].items() if x in k2 for v in v2]
            if vs:
                dol[x] = vs
                break
    if all(x in dol for x in eksik):
        return "dolayli_karisimdan", [v for x in c if found[x] for v in found[x]] + [v for x in eksik for v in dol[x]], eksik
    return "bilgi_yok", [], [x for x in eksik if x not in dol]


KAPSAM = ("Hastalık/zararlı ilacı", "Biyolojik")
RISKLI = {"sulfoxaflor", "gammacyhalothrin"}  # arılar için riskli bilinen gruplar (sulfoximine, piretroit)


def uyari(sev, kat, c):
    u = []
    if sev in ("bilgi_yok", "sadece_talimat_gun_yok"):
        u.append("Bu ürün için bombus bekleme süresi bilgisi bulunamadı. Uygulamadan önce bombus tedarikçinize danışın.")
    if RISKLI & set(c):
        u.append("Arılar için riskli bilinen madde grubu; bombuslu serada önerilmez.")
    if kat == "x":
        u.append("Tozlaşma (bombus kovanı serada) süresince kullanılmaz.")
    return " ".join(u)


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
        gun = max((v[1] for v in vals if v[1] is not None), default=None)
        if vals and gun is None:
            sev = "sadece_talimat_gun_yok"
        kats = {v[2] for v in vals if v[2]}
        kat = "x" if "x" in kats else ("→" if "→" in kats else ("o" if "o" in kats else ("orta_zararli" if "orta_zararli" in kats else ("uyumlu" if "uyumlu" in kats else ""))))
        yd = yasak_durum(c)
        if any(d == "yasakli" for d, _ in yd):
            continue  # ülkede kullanımı sona ermiş madde içeren ürün listeden çıkarılır
        out.append({
            "ruhsat_id": rid,
            "ticari_urun": u["ticari_urun"],
            "etkili_madde": u["etkili_madde"],
            "domates_kayitlari": " | ".join(sorted(u["bitkiler"])),
            "tur": tur(u["etkili_madde"]),
            "eslesme": sev,
            "bombus_bekleme_gun": (int(gun) if gun is not None and gun == int(gun) else gun),
            "kategori": kat,
            "kaynak": ", ".join(sorted({v[0] for v in vals}, key=ORDER.index)),
            "kaynak_ayrinti": "; ".join(sorted({(f"{v[0]}: {v[1]:g} gün" if v[1] is not None else f"{v[0]}: gün yok") + (f" ({v[3]})" if v[0] in ("Arastirma", "Agrobio_ES") and v[3] else "") for v in vals})),
            "bilgisi_olmayan_bilesen": ", ".join(eksik),
            "yasak_durumu": "; ".join(t for _, t in yd),
            "uyari": uyari(sev, kat, c) if tur(u["etkili_madde"]) in KAPSAM else "",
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
        "kapsam_ici_urun": sum(1 for o in out if o["tur"] in KAPSAM),
        "kapsam_ici_eslesme": Counter(o["eslesme"] for o in out if o["tur"] in KAPSAM),
        "kapsam_disi_tur": Counter(o["tur"] for o in out if o["tur"] not in KAPSAM),
        "bilgi_yok_madde": Counter(m for o in out if o["eslesme"] == "bilgi_yok" and o["tur"] in KAPSAM for m in o["bilgisi_olmayan_bilesen"].split(", ")),
    }
    json.dump(oz, open(HERE / "domates_bombus_ozet.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps(oz, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
