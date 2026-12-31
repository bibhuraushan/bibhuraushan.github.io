"""Refresh data/metrics.json: NASA ADS metrics for the whole ADS library.

Usage (from the site root):
    uv run --project tools tools/update_metrics.py

Sends all bibcodes in the library, proceedings and abstracts included, in one POST /metrics
request and stores the response as ADS returns it. The Publications tab shows the citation
chart, h-index and i10-index from it.
The library ID and keyring entry are shared with update_publications.py (tools/config.toml).
"""

from __future__ import annotations

import requests

from common import load_config, now_iso, write_json
from update_publications import search, token

API = "https://api.adsabs.harvard.edu/v1/metrics"


def library_metrics(bibcodes: list[str], tok: str) -> dict:
    r = requests.post(
        API,
        json={
            "bibcodes": bibcodes,
            "types": ["basic", "citations", "indicators", "histograms"],
            "histograms": ["publications", "reads", "downloads", "citations"],
        },
        headers={"Authorization": f"Bearer {tok}"},
        timeout=60,
    )
    r.raise_for_status()
    return r.json()


def main() -> None:
    cfg = load_config()
    pubs = cfg["publications"]
    tok = token(pubs["keyring_service"])
    bibcodes = [d["bibcode"] for d in search(f"docs(library/{pubs['library']})", tok)]
    metrics = library_metrics(bibcodes, tok)
    path = write_json(cfg["metrics"]["output"], {"updated": now_iso(), "source": API, "metrics": metrics})
    print(f"Wrote metrics for {len(bibcodes)} papers to {path}")


if __name__ == "__main__":
    main()
