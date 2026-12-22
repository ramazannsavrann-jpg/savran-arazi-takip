"""Uygulama kimliğinde (com.aisaasavran.arazitakip) gereken Apple yeteneklerini açar: Apple ile giriş, bildirim, bağlantılar.

EAS 28.x, Apple'ın yeni alan adları yüzünden "Sign in with Apple"ı açarken hata veriyor (TIBURON_APP_CONSENT);
bu yüzden derlemeden önce App Store Connect API ile biz açıyoruz. Zaten açıksa bir şey yapmaz.
"""
import os, sys, time
import jwt, requests

BUNDLE = "com.aisaasavran.arazitakip"
ASC = "https://api.appstoreconnect.apple.com/v1"


def token():
    with open(os.environ["EXPO_ASC_API_KEY_PATH"]) as f:
        key = f.read()
    now = int(time.time())
    return jwt.encode({"iss": os.environ["EXPO_ASC_ISSUER_ID"], "iat": now, "exp": now + 1100,
                       "aud": "appstoreconnect-v1"}, key, algorithm="ES256",
                      headers={"kid": os.environ["EXPO_ASC_KEY_ID"], "typ": "JWT"})


def asc(method, path, body=None):
    r = requests.request(method, ASC + path, json=body,
                         headers={"Authorization": f"Bearer {token()}", "Content-Type": "application/json"})
    if r.status_code >= 300:
        print(f"ASC {method} {path} -> {r.status_code}: {r.text[:600]}", flush=True)
        r.raise_for_status()
    return r.json() if r.text else {}


bid = [b for b in asc("GET", f"/bundleIds?filter[identifier]={BUNDLE}")["data"]
       if b["attributes"]["identifier"] == BUNDLE][0]["id"]
have = {c["attributes"]["capabilityType"] for c in asc("GET", f"/bundleIds/{bid}/bundleIdCapabilities")["data"]}
print("Açık yetenekler:", sorted(have), flush=True)
want = {
    "APPLE_ID_AUTH": [{"key": "APPLE_ID_AUTH_APP_CONSENT", "options": [{"key": "PRIMARY_APP_CONSENT"}]}],
    "PUSH_NOTIFICATIONS": None,
    "ASSOCIATED_DOMAINS": None,  # QR uygulamayı doğrudan açar (KARARLAR 110)
}
for cap, settings in want.items():
    if cap in have:
        continue
    attrs = {"capabilityType": cap}
    if settings:
        attrs["settings"] = settings
    asc("POST", "/bundleIdCapabilities", {"data": {"type": "bundleIdCapabilities", "attributes": attrs,
        "relationships": {"bundleId": {"data": {"type": "bundleIds", "id": bid}}}}})
    print("Açıldı:", cap, flush=True)
