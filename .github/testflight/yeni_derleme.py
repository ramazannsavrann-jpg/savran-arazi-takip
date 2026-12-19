"""Yeni iPhone derlemesini TestFlight "Testçiler" grubuna ekler ve beta incelemesine gönderir.

ios.yml'de `eas submit`ten sonra çalışır. Apple derlemeyi işleyene kadar bekler (en çok 45 dk).
Test bilgileri ve inceleme hesabı ilk kurulumdan (dis_test.py) kalır; burada değişmez.
"""
import os, sys, time
from datetime import datetime
import jwt, requests

APP_ID = "6849014354"
ASC = "https://api.appstoreconnect.apple.com/v1"
WHAT = ("Bayi: çiftçi ve arazi ekleyin, gübreleme planı yazıp WhatsApp ile paylaşın, haritada arazileri görün. "
        "Çiftçi: bayinin gönderdiği planları görün. Yeni: iPhone'da Apple ile giriş.")


def token():
    with open(os.environ["EXPO_ASC_API_KEY_PATH"]) as f:
        key = f.read()
    now = int(time.time())
    return jwt.encode({"iss": os.environ["EXPO_ASC_ISSUER_ID"], "iat": now, "exp": now + 1100,
                       "aud": "appstoreconnect-v1"}, key, algorithm="ES256",
                      headers={"kid": os.environ["EXPO_ASC_KEY_ID"], "typ": "JWT"})


def asc(method, path, body=None, ok=(200, 201, 204)):
    r = requests.request(method, ASC + path, json=body,
                         headers={"Authorization": f"Bearer {token()}", "Content-Type": "application/json"})
    if r.status_code not in ok:
        print(f"ASC {method} {path} -> {r.status_code}: {r.text[:600]}", flush=True)
        r.raise_for_status()
    return r.json() if r.text else {}


# BASLANGIC (UTC, ISO) verilmişse yalnız bu işte yüklenen derleme beklenir; yoksa en yüksek numaralı derleme.
START = os.environ.get("BASLANGIC", "")


def _when(text):
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


build = None
for _ in range(90):
    data = asc("GET", f"/builds?filter[app]={APP_ID}&limit=50")["data"]
    # Apple tarihi kendi saat dilimiyle verir (ör. 2026-12-18T16:05:00-08:00); metin olarak değil, zaman olarak karşılaştır.
    data = [b for b in data if _when(b["attributes"]["uploadedDate"]) >= _when(START + "+00:00")] if START else data
    data.sort(key=lambda b: int(b["attributes"]["version"]), reverse=True)
    if data and data[0]["attributes"]["processingState"] == "VALID":
        build = data[0]
        break
    print("Apple derlemeyi işliyor…", data[0]["attributes"]["processingState"] if data else "henüz listede yok",
          flush=True)
    time.sleep(30)
if not build:
    print("Derleme 45 dakikada işlenmedi."); sys.exit(1)
bid = build["id"]
print("Derleme:", build["attributes"]["version"], bid, flush=True)
if build["attributes"].get("usesNonExemptEncryption") is None:
    asc("PATCH", f"/builds/{bid}", {"data": {"type": "builds", "id": bid,
                                               "attributes": {"usesNonExemptEncryption": False}}})

bl = asc("GET", f"/builds/{bid}/betaBuildLocalizations")["data"]
tr_bl = [l for l in bl if l["attributes"]["locale"] in ("tr", "tr-TR")]
if tr_bl:
    asc("PATCH", f"/betaBuildLocalizations/{tr_bl[0]['id']}", {"data": {"type": "betaBuildLocalizations",
        "id": tr_bl[0]["id"], "attributes": {"whatsNew": WHAT}}})
else:
    asc("POST", "/betaBuildLocalizations", {"data": {"type": "betaBuildLocalizations",
        "attributes": {"locale": "tr", "whatsNew": WHAT},
        "relationships": {"build": {"data": {"type": "builds", "id": bid}}}}})

groups = [g for g in asc("GET", f"/apps/{APP_ID}/betaGroups")["data"] if g["attributes"]["name"] == "Testçiler"]
if groups:
    asc("POST", f"/betaGroups/{groups[0]['id']}/relationships/builds",
        {"data": [{"type": "builds", "id": bid}]}, ok=(200, 201, 204, 409))
    print("Testçiler grubuna eklendi.", flush=True)

r = requests.post(ASC + "/betaAppReviewSubmissions",
                  headers={"Authorization": f"Bearer {token()}", "Content-Type": "application/json"},
                  json={"data": {"type": "betaAppReviewSubmissions",
                                 "relationships": {"build": {"data": {"type": "builds", "id": bid}}}}})
print("Beta incelemesi:", r.status_code, r.text[:300], flush=True)
if r.status_code == 422 and "ANOTHER_BUILD_IN_REVIEW" in r.text:
    print("Önceki derleme hâlâ beta incelemesinde. O bitince 'TestFlight son derleme' işini çalıştırın "
          "(.github/testflight/son_derleme dosyasındaki sayıyı artırın).", flush=True)
elif r.status_code not in (200, 201, 409):
    sys.exit(1)
