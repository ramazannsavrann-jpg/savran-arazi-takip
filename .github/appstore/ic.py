"""Hesap sahibini (Ramazan) TestFlight iç test grubuna ekler: yeni derleme Apple incelemesi beklemeden telefonuna gelir.

Ad ve e-posta yazdırılmaz (repo açık).
"""
from asc import APP_ID, all_pages, asc

group = next(g for g in all_pages(f"/apps/{APP_ID}/betaGroups?limit=50") if g["attributes"]["isInternalGroup"])
me = next(u for u in all_pages("/users?limit=50") if "ACCOUNT_HOLDER" in u["attributes"]["roles"])["attributes"]
r = asc("POST", "/betaTesters", {"data": {
    "type": "betaTesters",
    "attributes": {"email": me["username"], "firstName": me["firstName"], "lastName": me["lastName"]},
    "relationships": {"betaGroups": {"data": [{"type": "betaGroups", "id": group["id"]}]}},
}}, ok=(201, 409))
print("Eklendi" if r.get("data") else "Zaten ekli ya da eklenemedi: " + str([e.get("code") for e in r.get("errors", [])]))
print("Grupta kişi:", len(all_pages(f"/betaGroups/{group['id']}/betaTesters?limit=200")))
