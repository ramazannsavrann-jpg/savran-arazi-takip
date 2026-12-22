"""Mağaza sayfasının TASLAĞINI yazar: yeni sürüm, 7 dilde yazılar ve görüntüler, abonelik adları, inceleme notu.

Kaynak: docs/magaza/magaza-metinleri.json, docs/magaza/gorsel/ios/<dil>/1..7.jpg, docs/magaza/app-store-metinleri.md.
İncelemeye GÖNDERMEZ, yayındaki sayfaya dokunmaz. Yeniden çalıştırılabilir (değişmeyen görüntü yeniden yüklenmez).
"""
import hashlib, json, re, sys, time
from pathlib import Path

import requests
from asc import APP_ID, all_pages, asc

ROOT = Path(__file__).resolve().parents[2]
TEXTS = json.loads((ROOT / "docs/magaza/magaza-metinleri.json").read_text())
VERSION = json.loads((ROOT / "apps/mobile/app.json").read_text())["expo"]["version"]
DISPLAY = "APP_IPHONE_61"  # 1206×2622
EDITABLE = {"PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY"}


def data(kind, attributes, id=None, **rel):
    d = {"type": kind, "attributes": attributes}
    if id:
        d["id"] = id
    if rel:
        d["relationships"] = {k: {"data": {"type": t, "id": i}} for k, (t, i) in rel.items()}
    return {"data": d}


def upsert(kind, existing, attributes, **parent):
    """Dil kaydı varsa günceller, yoksa ekler. locale yalnız eklerken gönderilir."""
    if existing:
        a = {k: v for k, v in attributes.items() if k != "locale"}
        return asc("PATCH", f"/{kind}/{existing['id']}", data(kind, a, existing["id"]))["data"]
    return asc("POST", f"/{kind}", data(kind, attributes, **parent))["data"]


# ---- 1. Sürüm taslağı
versions = all_pages(f"/apps/{APP_ID}/appStoreVersions?filter[platform]=IOS&limit=20")
draft = next((v for v in versions if v["attributes"]["appVersionState"] in EDITABLE), None)
if not draft:
    if any(v["attributes"]["versionString"] == VERSION for v in versions):
        sys.exit(f"{VERSION} var ama düzenlenemiyor (incelemede ya da yayında).")
    draft = asc("POST", "/appStoreVersions", data("appStoreVersions", {
        "platform": "IOS", "versionString": VERSION, "releaseType": "MANUAL", "copyright": "2026 Ramazan Savran",
    }, app=("apps", APP_ID)))["data"]
    time.sleep(5)
elif draft["attributes"]["versionString"] != VERSION or draft["attributes"]["releaseType"] != "MANUAL":
    asc("PATCH", f"/appStoreVersions/{draft['id']}",
        data("appStoreVersions", {"versionString": VERSION, "releaseType": "MANUAL"}, draft["id"]))
vid = draft["id"]
print("Taslak sürüm:", VERSION, flush=True)

# ---- 2. Ad, alt başlık, gizlilik adresi
infos = all_pages(f"/apps/{APP_ID}/appInfos")
info = next((i for i in infos if i["attributes"].get("state") in EDITABLE), None)
if not info:
    sys.exit("Düzenlenebilir uygulama bilgisi yok.")
have = {l["attributes"]["locale"]: l for l in all_pages(f"/appInfos/{info['id']}/appInfoLocalizations?limit=50")}
for t in TEXTS.values():
    upsert("appInfoLocalizations", have.get(t["appStoreLocale"]), {
        "locale": t["appStoreLocale"], "name": t["name"], "subtitle": t["subtitle"], "privacyPolicyUrl": t["privacyUrl"],
    }, appInfo=("appInfos", info["id"]))
print("Ad ve alt başlık: 7 dil", flush=True)

