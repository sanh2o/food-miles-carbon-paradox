# The Food-Miles Carbon Paradox: Sea vs. Storage vs. Air

Lifecycle CO₂ comparator anchored to **`FarmToTableAtlas`** (`farm_to_table.db`) and IPCC/IMO freight factors: contrasts farm gate, bulk ship, rail, reefer truck, air cargo, cold storage, and winter heated greenhouses.

**Live app:** https://sanh2o.github.io/food-miles-carbon-paradox/

## Run Locally
```bash
python3 scripts/build_data.py
node --test tests/model.test.mjs
node scripts/results.mjs
python3 scripts/qa_domain.py
```

## License
MIT (see `LICENSE`).
