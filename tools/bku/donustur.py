"""Tarayıcıda çekilen BKÜ ham verisini (bku_ham.json) temiz CSV/JSON'a çevirir.

Girdi: {"list": [[id, ad, etkili_madde, ruhsat_durum], ...],
        "products": {"<id>": {"n": int, "r": [[bitki, hasat_ham, tavsiye_durumu], ...]}},
        "fail": [[id, hata], ...], "cekim_tarihi": "..."}
Çıktı: bku_urun_bitki.csv / .json  (ticari_urun, etkili_madde, bitki, hasat_suresi_gun)
       + rapor.json
Kurallar: aynı ürün+bitkide tek süre → tek satır (zararlı boş).
Zararlıya göre farklı süre → her süre için ayrı satır, ilgili zararlılar yazılır.
Bakanlık süre yazmamışsa ("-" / boş) → süre boş, not düşülür (tahmin yok).
"""
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

src = Path(sys.argv[1])
out = Path(sys.argv[2]) if len(sys.argv) > 2 else src.parent
d = json.loads(src.read_text("utf-8"))

NUM = re.compile(r"^\s*(\d+)\s*(gün|gun)?\s*\.?\s*$", re.I)


def parse(v: str):
    m = NUM.match(v or "")
    return int(m.group(1)) if m else None


def kind(v: str):
    v = (v or "").strip()
    n = parse(v)
    if n is not None:
        return ("n", n)
    if re.sub(r"[\s\-–—.]", "", v) == "":
        return ("b", None)
    return ("t", re.sub(r"\s+", " ", v))


names = {str(a[0]): a for a in d["list"]}
rows, report = [], Counter()
unparsed = Counter()


def add(pid, meta, bitki, gun, ham, zararli, not_):
    rows.append({
        "ruhsat_id": int(pid),
        "ticari_urun": re.sub(r"\s+", " ", meta[1]).strip(),
        "etkili_madde": re.sub(r"\s+", " ", meta[2] or "").strip(),
        "bitki": re.sub(r"\s+", " ", bitki).strip(),
        "zararli": zararli,
        "hasat_suresi_gun": gun,
        "hasat_suresi_ham": ham,
        "not": not_,
    })


for pid, p in d["products"].items():
    meta = names.get(pid)
    if not meta:
        report["listede_olmayan_urun"] += 1
        continue
    v2 = p.get("v") == 2
    by_crop = {}
    for r in p["r"]:
        bitki, zararli, ham = (r[0], r[1], r[2]) if v2 else (r[0], "", r[1])
        if not bitki:
            report["bitkisiz_satir"] += 1
            continue
        by_crop.setdefault(bitki, []).append((zararli.strip(), ham.strip()))
    if not by_crop:
        report["tavsiyesi_olmayan_urun"] += 1
    for bitki, vals in by_crop.items():
        # Her degerin turu: sayi (gun), bos ("-", "--", ""), metin ("4 ay", "45-50 gun"...)
        groups = {}
        for z, h in vals:
            k = kind(h)
            if k[0] == "t":
                unparsed[h] += 1
            groups.setdefault(k, set()).add(z or "?")
        nums = [k[1] for k in groups if k[0] == "n"]
        if len(groups) == 1:
            k = next(iter(groups))
            if k[0] == "n":
                add(pid, meta, bitki, k[1], str(k[1]), "", "")
            elif k[0] == "b":
                report["sure_yok_bakanlik_yazmamis"] += 1
                add(pid, meta, bitki, None, "", "", "Bakanlik kaydinda sure yok")
            else:
                report["sure_metin"] += 1
                add(pid, meta, bitki, None, k[1], "", "Sure metin olarak yazilmis, kontrol edin")
        else:
            report["zararliya_gore_farkli_sure"] += 1
            en_uzun = (" (en uzun: %d gun)" % max(nums)) if nums else ""
            for k, zs in sorted(groups.items(), key=lambda x: (x[0][0] != "n", x[0][1] if x[0][0] == "n" else 0, str(x[0][1]))):
                if k[0] == "n":
                    g, ham, ek = k[1], str(k[1]), ""
                elif k[0] == "b":
                    g, ham, ek = None, "", "; bu zararlida Bakanlik sure yazmamis"
                else:
                    g, ham, ek = None, k[1], "; sure metin, kontrol edin"
                    report["sure_metin"] += 1
                add(pid, meta, bitki, g, ham, ", ".join(sorted(zs)), "Zararliya gore farkli sure" + en_uzun + ek)

rows.sort(key=lambda r: (r["ticari_urun"], r["bitki"]))

# Ayrıntılı tablo: her ürün + bitki + zararlı/hastalık için ayrı satır (doz yok)
detay = []
for pid, p in d["products"].items():
    meta = names.get(pid)
    if not meta:
        continue
    for r in p["r"]:
        if p.get("v") != 2 or not r[0]:
            continue
        detay.append({
            "ruhsat_id": int(pid),
            "ticari_urun": re.sub(r"\s+", " ", meta[1]).strip(),
            "etkili_madde": re.sub(r"\s+", " ", meta[2] or "").strip(),
            "bitki": re.sub(r"\s+", " ", r[0]).strip(),
            "zararli_hastalik": re.sub(r"\s+", " ", r[1]).strip(),
            "hasat_suresi_gun": parse(r[2]),
            "hasat_suresi_ham": r[2],
            "not": {"n": "", "b": "Bakanlik kaydinda sure yok", "t": "Sure metin olarak yazilmis, kontrol edin"}[kind(r[2])[0]],
        })
detay.sort(key=lambda r: (r["ticari_urun"], r["bitki"], r["zararli_hastalik"]))
with open(out / "bku_urun_bitki_zararli.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=list(detay[0]) if detay else ["ruhsat_id"])
    w.writeheader()
    w.writerows(detay)
(out / "bku_urun_bitki_zararli.json").write_text(json.dumps(detay, ensure_ascii=False, indent=1), "utf-8")
report["ayrintili_satir"] = len(detay)
report["zararlisiz_eski_urun"] = sum(1 for p in d["products"].values() if p.get("v") != 2)
keys = ["ruhsat_id", "ticari_urun", "etkili_madde", "bitki", "zararli", "hasat_suresi_gun", "hasat_suresi_ham", "not"]
dup = Counter((r["ruhsat_id"], r["bitki"], r["zararli"], r["hasat_suresi_gun"]) for r in rows)
(out / "bku_urun_bitki.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), "utf-8")
with open(out / "bku_urun_bitki.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=keys)
    w.writeheader()
    w.writerows(rows)
rep = {
    "cekim_tarihi": d.get("cekim_tarihi"),
    "listedeki_urun": len(d["list"]),
    "cekilen_urun": len(d["products"]),
    "basarisiz_urun": len(d.get("fail", [])),
    "urun_bitki_kaydi": len(rows),
    "sure_dolu": sum(1 for r in rows if r["hasat_suresi_gun"] is not None),
    "tekrar_eden_urun_bitki": sum(1 for v in dup.values() if v > 1),
    **report,
    "sayiya_cevrilemeyen_ornekler": unparsed.most_common(40),
    "basarisizlar": d.get("fail", [])[:200],
}
(out / "rapor.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1), "utf-8")
print(json.dumps({k: v for k, v in rep.items() if k not in ("basarisizlar",)}, ensure_ascii=False, indent=1))
