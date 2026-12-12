"""Tarayıcıda çekilen BKÜ ham verisini (bku_ham.json) temiz CSV/JSON'a çevirir.

Girdi: {"list": [[id, ad, etkili_madde, ruhsat_durum], ...],
        "products": {"<id>": {"n": int, "r": [[bitki, hasat_ham, tavsiye_durumu], ...]}},
        "fail": [[id, hata], ...], "cekim_tarihi": "..."}
Çıktı: bku_urun_bitki.csv / .json  (ticari_urun, etkili_madde, bitki, hasat_suresi_gun)
       + rapor.json
Kurallar: hasat süresi sayıya çevrilemiyorsa boş; aynı ürün+bitkide farklı süre → boş + 'celiskili'.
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


names = {str(a[0]): a for a in d["list"]}
rows, report = [], Counter()
unparsed = Counter()
for pid, p in d["products"].items():
    meta = names.get(pid)
    if not meta:
        report["listede_olmayan_urun"] += 1
        continue
    by_crop = {}
    for bitki, ham, durum in p["r"]:
        if not bitki:
            report["bitkisiz_satir"] += 1
            continue
        by_crop.setdefault(bitki, []).append((ham, durum))
    if not by_crop:
        report["tavsiyesi_olmayan_urun"] += 1
    for bitki, vals in by_crop.items():
        nums = {parse(h) for h, _ in vals}
        hams = sorted({h for h, _ in vals})
        for h in hams:
            if h and parse(h) is None and h != "-":
                unparsed[h] += 1
        clean = {n for n in nums if n is not None}
        has_blank = None in nums
        if len(clean) == 1 and not has_blank:
            gun, not_ = clean.pop(), ""
        elif len(clean) > 1:
            gun, not_ = None, "celiskili"
            report["celiskili"] += 1
        elif len(clean) == 1 and has_blank:
            gun, not_ = None, "kismen_bos"
            report["kismen_bos"] += 1
        else:
            gun, not_ = None, "bos"
            report["sure_bos"] += 1
        rows.append({
            "ruhsat_id": int(pid),
            "ticari_urun": re.sub(r"\s+", " ", meta[1]).strip(),
            "etkili_madde": re.sub(r"\s+", " ", meta[2] or "").strip(),
            "bitki": re.sub(r"\s+", " ", bitki).strip(),
            "hasat_suresi_gun": gun,
            "hasat_suresi_ham": " | ".join(hams),
            "not": not_,
            "tavsiye_durumlari": " | ".join(sorted({x for _, x in vals})),
        })

rows.sort(key=lambda r: (r["ticari_urun"], r["bitki"]))
keys = ["ruhsat_id", "ticari_urun", "etkili_madde", "bitki", "hasat_suresi_gun", "hasat_suresi_ham", "not", "tavsiye_durumlari"]
dup = Counter((r["ruhsat_id"], r["bitki"]) for r in rows)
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
