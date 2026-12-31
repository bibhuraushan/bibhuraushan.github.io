"""Refresh data/aft-polar.json: AFT polar fields for Solar Cycle 25, shown on the Home page.

Usage (from the site root):
    uv run --project tools tools/update_aft_polar.py

Reads the AFT baseline index published by SwRI (aft_index.json, one 6-hourly record per map
with PolarN and PolarS) and keeps one daily mean per hemisphere from the start of the cycle.
The live site reads the SwRI file directly. This local copy is the fallback, used when that
read fails, e.g. in local previews (SwRI's CORS header allows only https://suryascience.org).
"""

from __future__ import annotations

from collections import defaultdict

import requests

from common import load_config, now_iso, write_json


def main() -> None:
    cfg = load_config()["aft_polar"]
    r = requests.get(cfg["url"], timeout=120)
    r.raise_for_status()

    days: dict[str, list[tuple[float, float]]] = defaultdict(list)
    for rec in r.json()["records"]:
        day = rec["time"][:10]
        if day >= cfg["start"]:
            days[day].append((rec["PolarN"], rec["PolarS"]))

    # Rows as [date, north, south] keep the file small.
    items = [
        [
            d,
            round(sum(v[0] for v in vals) / len(vals), 3),
            round(sum(v[1] for v in vals) / len(vals), 3),
        ]
        for d, vals in sorted(days.items())
    ]
    out = {
        "updated": now_iso(),
        "source": cfg["url"],
        "source_modified": r.headers.get("Last-Modified", ""),
        "units": cfg.get("units", "G"),
        "columns": ["date", "north", "south"],
        "items": items,
    }
    path = write_json(cfg["output"], out, compact=True)
    print(f"Wrote {len(items)} days ({items[0][0]} to {items[-1][0]}) to {path}")


if __name__ == "__main__":
    main()
