"""BKÜ pilot veri çekme aracı (bağımsız; uygulamaya entegre DEĞİL).

Kaynak: https://bku.tarimorman.gov.tr/ (kamuya açık sayfalar, giriş gerektirmez).
Kurallar:
- robots.txt okunur; yasaklanan yol varsa o yola istek atılmaz.
- İstekler arası en az 3 saniye beklenir.
- CAPTCHA / engel sayfası görülürse durulur, aşılmaya çalışılmaz.
- Doz, zararlı organizma, ruhsat durumu, reçete bilgisi DIŞA AKTARILMAZ.
- Bombus alanı kaynakta yoksa boş bırakılır (tahmin yok).
"""
from __future__ import annotations

import csv
import json
import re
import sys
import time
import urllib.robotparser
from datetime import datetime, timezone
from pathlib import Path

import requests
from bs4 import BeautifulSoup

BASE = "https://bku.tarimorman.gov.tr"
UA = "SavranBKUPilot/0.1 (+https://github.com/ramazannsavrann-jpg/savran-arazi-takip)"
DELAY = 3.0
OUT = Path(__file__).parent / "out"
RAW = OUT / "raw"

# Pilot: arama motorunda görülen, herkese açık ruhsat detay sayfaları
PILOT_RUHSAT_IDS = [8162, 1509, 2638, 6907, 4724, 11325]
# Yapı incelemesi için ek sayfalar
STRUCTURE_PAGES = [
    "/",
    "/BKURuhsat/Index",
    "/Kullanim/TavsiyeArama",
    "/Kullanim/Details/159",
    "/AktifMadde/YasakliKisitliExcelFileList",
]

session = requests.Session()
session.headers.update({"User-Agent": UA, "Accept-Language": "tr-TR,tr;q=0.9"})
log: list[dict] = []
_last = 0.0


def polite_get(path: str, rp) -> requests.Response | None:
    global _last
    url = path if path.startswith("http") else BASE + path
    if rp is not None and not rp.can_fetch(UA, url):
        log.append({"url": url, "skipped": "robots.txt yasaklıyor"})
        return None
    wait = DELAY - (time.time() - _last)
    if wait > 0:
        time.sleep(wait)
    try:
        r = session.get(url, timeout=40)
    except Exception as e:  # noqa: BLE001
        log.append({"url": url, "error": repr(e)})
        _last = time.time()
        return None
    _last = time.time()
    log.append({"url": url, "status": r.status_code, "bytes": len(r.content),
                "final_url": r.url, "content_type": r.headers.get("content-type")})
    low = r.text.lower()
    if "captcha" in low or r.status_code in (403, 429):
        log[-1]["blocked_suspect"] = True
    return r


def safe_name(path: str) -> str:
    return re.sub(r"[^A-Za-z0-9]+", "_", path.strip("/")) or "root"


def label_values(soup: BeautifulSoup) -> dict[str, str]:
    """'Etiket: değer' biçimindeki başlık bilgilerini topla."""
    out: dict[str, str] = {}
    for el in soup.find_all(["li", "p", "div", "dd", "tr"]):
        txt = " ".join(el.get_text(" ", strip=True).split())
        m = re.match(r"^([A-Za-zÇĞİÖŞÜçğıöşü /]+?)\s*:\s*(.+)$", txt)
        if m and len(m.group(1)) < 40 and len(txt) < 300:
            k = m.group(1).strip()
            out.setdefault(k, m.group(2).strip())
    return out


def parse_tables(soup: BeautifulSoup) -> list[dict]:
    rows = []
    for t in soup.find_all("table"):
        heads = [" ".join(th.get_text(" ", strip=True).split()) for th in t.find_all("th")]
        for tr in t.find_all("tr"):
            tds = tr.find_all("td")
            if not tds or len(tds) != len(heads):
                continue
            rows.append({h: " ".join(td.get_text(" ", strip=True).split()) for h, td in zip(heads, tds)})
    return rows


def structure_notes(html: str) -> dict:
    soup = BeautifulSoup(html, "lxml")
    scripts = [s.get("src") for s in soup.find_all("script") if s.get("src")]
    inline = " ".join(s.get_text() for s in soup.find_all("script") if not s.get("src"))
    ajax = sorted(set(re.findall(r"['\"](/[A-Za-z]+/[A-Za-z]+[^'\"\s]*)['\"]", inline)))
    forms = [{"action": f.get("action"), "method": f.get("method"),
              "inputs": [i.get("name") for i in f.find_all(["input", "select"]) if i.get("name")]}
             for f in soup.find_all("form")]
    return {
        "title": soup.title.get_text(strip=True) if soup.title else None,
        "script_src": scripts,
        "inline_script_urls": ajax[:80],
        "forms": forms,
        "datatables": "datatable" in html.lower(),
        "server_side_hint": bool(re.search(r"serverSide\s*:\s*true", inline)),
        "pager_text": re.findall(r"\d[\d.]*\s*kayıttan\s*\d+\s*-\s*\d+\s*arası", soup.get_text(" ")),
    }


