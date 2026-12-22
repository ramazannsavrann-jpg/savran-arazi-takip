"""Son hazır derlemeyi mağaza taslağına seçer. İncelemeye GÖNDERMEZ."""
import json, sys
from pathlib import Path

from asc import APP_ID, all_pages, asc

VERSION = json.loads((Path(__file__).resolve().parents[2] / "apps/mobile/app.json").read_text())["expo"]["version"]
draft = next((v for v in all_pages(f"/apps/{APP_ID}/appStoreVersions?filter[platform]=IOS&limit=20")
              if v["attributes"]["versionString"] == VERSION and v["attributes"]["appVersionState"] == "PREPARE_FOR_SUBMISSION"), None)
if not draft:
    sys.exit(f"{VERSION} taslağı yok.")
build = asc("GET", f"/builds?filter[app]={APP_ID}&filter[preReleaseVersion.version]={VERSION}"
                   "&filter[processingState]=VALID&sort=-uploadedDate&limit=1")["data"][0]
asc("PATCH", f"/appStoreVersions/{draft['id']}/relationships/build", {"data": {"type": "builds", "id": build["id"]}})
now = asc("GET", f"/appStoreVersions/{draft['id']}/build")["data"]["attributes"]["version"]
print("Taslak", VERSION, "seçili derleme:", now)