# ---- 3. Sürüm yazıları ve görüntüler
have = {l["attributes"]["locale"]: l for l in all_pages(f"/appStoreVersions/{vid}/appStoreVersionLocalizations?limit=50")}
for lang, t in TEXTS.items():
    loc = upsert("appStoreVersionLocalizations", have.get(t["appStoreLocale"]), {
        "locale": t["appStoreLocale"], "description": t["description"], "keywords": t["keywords"],
        "promotionalText": t["promotionalText"], "whatsNew": t["whatsNew"], "supportUrl": t["supportUrl"],
    }, appStoreVersion=("appStoreVersions", vid))
    sets = all_pages(f"/appStoreVersionLocalizations/{loc['id']}/appScreenshotSets?limit=50")
    sset = next((s for s in sets if s["attributes"]["screenshotDisplayType"] == DISPLAY), None) or asc(
        "POST", "/appScreenshotSets", data("appScreenshotSets", {"screenshotDisplayType": DISPLAY},
                                             appStoreVersionLocalization=("appStoreVersionLocalizations", loc["id"])))["data"]
    files = [ROOT / f"docs/magaza/gorsel/ios/{lang}/{n}.jpg" for n in range(1, 8)]
    sums = [hashlib.md5(f.read_bytes()).hexdigest() for f in files]
    old = all_pages(f"/appScreenshotSets/{sset['id']}/appScreenshots?limit=20")
    if [o["attributes"].get("sourceFileChecksum") for o in old] == sums:
        print(lang, "görüntüler zaten güncel", flush=True)
        continue
    for o in old:
        asc("DELETE", f"/appScreenshots/{o['id']}")
    ids = []
    for f, md5 in zip(files, sums):
        blob = f.read_bytes()
        shot = asc("POST", "/appScreenshots", data("appScreenshots", {"fileName": f"{lang}-{f.name}", "fileSize": len(blob)},
                                                     appScreenshotSet=("appScreenshotSets", sset["id"])))["data"]
        for op in shot["attributes"]["uploadOperations"]:
            part = blob[op["offset"]: op["offset"] + op["length"]]
            requests.request(op["method"], op["url"], data=part, timeout=120,
                             headers={h["name"]: h["value"] for h in op["requestHeaders"]}).raise_for_status()
        asc("PATCH", f"/appScreenshots/{shot['id']}",
            data("appScreenshots", {"uploaded": True, "sourceFileChecksum": md5}, shot["id"]))
        ids.append(shot["id"])
    asc("PATCH", f"/appScreenshotSets/{sset['id']}/relationships/appScreenshots",
        {"data": [{"type": "appScreenshots", "id": i} for i in ids]})
    print(lang, "yazılar ve 7 görüntü", flush=True)

# ---- 4. İnceleme notu (deneme hesabı ve şifresi Apple'daki hâliyle kalır; burada okunmaz, yazılmaz)
note = re.search(r"## İnceleme notu.*?```\n(.*?)\n```", (ROOT / "docs/magaza/app-store-metinleri.md").read_text(), re.S)[1]
detail = asc("GET", f"/appStoreVersions/{vid}/appStoreReviewDetail").get("data")
if detail:
    asc("PATCH", f"/appStoreReviewDetails/{detail['id']}", data("appStoreReviewDetails", {"notes": note}, detail["id"]))
    a = detail["attributes"]
    print("İnceleme notu yazıldı. Deneme hesabı:", bool(a.get("demoAccountName")), "şifre:", bool(a.get("demoAccountPassword")))
else:
    print("UYARI: inceleme bilgisi yok, deneme hesabı elle girilecek.")

# ---- 5. Abonelik adları
KEYS = ("aylik", "altiaylik", "yillik")
for g in all_pages(f"/apps/{APP_ID}/subscriptionGroups?limit=20"):
    have = {l["attributes"]["locale"]: l for l in all_pages(f"/subscriptionGroups/{g['id']}/subscriptionGroupLocalizations?limit=50")}
    for t in TEXTS.values():
        upsert("subscriptionGroupLocalizations", have.get(t["appStoreLocale"]),
               {"locale": t["appStoreLocale"], "name": t["subscriptionGroup"]}, subscriptionGroup=("subscriptionGroups", g["id"]))
    for s in all_pages(f"/subscriptionGroups/{g['id']}/subscriptions?limit=20"):
        key = s["attributes"]["productId"].rsplit(".", 1)[1]
        assert key in KEYS, key
        have = {l["attributes"]["locale"]: l for l in all_pages(f"/subscriptions/{s['id']}/subscriptionLocalizations?limit=50")}
        for t in TEXTS.values():
            x = t["subscriptions"][key]
            upsert("subscriptionLocalizations", have.get(t["appStoreLocale"]),
                   {"locale": t["appStoreLocale"], "name": x["name"], "description": x["description"]},
                   subscription=("subscriptions", s["id"]))
        img = ROOT / "docs/magaza/gorsel/ios/abonelik.jpg"
        shot = asc("GET", f"/subscriptions/{s['id']}/appStoreReviewScreenshot", ok=(200, 404), soft=True)
        shot = (shot or {}).get("data")
        if img.exists() and not shot:
            blob = img.read_bytes()
            r = asc("POST", "/subscriptionAppStoreReviewScreenshots", data(
                "subscriptionAppStoreReviewScreenshots", {"fileName": img.name, "fileSize": len(blob)},
                subscription=("subscriptions", s["id"])))["data"]
            for op in r["attributes"]["uploadOperations"]:
                requests.request(op["method"], op["url"], data=blob[op["offset"]: op["offset"] + op["length"]], timeout=120,
                                 headers={h["name"]: h["value"] for h in op["requestHeaders"]}).raise_for_status()
            asc("PATCH", f"/subscriptionAppStoreReviewScreenshots/{r['id']}", data(
                "subscriptionAppStoreReviewScreenshots",
                {"uploaded": True, "sourceFileChecksum": hashlib.md5(blob).hexdigest()}, r["id"]))
        print("Abonelik:", key, "7 dil", flush=True)
print("Bitti. İncelemeye gönderilmedi.\n")
import durum  # noqa: E402,F401  son durumu yazar
