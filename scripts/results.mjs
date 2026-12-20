import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluatePathways } from '../web/js/model.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'web/data/foods.json'), 'utf8'));

const header = 'id,food,farm_co2_kg,sea_total_kg,local_stored_kg,greenhouse_kg,air_total_kg,breakeven_sea_km';
const lines = [header];
for (const f of data.foods) {
  const r = evaluatePathways(f);
  lines.push([
    f.id, `"${f.name}"`, f.farm_co2_kg.toFixed(2),
    r.pathways[1].total.toFixed(2), r.pathways[2].total.toFixed(2),
    r.pathways[3].total.toFixed(2), r.pathways[4].total.toFixed(2),
    Math.round(r.breakEvenSeaKm),
  ].join(','));
}
fs.writeFileSync(path.join(root, 'results/results.csv'), lines.join('\n') + '\n', 'utf8');

const md = [
  '# Results — The Food-Miles Carbon Paradox: Sea vs. Storage vs. Air',
  '',
  `- FarmToTableAtlas DB sources scanned: **${data.db_source_count}** (**${data.foods.length}** diverse foods modeled)`,
  `- Air vs. ocean ship factor ratio: **${(data.modes.air.kg_co2_per_tkm / data.modes.ship.kg_co2_per_tkm).toFixed(0)}×**`,
  '',
].join('\n');
fs.writeFileSync(path.join(root, 'results/RESULTS.md'), md, 'utf8');
console.log(`Wrote ${data.foods.length} food rows to results/results.csv and results/RESULTS.md`);
