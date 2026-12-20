import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { transportCo2PerKg, coldStorageCo2PerKg, evaluatePathways } from '../web/js/model.js';

const data = JSON.parse(fs.readFileSync(new URL('../web/data/foods.json', import.meta.url), 'utf8'));
const f0 = data.foods[0];
const produce = data.foods.find((f) => f.farm_co2_kg < 1.0) || data.foods[data.foods.length - 1];

test('dataset loads >= 35 FarmToTable DB sources and >= 10 diverse foods', () => {
  assert.ok(data.db_source_count >= 35);
  assert.ok(data.foods.length >= 10);
});

test('explicit zero distance gives zero transport CO2', () => {
  assert.equal(transportCo2PerKg('ship', 0), 0);
  assert.equal(transportCo2PerKg('air', 0), 0);
});

test('explicit zero storageMonths gives zero cold storage CO2 and zero breakEvenSeaKm', () => {
  assert.equal(coldStorageCo2PerKg(0, 450), 0);
  const r = evaluatePathways(produce, { storageMonths: 0 });
  assert.equal(r.storCo2, 0);
  assert.equal(r.breakEvenSeaKm, 0);
});

test('air freight emits > 80x more CO2 per tonne-km than ocean ship', () => {
  const s = transportCo2PerKg('ship', 1000);
  const a = transportCo2PerKg('air', 1000);
  assert.ok(a / s > 80);
});

test('10,000 km ocean ship is cheaper in CO2 than heated winter greenhouse', () => {
  const r = evaluatePathways(produce, { seaKm: 10000, greenhouseCo2Kg: 1.8 });
  const ship = r.pathways.find((p) => p.id === 'sea_freight');
  const gh = r.pathways.find((p) => p.id === 'greenhouse');
  assert.ok(ship.total < gh.total);
});

test('air cargo is strictly the highest-CO2 pathway for long distances', () => {
  const r = evaluatePathways(produce, { seaKm: 9000 });
  const air = r.pathways.find((p) => p.id === 'air_freight');
  for (const p of r.pathways) assert.ok(air.total >= p.total);
});

test('pathway totals equal sum of farm + transport + storage + greenhouse', () => {
  const r = evaluatePathways(f0, { seaKm: 8000, storageMonths: 6 });
  for (const p of r.pathways) {
    assert.ok(Math.abs(p.total - (p.farm + p.transport + p.storage + p.greenhouse)) < 1e-9);
  }
});

test('breakEvenSeaKm increases linearly with storageMonths', () => {
  const a = evaluatePathways(produce, { storageMonths: 3, gridGco2Kwh: 500 });
  const b = evaluatePathways(produce, { storageMonths: 6, gridGco2Kwh: 500 });
  assert.ok(Math.abs(b.breakEvenSeaKm / a.breakEvenSeaKm - 2.0) < 1e-6);
});

test('explicit zero gridGco2Kwh makes cold storage carbon-free', () => {
  const r = evaluatePathways(produce, { storageMonths: 12, gridGco2Kwh: 0 });
  assert.equal(r.storCo2, 0);
});

test('local in-season is strictly lowest carbon pathway for non-zero distances', () => {
  const r = evaluatePathways(produce, { seaKm: 5000, localTruckKm: 100, storageMonths: 6 });
  const loc = r.pathways.find((p) => p.id === 'local_fresh');
  for (const p of r.pathways) assert.ok(loc.total <= p.total + 1e-9);
});

test('high-impact dairy/protein shows smaller transport share than low-impact produce', () => {
  const hi = evaluatePathways(f0, { seaKm: 9000 });
  const lo = evaluatePathways(produce, { seaKm: 9000 });
  assert.ok(hi.transportShareSeaPct < lo.transportShareSeaPct);
});

test('transport CO2 scales linearly with distance', () => {
  const a = transportCo2PerKg('truck', 200);
  const b = transportCo2PerKg('truck', 600);
  assert.ok(Math.abs(b / a - 3.0) < 1e-6);
});
