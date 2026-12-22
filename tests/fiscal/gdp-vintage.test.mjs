import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const actuals = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/federalActuals2026.json'), 'utf8'));
const extract = JSON.parse(readFileSync(join(root, 'tests/fiscal/statcan-gdp-extract-2026-11-30.json'), 'utf8'));
const appExtract = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/statcanNominalGdp20261130.json'), 'utf8'));
const csv = readFileSync(join(root, 'tests/fiscal/statcan-gdp-extract-2026-11-30.csv'), 'utf8').trim().split(/\r?\n/);

assert.equal(extract.releaseDate, '2026-11-30');
assert.equal(extract.vector, 'v1592185792');
assert.equal(extract.table, '36-10-0699-01');
assert.equal(appExtract.releaseDate, extract.releaseDate);
assert.deepEqual(appExtract.years, extract.years);
assert.equal(csv.length, 6);
assert.match(csv[0], /^REF_DATE,GEO,DGUID,Prices,Estimates,UOM,UOM_ID,SCALAR_FACTOR,SCALAR_ID,VECTOR,COORDINATE,VALUE,STATUS,SYMBOL,TERMINATED,DECIMALS$/);

const csvYears = csv.slice(1).map(line => {
  const cells = line.split(',');
  assert.equal(cells[3], 'Current Prices');
  assert.equal(cells[4], 'Gross domestic product at market prices');
  assert.equal(cells[7], 'millions');
  assert.equal(cells[9], 'v1592185792');
  assert.equal(cells[10], '1.2.30');
  return { calendarYear: Number(cells[0]), nominalGdpMillions: Number(cells[11]) };
});
assert.deepEqual(
  csvYears,
  extract.years.map(year => ({ calendarYear: year.calendarYear, nominalGdpMillions: year.nominalGdpMillions })),
);

const published = {
  2022: 45.0,
  2023: 41.0,
  2024: 41.7,
  2025: 40.7,
  2026: 40.2,
};

for (const year of actuals.years) {
  assert.equal(year.nominalFiscalYearGdp, null, `${year.fiscalYear} historical GDP stays null`);
  assert.equal(year.publishedClosingDebtToGdpPercent, published[year.year]);
  const gdp = extract.years.find(entry => entry.calendarYear === year.year - 1);
  assert.ok(gdp, `missing StatCan GDP for ${year.year - 1}`);
  const recomputed = (year.closingFederalDebt / gdp.nominalGdpMillions) * 100;
  const rounded = Number(recomputed.toFixed(1));
  if (year.year === 2024) {
    assert.equal(Number(recomputed.toFixed(4)), 41.7538);
    assert.equal(rounded, 41.8);
    assert.notEqual(rounded, year.publishedClosingDebtToGdpPercent);
  } else {
    assert.equal(rounded, year.publishedClosingDebtToGdpPercent);
  }
}

console.log('GDP vintage checks passed: published FRT ratios preserved; 41.7538% rounds to 41.8%');
