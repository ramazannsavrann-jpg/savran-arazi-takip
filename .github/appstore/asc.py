"""App Store Connect API ortak işlevleri (magaza-bilgileri.yml)."""
import os, time
import jwt, requests

APP_ID = "6849014354"
BASE = "https://api.appstoreconnect.apple.com"


def token():
    with open(os.environ["EXPO_ASC_API_KEY_PATH"]) as f:
        key = f.read()
    now = int(time.time())
    return jwt.encode({"iss": os.environ["EXPO_ASC_ISSUER_ID"], "iat": now, "exp": now + 1100,
                       "aud": "appstoreconnect-v1"}, key, algorithm="ES256",
                      headers={"kid": os.environ["EXPO_ASC_KEY_ID"], "typ": "JWT"})


def asc(method, path, body=None, ok=(200, 201, 202, 204), soft=False):
    url = path if path.startswith("http") else BASE + (path if path.startswith("/v") else "/v1" + path)
    r = requests.request(method, url, json=body, timeout=60,
                         headers={"Authorization": f"Bearer {token()}", "Content-Type": "application/json"})
    if r.status_code not in ok:
        print(f"ASC {method} {path} -> {r.status_code}: {r.text[:700]}", flush=True)
        if soft:
            return None
        r.raise_for_status()
    return r.json() if r.text else {}


def all_pages(path):
    out = []
    while path:
        j = asc("GET", path)
        out += j["data"]
        path = j.get("links", {}).get("next")
    return out
