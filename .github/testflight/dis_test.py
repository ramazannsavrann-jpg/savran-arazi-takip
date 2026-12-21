"""TestFlight dış test kurulumu (bir kez): inceleme hesapları + Testçiler grubu + beta incelemesine gönderim.

Şifre bu işin içinde üretilir, kimseye gösterilmez; yalnız Supabase'e (kayıt) ve Apple'a (inceleme bilgisi) gider.
Hesaplara örnek veri Claude tarafından SQL ile eklenir; iş, bayi hesabının hazır olmasını bekler (en çok 40 dk).
"""
import json, os, secrets, string, sys, time
import jwt, requests

APP_ID = "6849014354"
BUILD_NUMBER = os.environ.get("BUILD_NUMBER", "4")
DEALER_EMAIL = "apple-bayi@aisaasavran.com"
FARMER_EMAIL = "apple-ciftci@aisaasavran.com"
SB_URL = os.environ["EXPO_PUBLIC_SUPABASE_URL"].rstrip("/")
SB_KEY = os.environ["EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]
ASC = "https://api.appstoreconnect.apple.com/v1"


def log(*a):
    print(*a, flush=True)


def asc_token():
    with open(os.environ["EXPO_ASC_API_KEY_PATH"]) as f:
        key = f.read()
    now = int(time.time())
    return jwt.encode(
        {"iss": os.environ["EXPO_ASC_ISSUER_ID"], "iat": now, "exp": now + 1100, "aud": "appstoreconnect-v1"},
        key, algorithm="ES256", headers={"kid": os.environ["EXPO_ASC_KEY_ID"], "typ": "JWT"})


def asc(method, path, body=None, ok=(200, 201, 204)):
    r = requests.request(method, ASC + path, json=body,
                         headers={"Authorization": f"Bearer {asc_token()}", "Content-Type": "application/json"})
    if r.status_code not in ok:
        log(f"ASC {method} {path} -> {r.status_code}: {r.text[:800]}")
        r.raise_for_status()
    return r.json() if r.text else {}


def sb_signup(email, password, name):
    r = requests.post(f"{SB_URL}/auth/v1/signup", headers={"apikey": SB_KEY},
                      json={"email": email, "password": password, "data": {"full_name": name}})
    log(f"Kayıt {email}: {r.status_code}")
    if r.status_code >= 400:
        log(r.text[:300]); sys.exit(1)


def sb_ready(email, password):
    r = requests.post(f"{SB_URL}/auth/v1/token?grant_type=password", headers={"apikey": SB_KEY},
                      json={"email": email, "password": password})
    if r.status_code != 200:
        return False
    tok = r.json()["access_token"]
    m = requests.get(f"{SB_URL}/rest/v1/dealer_members?select=role&is_active=eq.true",
                     headers={"apikey": SB_KEY, "Authorization": f"Bearer {tok}"})
    return m.status_code == 200 and len(m.json()) > 0


alphabet = string.ascii_letters + string.digits
pw = "Sv-" + "".join(secrets.choice(alphabet) for _ in range(14)) + "!7"
print(f"::add-mask::{pw}", flush=True)

sb_signup(DEALER_EMAIL, pw, "Hasan Yıldız")
sb_signup(FARMER_EMAIL, pw, "Mehmet Demir")
log("Hesaplar açıldı; örnek verinin eklenmesi bekleniyor…")
for i in range(80):
    if sb_ready(DEALER_EMAIL, pw):
        break
    time.sleep(30)
else:
    log("Bayi hesabı 40 dakikada hazır olmadı."); sys.exit(1)
log("Bayi hesabı hazır.")

# Derleme
builds = asc("GET", f"/builds?filter[app]={APP_ID}&filter[version]={BUILD_NUMBER}")["data"]
if not builds:
    log("Derleme bulunamadı"); sys.exit(1)
build = builds[0]
log("Derleme:", build["id"], build["attributes"].get("processingState"),
    "şifreleme:", build["attributes"].get("usesNonExemptEncryption"))
if build["attributes"].get("usesNonExemptEncryption") is None:
    asc("PATCH", f"/builds/{build['id']}", {"data": {"type": "builds", "id": build["id"],
        "attributes": {"usesNonExemptEncryption": False}}})

# Test açıklaması (Türkçe)
desc = ("Savran Arazi Takip, gübre bayilerinin çiftçilerini, arazilerini ve gübreleme planlarını takip ettiği "
        "uygulamadır. Bayi plan yazar, çiftçi kendi telefonunda görür.")
locs = asc("GET", f"/apps/{APP_ID}/betaAppLocalizations")["data"]
loc_body = {"description": desc, "feedbackEmail": "aisaasavran@gmail.com",
            "privacyPolicyUrl": "https://arazi.aisaasavran.com/gizlilik", "marketingUrl": "https://arazi.aisaasavran.com"}
tr_loc = [l for l in locs if l["attributes"]["locale"] in ("tr", "tr-TR")]
if tr_loc:
    asc("PATCH", f"/betaAppLocalizations/{tr_loc[0]['id']}",
        {"data": {"type": "betaAppLocalizations", "id": tr_loc[0]["id"], "attributes": loc_body}})
else:
    asc("POST", "/betaAppLocalizations", {"data": {"type": "betaAppLocalizations",
        "attributes": {"locale": "tr", **loc_body},
        "relationships": {"app": {"data": {"type": "apps", "id": APP_ID}}}}})
for l in locs:  # İngilizce kayıt varsa onu da doldur (inceleyici için)
    if l["attributes"]["locale"].startswith("en"):
        asc("PATCH", f"/betaAppLocalizations/{l['id']}", {"data": {"type": "betaAppLocalizations", "id": l["id"],
            "attributes": {**loc_body, "description": "Field and fertilization-plan tracking app for fertilizer "
                           "dealers (Turkey). Dealers write plans; farmers view them on their phones."}}})

# Derlemede neyi denemeli
what = ("Bayi: çiftçi ve arazi ekleyin, gübreleme planı yazıp WhatsApp ile paylaşın, haritada arazileri görün. "
        "Çiftçi: bayinin gönderdiği planları görün. Not: iPhone'da plan bildirimi bu sürümde henüz yok.")
bl = asc("GET", f"/builds/{build['id']}/betaBuildLocalizations")["data"]
tr_bl = [l for l in bl if l["attributes"]["locale"] in ("tr", "tr-TR")]
if tr_bl:
    asc("PATCH", f"/betaBuildLocalizations/{tr_bl[0]['id']}",
        {"data": {"type": "betaBuildLocalizations", "id": tr_bl[0]["id"], "attributes": {"whatsNew": what}}})
else:
    asc("POST", "/betaBuildLocalizations", {"data": {"type": "betaBuildLocalizations",
        "attributes": {"locale": "tr", "whatsNew": what},
        "relationships": {"build": {"data": {"type": "builds", "id": build["id"]}}}}})

# İnceleme bilgileri (yalnız Apple inceleyicisi görür)
notes = ("B2B app for fertilizer dealers in Turkey. Sign in with the demo account: tap 'Bayi / Danışman girişi', "
         "enter the e-mail and password. The demo dealer already has sample farmers, fields and fertilization plans. "
         f"Farmer view: tap 'Çiftçi girişi' and sign in with {FARMER_EMAIL} (same password). UI language is Turkish.")
rd = asc("GET", f"/apps/{APP_ID}/betaAppReviewDetail")["data"]
asc("PATCH", f"/betaAppReviewDetails/{rd['id']}", {"data": {"type": "betaAppReviewDetails", "id": rd["id"],
    "attributes": {"contactFirstName": "Ramazan", "contactLastName": "Savran", **({"contactPhone": os.environ["CONTACT_PHONE"]} if os.environ.get("CONTACT_PHONE") else {}),
                   "contactEmail": "aisaasavran@gmail.com", "demoAccountName": DEALER_EMAIL,
                   "demoAccountPassword": pw, "demoAccountRequired": True, "notes": notes}}})
log("İnceleme bilgileri yazıldı.")

# Testçiler grubu + herkese açık link
groups = asc("GET", f"/apps/{APP_ID}/betaGroups")["data"]
g = [x for x in groups if x["attributes"]["name"] == "Testçiler"]
if g:
    gid = g[0]["id"]
else:
    gid = asc("POST", "/betaGroups", {"data": {"type": "betaGroups",
        "attributes": {"name": "Testçiler", "publicLinkEnabled": True, "publicLinkLimitEnabled": False,
                       "feedbackEnabled": True},
        "relationships": {"app": {"data": {"type": "apps", "id": APP_ID}}}}})["data"]["id"]
asc("POST", f"/betaGroups/{gid}/relationships/builds", {"data": [{"type": "builds", "id": build["id"]}]},
    ok=(200, 201, 204, 409))
log("Testçiler grubu hazır, derleme eklendi.")

# Beta incelemesine gönder
r = requests.post(ASC + "/betaAppReviewSubmissions",
                  headers={"Authorization": f"Bearer {asc_token()}", "Content-Type": "application/json"},
                  json={"data": {"type": "betaAppReviewSubmissions",
                                 "relationships": {"build": {"data": {"type": "builds", "id": build["id"]}}}}})
log("Beta incelemesi:", r.status_code, r.text[:600])
if r.status_code not in (200, 201, 409):
    sys.exit(1)

grp = asc("GET", f"/betaGroups/{gid}")["data"]["attributes"]
log("Herkese açık link:", grp.get("publicLink"), "| açık:", grp.get("publicLinkEnabled"))
