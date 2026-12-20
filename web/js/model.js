// Pure ES module: Food-miles lifecycle CO2 comparator (farm vs transport vs cold storage vs greenhouse)

export const MODE_FACTORS = {
  ship: 0.012,   // kg CO2 / tonne-km
  rail: 0.025,
  truck: 0.140,
  air: 1.150,
};

export function transportCo2PerKg(mode, distKm) {
  const f = MODE_FACTORS[mode] ?? MODE_FACTORS.ship;
  return (f * Math.max(0, distKm)) / 1000;
}

export function coldStorageCo2PerKg(months, gridGco2Kwh = 450) {
  // ~18 kWh / tonne / month chilled storage electricity -> 0.018 kWh/kg/mo
  return Math.max(0, months) * 0.018 * (Math.max(0, gridGco2Kwh) / 1000);
}

export function evaluatePathways(food, params = {}) {
  const seaKm = Math.max(0, params.seaKm ?? food.typical_sea_km ?? 9500);
  const localTruckKm = Math.max(0, params.localTruckKm ?? 150);
  const storageMonths = Math.max(0, params.storageMonths ?? food.typical_storage_mo ?? 6);
  const gridGco2Kwh = Math.max(0, params.gridGco2Kwh ?? 450);
  const greenhouseCo2Kg = Math.max(0, params.greenhouseCo2Kg ?? 1.8);

  const farm = food.farm_co2_kg;
  const storCo2 = coldStorageCo2PerKg(storageMonths, gridGco2Kwh);
  const seaCo2 = transportCo2PerKg('ship', seaKm) + transportCo2PerKg('truck', 300);
  const airCo2 = transportCo2PerKg('air', seaKm * 0.85) + transportCo2PerKg('truck', 150);
  const localCo2 = transportCo2PerKg('truck', localTruckKm);

  const pathways = [
    { id: 'local_fresh', label: 'Local In-Season', farm, transport: localCo2, storage: 0, greenhouse: 0 },
    { id: 'sea_freight', label: `Ship ${Math.round(seaKm / 1000)}k km`, farm, transport: seaCo2, storage: 0, greenhouse: 0 },
    { id: 'local_stored', label: `Local + ${storageMonths} mo Cold`, farm, transport: localCo2, storage: storCo2, greenhouse: 0 },
    { id: 'greenhouse', label: 'Heated Greenhouse', farm, transport: localCo2, storage: 0, greenhouse: greenhouseCo2Kg },
    { id: 'air_freight', label: 'Air Cargo Import', farm, transport: airCo2, storage: 0, greenhouse: 0 },
  ].map((p) => ({ ...p, total: p.farm + p.transport + p.storage + p.greenhouse }));

  // Break-even sea km with identical CO2 to `storageMonths` of cold storage
  const breakEvenSeaKm = (storCo2 * 1000) / MODE_FACTORS.ship;
  const transportShareSeaPct = pathways[1].total > 0 ? (seaCo2 / pathways[1].total) * 100 : 0;
  const airVsShipMult = pathways[4].total / Math.max(0.001, pathways[1].total);

  return {
    id: food.id,
    name: food.name,
    farmCo2Kg: farm,
    seaCo2,
    storCo2,
    airCo2,
    breakEvenSeaKm,
    transportShareSeaPct,
    airVsShipMult,
    pathways,
  };
}
