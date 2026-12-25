"""Türkiye abonelik fiyatları. Argümansız yalnız okur; `uygula` ile YALNIZ Türkiye'yi değiştirir.

Yurt dışı fiyatlarını önce ve sonra okuyup karşılaştırır. Tekrar çalışırsa aynı fiyatı yeniden yazmaz.
"""
import datetime, sys, time
from decimal import Decimal
from asc import APP_ID, all_pages, asc

HEDEF = {"ONE_MONTH": Decimal("599.99"), "SIX_MONTHS": Decimal("3299.99"), "ONE_YEAR": Decimal("5999.99")}
ESKI = {"ONE_MONTH": Decimal("1199.99"), "SIX_MONTHS": Decimal("6599.99"), "ONE_YEAR": Decimal("11999.99")}
BUGUN = datetime.date.today().isoformat()
UYGULA = sys.argv[1:] == ["uygula"]


def prices(sub):
    """[(ülke, fiyat, başlangıç, korunmuş mu, plan türü)]"""
    out, path = [], f"/subscriptions/{sub}/prices?include=territory,subscriptionPricePoint&limit=200"
    while path:
        j = asc("GET", path)
        pts = {x["id"]: x["attributes"] for x in j.get("included", []) if x["type"] == "subscriptionPricePoints"}
        for p in j["data"]:
            a, r = p["attributes"], p["relationships"]
            out.append((r["territory"]["data"]["id"], Decimal(pts[r["subscriptionPricePoint"]["data"]["id"]]["customerPrice"]),
                        a.get("startDate"), bool(a.get("preserved")), a.get("planType")))
        path = j.get("links", {}).get("next")
    return sorted(out, key=str)


def current(rows):
    """Bugün geçerli Türkiye fiyatı: başlangıcı en yeni olan, gelecekteki hariç."""
    today = datetime.date.today().isoformat()
    live = [r for r in rows if r[0] == "TUR" and not r[3] and (r[2] or "") <= today]
    return max(live, key=lambda r: r[2] or "")[1] if live else None


subs = [s for g in all_pages(f"/apps/{APP_ID}/subscriptionGroups?limit=20")
        for s in all_pages(f"/subscriptionGroups/{g['id']}/subscriptions?limit=20")]
plan = []
for s in subs:
    a = s["attributes"]
    per, rows = a["subscriptionPeriod"], prices(s["id"])
    tr, now = [r for r in rows if r[0] == "TUR"], current(rows)
    print(f"{a['productId']} {per} {a['state']} | Türkiye şimdi: {now} | ülke sayısı: {len({r[0] for r in rows})}")
    print("   Türkiye kayıtları:", [tuple(map(str, r)) for r in tr])
    print("   ABD:", [tuple(map(str, r)) for r in rows if r[0] == "USA"])
    if per not in HEDEF:
        sys.exit(f"Beklenmeyen süre: {per}")
    pts = [p for p in all_pages(f"/subscriptions/{s['id']}/pricePoints?filter[territory]=TUR&limit=200")
           if Decimal(p["attributes"]["customerPrice"]) == HEDEF[per]]
    print(f"   hedef {HEDEF[per]}: basamak", "var" if len(pts) == 1 else f"SORUN ({len(pts)})")
    if len(pts) != 1:
        sys.exit("Hedef fiyat basamağı bulunamadı, hiçbir şey değiştirilmedi")
    if now not in (ESKI[per], HEDEF[per]):
        sys.exit("Şu anki Türkiye fiyatı beklenen değil, hiçbir şey değiştirilmedi")
    plan.append((s["id"], per, now, pts[0]["id"], rows))
if sorted(p[1] for p in plan) != sorted(HEDEF):
    sys.exit("Üç paket bekleniyordu, hiçbir şey değiştirilmedi")
if not UYGULA:
    print("Yalnız okundu.")
    sys.exit()

for sid, per, now, point, rows in plan:
    if now == HEDEF[per]:
        print(per, "zaten hedefte")
        continue
    if any(r[0] == "TUR" and (r[2] or "") > BUGUN and r[1] == HEDEF[per] for r in rows):
        print(per, "zaten planlı")
        continue
    # Onaylı abonelikte başlangıç tarihi zorunlu: önce bugün, Apple kabul etmezse yarın.
    for gun in (0, 1):
        tarih = (datetime.date.today() + datetime.timedelta(days=gun)).isoformat()
        if asc("POST", "/subscriptionPrices", {"data": {
                "type": "subscriptionPrices",
                "attributes": {"startDate": tarih, "preserveCurrentPrice": False},
                "relationships": {
                    "subscription": {"data": {"type": "subscriptions", "id": sid}},
                    "territory": {"data": {"type": "territories", "id": "TUR"}},
                    "subscriptionPricePoint": {"data": {"type": "subscriptionPricePoints", "id": point}}}}}, soft=True) is not None:
            print(per, "gönderildi, başlangıç", tarih)
            break
    else:
        sys.exit(f"{per} kabul edilmedi")
time.sleep(20)
bad = False
for sid, per, now, point, rows in plan:
    new = prices(sid)
    ok_tr = current(new) == HEDEF[per] or any(r[0] == "TUR" and (r[2] or "") > BUGUN and r[1] == HEDEF[per] for r in new)
    ok_other = [r for r in new if r[0] != "TUR"] == [r for r in rows if r[0] != "TUR"]
    print(f"{per}: Türkiye {current(new)} {'TAMAM' if ok_tr else 'BEKLENMEDİK'} | yurt dışı {'aynı' if ok_other else 'FARKLI!'}")
    print("   Türkiye kayıtları:", [tuple(map(str, r)) for r in new if r[0] == "TUR"])
    bad |= not (ok_tr and ok_other)
sys.exit(1 if bad else 0)
