"""Remotion için public/ayar.json hazırlar: sahneleri seslendirmedeki cümle başlarına oturtur.

Kullanım: python3 hazirla.py <sahneler.json> <kelimeler.json> <cikti ayar.json>
Her sahnenin `metin`indeki cümle sayısı (. ? ! ile biten kelime) kelimeler.json'daki c (cümle no) ile eşlenir.
"""
import json, re, sys

sah_yol, kel_yol, out = sys.argv[1:4]
sahneler = json.load(open(sah_yol, encoding="utf-8"))["sahneler"]
kel = json.load(open(kel_yol, encoding="utf-8"))

ilk = {}
for k in kel:
    ilk.setdefault(k["c"], k["s"])

c, cikti = 0, []
for i, s in enumerate(sahneler):
    if c not in ilk:
        sys.exit(f"HATA: {i + 1}. sahnenin cümlesi ({c}) seste yok")
    cikti.append({"ekran": s["ekran"], "baslik": s["baslik"], "bas": 0.0 if i == 0 else round(ilk[c] - 0.15, 3), **{k: s[k] for k in ("odak", "bildirim") if k in s}})
    c += sum(1 for w in s["metin"].split() if re.search(r"[.?!]$", w))

sure = round(kel[-1]["e"] + 2.6, 2)
json.dump(
    {"sahneler": cikti, "sure": sure, "kapak": {"baslik": "Sera ziyaretinden gübreleme planına", "ekran": "24-ciftci-plan"}},
    open(out, "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)
print(f"{len(cikti)} sahne, {sure} sn")
