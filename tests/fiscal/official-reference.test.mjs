import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const official = JSON.parse(readFileSync(join(root, 'tests/fiscal/official-reference-2026-11-06.json'), 'utf8'));
const appData = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/federalActuals2026.json'), 'utf8'));

assert.equal(official.sourceVintage, '2026-11-06');
assert.equal(official.years.length, 5);
assert.match(official.independence, /not loaded from the application dataset/);

const comparableYearFields = [
  'year',
  'fiscalYear',
  'totalRevenue',
  'totalExpense',
  'budgetBalance',
  'openingFederalDebt',
  'closingFederalDebt',
  'closingInterestBearingDebt',
  'publishedClosingDebtToGdpPercent',
];

for (const officialYear of official.years) {
  const appYear = appData.years.find(entry => entry.year === officialYear.year);
  assert.ok(appYear, `application dataset is missing ${officialYear.fiscalYear}`);
  for (const field of comparableYearFields) {
    assert.equal(appYear[field], officialYear[field], `${officialYear.fiscalYear} ${field}`);
  }
  assert.deepEqual(appYear.revenue, officialYear.revenue, `${officialYear.fiscalYear} revenue leaves`);
  assert.deepEqual(appYear.expense, officialYear.expense, `${officialYear.fiscalYear} expense leaves`);
}

assert.equal(appData.years.length, official.years.length);
console.log('application fiscal dataset matches the independent November 2026 official reference for all five years');
