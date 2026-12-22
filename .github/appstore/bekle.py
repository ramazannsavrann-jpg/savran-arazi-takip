"""Son yüklenen derlemenin Apple'da işlenmesini bekler (en çok 40 dk) ve iç testte hazır olduğunu yazar."""
import json, os, sys, time
from pathlib import Path

from asc import APP_ID, asc

WANT = json.loads((Path(__file__).resolve().parents[2] / "apps/mobile/app.json").read_text())["expo"]["version"]
MIN = int(os.environ.get("MIN_BUILD") or 0)  # bu numaradan eski derleme sayılmaz
for _ in range(80):
    d = asc("GET", f"/builds?filter[app]={APP_ID}&filter[preReleaseVersion.version]={WANT}&sort=-uploadedDate&limit=1&include=buildBetaDetail")
    if d["data"]:
        a = d["data"][0]["attributes"]
        beta = next((i["attributes"].get("internalBuildState") for i in d.get("included", [])), None)
        print(WANT, a["version"], a["processingState"], beta, "şifreleme beyanı:", a.get("usesNonExemptEncryption"), flush=True)
        if int(a["version"]) < MIN:
            time.sleep(30)
            continue
        if a["processingState"] == "VALID" and beta in ("IN_BETA_TESTING", "READY_FOR_BETA_TESTING"):
            sys.exit(0)
        if a["processingState"] in ("FAILED", "INVALID"):
            sys.exit(1)
    time.sleep(30)
sys.exit("40 dakikada hazır olmadı")
