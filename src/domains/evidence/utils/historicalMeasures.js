const REFERENCE_CPI = 164.2;

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function normalizeAmount(nominalMillions, cpi, population, denominatorMillions, referenceCpi = REFERENCE_CPI) {
  const validPositive = value => isFiniteNumber(value) && value > 0;
  if (nominalMillions !== null && !Number.isSafeInteger(nominalMillions)) {
    throw new Error('Invalid nominal value');
  }
  if (!validPositive(referenceCpi)) throw new Error('Invalid reference CPI');
  for (const [value, label] of [[cpi, 'CPI'], [population, 'population']]) {
    if (value !== null && !validPositive(value)) throw new Error(`Invalid ${label}`);
  }
  if (denominatorMillions !== null && !(isFiniteNumber(denominatorMillions) && denominatorMillions !== 0)) {
    if (denominatorMillions === 0) {
      // A zero total cannot form a share. Keep the observation and leave the share unavailable.
    } else {
      throw new Error('Invalid denominator');
    }
  }
  if (population !== null && !Number.isSafeInteger(population)) throw new Error('Invalid population count');
  if (nominalMillions === null) {
    return {
      nominalMillions: null,
      constant2025Millions: null,
      nominalPerResident: null,
      constant2025PerResident: null,
      shareOfTotalPercent: null,
    };
  }
  return {
    nominalMillions,
    constant2025Millions: cpi === null ? null : nominalMillions * referenceCpi / cpi,
    nominalPerResident: population === null ? null : nominalMillions * 1e6 / population,
    constant2025PerResident: cpi === null || population === null ? null : nominalMillions * referenceCpi / cpi * 1e6 / population,
    shareOfTotalPercent: denominatorMillions === null || denominatorMillions === 0
      ? null
      : 100 * nominalMillions / denominatorMillions,
  };
}

export function measureValue({
  mode,
  nominalMillions,
  publishedPctGdp,
  correspondingTotalMillions,
  cpi,
  population,
}) {
  if (mode === 'pctGdp') {
    return publishedPctGdp === undefined ? null : publishedPctGdp;
  }
  if (nominalMillions === null) return null;
  if (!Number.isSafeInteger(nominalMillions)) throw new Error('Invalid nominal value');

  if (mode === 'nominal') return nominalMillions;
  if (mode === 'shareOfTotal') {
    if (correspondingTotalMillions === null || correspondingTotalMillions === undefined) return null;
    if (correspondingTotalMillions === 0) return null;
    if (!Number.isSafeInteger(correspondingTotalMillions)) throw new Error('Invalid corresponding total');
    return 100 * nominalMillions / correspondingTotalMillions;
  }

  const normalized = normalizeAmount(
    nominalMillions,
    cpi ?? null,
    population ?? null,
    correspondingTotalMillions ?? null,
  );
  if (mode === 'constant2025') return normalized.constant2025Millions;
  if (mode === 'nominalPerResident') return normalized.nominalPerResident;
  if (mode === 'constant2025PerResident') return normalized.constant2025PerResident;
  throw new Error(`Unknown measurement mode: ${mode}`);
}

export function measurementAvailable(series, mode) {
  if (!series) return false;
  if (mode === 'pctGdp') return series.gdpKey !== null;
  if (mode === 'shareOfTotal') return series.correspondingTotal !== null;
  return true;
}

export function displayUnit(mode) {
  if (mode === 'nominal') return 'CAD millions, nominal';
  if (mode === 'constant2025') return 'CAD millions, calendar-2025 purchasing power, calendar-year proxy';
  if (mode === 'nominalPerResident') return 'CAD per resident, nominal, July 1 calendar-year proxy';
  if (mode === 'constant2025PerResident') return 'CAD per resident, calendar-2025 purchasing power, calendar-year proxy';
  if (mode === 'pctGdp') return 'percent of GDP, as published';
  if (mode === 'shareOfTotal') return 'percent of corresponding federal revenue or expenditure total';
  return 'unknown';
}