def parse_phi(raw: str) -> int | None:
    m = re.fullmatch(r"\s*(\d+)\s*(gün|Gün|GÜN)?\s*", raw or "")
    return int(m.group(1)) if m else None


def main() -> int:
    OUT.mkdir(exist_ok=True)
    RAW.mkdir(exist_ok=True)

    # 1) robots.txt
    rp = None
    robots = {"url": BASE + "/robots.txt"}
    try:
        r = session.get(BASE + "/robots.txt", timeout=40)
        robots.update(status=r.status_code, text=r.text[:3000])
        if r.status_code == 200 and "html" not in r.headers.get("content-type", ""):
            rp = urllib.robotparser.RobotFileParser()
            rp.parse(r.text.splitlines())
    except Exception as e:  # noqa: BLE001
        robots["error"] = repr(e)
    (OUT / "robots.json").write_text(json.dumps(robots, ensure_ascii=False, indent=2), "utf-8")
    globals()["_last"] = time.time()

    # 2) Yapı incelemesi
    structure = {}
    for p in STRUCTURE_PAGES:
        r = polite_get(p, rp)
        if r is None:
            continue
        (RAW / f"{safe_name(p)}.html").write_text(r.text, "utf-8")
        if r.status_code == 200:
            structure[p] = structure_notes(r.text)
        if log[-1].get("blocked_suspect"):
            break
    (OUT / "structure.json").write_text(json.dumps(structure, ensure_ascii=False, indent=2), "utf-8")

    # 3) Pilot ürün-bitki kayıtları
    records: list[dict] = []
    failures: list[dict] = []
    checked_at = datetime.now(timezone.utc).isoformat()
    for rid in PILOT_RUHSAT_IDS:
        path = f"/BKURuhsat/Details/{rid}"
        r = polite_get(path, rp)
        if r is None or r.status_code != 200:
            failures.append({"ruhsat_page_id": rid, "reason": log[-1]})
            continue
        (RAW / f"ruhsat_{rid}.html").write_text(r.text, "utf-8")
        soup = BeautifulSoup(r.text, "lxml")
        h = soup.find(["h3", "h2"])
        product = h.get_text(" ", strip=True) if h else ""
        lv = label_values(soup)
        rows = parse_tables(soup)
        # Ürün + bitki bazında birleştir (zararlı organizma / doz atılır)
        by_crop: dict[str, set[str]] = {}
        for row in rows:
            crop = row.get("Bitki Adı", "").strip()
            if not crop:
                continue
            by_crop.setdefault(crop, set()).add(row.get("Son İlaçlama ile Hasat Arası Süre", "").strip())
        if not by_crop:
            failures.append({"ruhsat_page_id": rid, "reason": "tavsiye tablosu bulunamadı/okunamadı"})
        for crop, phis in sorted(by_crop.items()):
            phi_vals = sorted(phis)
            parsed = {parse_phi(v) for v in phi_vals}
            parsed.discard(None)
            records.append({
                "ruhsat_page_id": rid,
                "ticari_urun": product,
                "aktif_madde": lv.get("Aktif Madde", ""),
                "formulasyon": lv.get("Formulasyonu", ""),
                "bitki": crop,
                "hasat_arasi_sure_ham": " | ".join(phi_vals),
                "hasat_arasi_sure_gun": next(iter(parsed)) if len(parsed) == 1 else None,
                "sure_celiskili": len(parsed) > 1,
                "bombus_bilgisi": None,
                "kaynak_url": BASE + path,
                "son_kontrol": checked_at,
                "satir_sayisi_kaynakta": sum(1 for x in rows if x.get("Bitki Adı", "").strip() == crop),
                "sayfa_tablo_ozeti": re.findall(r"\d[\d.]*\s*kayıttan\s*\d+\s*-\s*\d+\s*arası", soup.get_text(" ")),
            })

    (OUT / "pilot.json").write_text(json.dumps(records, ensure_ascii=False, indent=2), "utf-8")
    if records:
        with open(OUT / "pilot.csv", "w", newline="", encoding="utf-8-sig") as f:
            w = csv.DictWriter(f, fieldnames=[k for k in records[0] if k != "sayfa_tablo_ozeti"], extrasaction="ignore")
            w.writeheader()
            w.writerows(records)
    report = {
        "calisma_zamani": checked_at,
        "istek_sayisi": len(log),
        "basarili_kayit": len(records),
        "basarisiz": failures,
        "eksik_sure": sum(1 for x in records if x["hasat_arasi_sure_gun"] is None),
        "celiskili_sure": sum(1 for x in records if x["sure_celiskili"]),
        "bombus_dolu": 0,
        "istek_gunlugu": log,
    }
    (OUT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), "utf-8")
    print(json.dumps({k: v for k, v in report.items() if k != "istek_gunlugu"}, ensure_ascii=False, indent=2))
    for e in log:
        print(e)
    return 0


if __name__ == "__main__":
    sys.exit(main())
