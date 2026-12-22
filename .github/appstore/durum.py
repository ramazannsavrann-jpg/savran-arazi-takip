"""App Store Connect'teki durumu yazar. Yalnız okur, hiçbir şeyi değiştirmez. Kişi adı / e-posta yazmaz (repo açık)."""
from asc import APP_ID, all_pages, asc

print("== Sürümler")
for v in all_pages(f"/apps/{APP_ID}/appStoreVersions?limit=20"):
    a = v["attributes"]
    print(v["id"], a["platform"], a["versionString"], a.get("appVersionState"), a.get("releaseType"))
    for l in all_pages(f"/appStoreVersions/{v['id']}/appStoreVersionLocalizations?limit=50"):
        la = l["attributes"]
        sets = all_pages(f"/appStoreVersionLocalizations/{l['id']}/appScreenshotSets?limit=50")
        shots = {s["attributes"]["screenshotDisplayType"]: len(all_pages(f"/appScreenshotSets/{s['id']}/appScreenshots?limit=20")) for s in sets}
        print("  ", la["locale"], {k: len(la.get(k) or "") for k in ("description", "keywords", "promotionalText", "whatsNew")}, la.get("supportUrl"), shots)
print("== Uygulama bilgisi")
for i in all_pages(f"/apps/{APP_ID}/appInfos"):
    print(i["id"], i["attributes"].get("state"))
    for l in all_pages(f"/appInfos/{i['id']}/appInfoLocalizations?limit=50"):
        la = l["attributes"]
        print("  ", la["locale"], la["name"], "|", la["subtitle"], "|", la["privacyPolicyUrl"])
print("== Abonelikler")
for g in all_pages(f"/apps/{APP_ID}/subscriptionGroups?limit=20"):
    print(g["id"], g["attributes"]["referenceName"])
    for l in all_pages(f"/subscriptionGroups/{g['id']}/subscriptionGroupLocalizations?limit=50"):
        print("   grup", l["attributes"]["locale"], l["attributes"]["name"], "|", l["attributes"].get("customAppName"), l["attributes"].get("state"))
    for s in all_pages(f"/subscriptionGroups/{g['id']}/subscriptions?limit=20"):
        a = s["attributes"]
        print("  ", s["id"], a["productId"], a["name"], a["state"], a["subscriptionPeriod"], "seviye", a.get("groupLevel"), "not:", len(a.get("reviewNote") or ""))
        for l in all_pages(f"/subscriptions/{s['id']}/subscriptionLocalizations?limit=50"):
            print("      ", l["attributes"]["locale"], l["attributes"]["name"], "|", l["attributes"]["description"], l["attributes"].get("state"))
        r = asc("GET", f"/subscriptions/{s['id']}/appStoreReviewScreenshot", ok=(200, 404), soft=True)
        print("       inceleme resmi:", bool(r and r.get("data")))
        print("       fiyat sayısı:", len(all_pages(f"/subscriptions/{s['id']}/prices?limit=200")))
print("== TestFlight grupları")
for g in all_pages(f"/apps/{APP_ID}/betaGroups?limit=50"):
    a = g["attributes"]
    n = len(all_pages(f"/betaGroups/{g['id']}/betaTesters?limit=200"))
    print(g["id"], a["name"], "iç" if a["isInternalGroup"] else "dış", "her derleme:", a.get("hasAccessToAllBuilds"), "kişi:", n)
print("== Son derlemeler")
b = asc("GET", f"/builds?filter[app]={APP_ID}&limit=5&sort=-uploadedDate&include=preReleaseVersion")
pv = {x["id"]: x["attributes"]["version"] for x in b.get("included", [])}
for x in b["data"]:
    print(x["attributes"]["version"], pv.get(x["relationships"]["preReleaseVersion"]["data"]["id"]), x["attributes"]["processingState"], x["attributes"]["uploadedDate"])
