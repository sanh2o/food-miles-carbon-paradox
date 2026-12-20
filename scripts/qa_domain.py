#!/usr/bin/env python3
"""Domain QA invariants for food-miles-carbon-paradox."""
import json
import math
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "web" / "data" / "foods.json"


def main() -> None:
    d = json.loads(DATA.read_text(encoding="utf-8"))
    assert d["db_source_count"] >= 35
    assert len(d["foods"]) >= 10
    for f in d["foods"]:
        assert math.isfinite(f["farm_co2_kg"]) and f["farm_co2_kg"] > 0
    assert d["modes"]["air"]["kg_co2_per_tkm"] > d["modes"]["ship"]["kg_co2_per_tkm"] * 50
    print(f"OK: {d['db_source_count']} DB sources, {len(d['foods'])} foods verified")


if __name__ == "__main__":
    main()
