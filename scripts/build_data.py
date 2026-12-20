#!/usr/bin/env python3
"""Build offline data for food-miles-carbon-paradox from FarmToTableAtlas SQLite DB."""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path

DB_PATH = Path.home() / "projects" / "FarmToTableAtlas" / "main" / "data" / "farm_to_table.db"
OUT_PATH = Path(__file__).resolve().parent.parent / "web" / "data" / "foods.json"


def main() -> None:
    con = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    rows = con.execute(
        "SELECT id, geo_id, name, category, farm_gate_usd_per_kg, perishability_tier, cold_chain_required, co2_kg_per_kg FROM sources ORDER BY category, co2_kg_per_kg DESC"
    ).fetchall()
    con.close()

    total_db_sources = len(rows)
    # Deduplicate by clean name and pick top 12 diverse items
    seen = set()
    foods = []
    for r in rows:
        nm = r["name"]
        if nm in seen:
            continue
        seen.add(nm)
        foods.append({
            "id": f"{r['geo_id']}-{r['id']}",
            "name": nm,
            "category": r["category"],
            "farm_co2_kg": round(float(r["co2_kg_per_kg"] or 0.5), 2),
            "price_usd_kg": round(float(r["farm_gate_usd_per_kg"] or 0.5), 2),
            "perishability": r["perishability_tier"] or "semi_stable",
            "cold_chain": bool(r["cold_chain_required"]),
            "typical_sea_km": 9500 if (r["perishability_tier"] or "") != "ultra_fresh" else 4200,
            "typical_storage_mo": 6 if (r["perishability_tier"] or "") != "ultra_fresh" else 1,
        })
    # Ensure Apple/Tomato/Dairy/Produce/Grain variety in first 12 sorted cleanly
    foods.sort(key=lambda x: (-x["farm_co2_kg"], x["name"]))
    top_foods = foods[:14]

    payload = {
        "source": "FarmToTableAtlas farm_to_table.db (sources table) + IPCC/IMO freight emission factors",
        "db_source_count": total_db_sources,
        "modes": {
            "ship": {"label": "Ocean Container Ship", "kg_co2_per_tkm": 0.012},
            "rail": {"label": "Freight Rail", "kg_co2_per_tkm": 0.025},
            "truck": {"label": "Reefer Truck", "kg_co2_per_tkm": 0.140},
            "air": {"label": "Air Cargo", "kg_co2_per_tkm": 1.150},
        },
        "foods": top_foods,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Loaded {total_db_sources} FarmToTable sources -> {len(top_foods)} foods at {OUT_PATH}")


if __name__ == "__main__":
    main()
