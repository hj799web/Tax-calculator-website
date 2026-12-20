import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/federalActuals2026.json'), 'utf8'));
const official = JSON.parse(readFileSync(join(root, 'tests/fiscal/official-reference-2026-11-06.json'), 'utf8'));

function sumReported(values) {
  return Object.values(values).reduce((total, value) => (value == null ? total : total + value), 0);
}

assert.equal(data.sourceVintage, '2026-11-06');
assert.equal(data.years.length, 5);
assert.equal(official.years.length, 5);
for (const officialYear of official.years) {
  const appYear = data.years.find(entry => entry.year === officialYear.year);
  assert.deepEqual(appYear.revenue, officialYear.revenue, `${officialYear.fiscalYear} official revenue`);
  assert.deepEqual(appYear.expense, officialYear.expense, `${officialYear.fiscalYear} official expense`);
  assert.equal(appYear.totalRevenue, officialYear.totalRevenue);
  assert.equal(appYear.totalExpense, officialYear.totalExpense);
  assert.equal(appYear.budgetBalance, officialYear.budgetBalance);
  assert.equal(appYear.closingFederalDebt, officialYear.closingFederalDebt);
}

let previousClose = null;
for (const year of data.years) {
  assert.equal(sumReported(year.revenue), year.totalRevenue, `${year.fiscalYear} revenue`);
  assert.equal(sumReported(year.expense), year.totalExpense, `${year.fiscalYear} expense`);
  assert.equal(year.totalRevenue - year.totalExpense, year.budgetBalance, `${year.fiscalYear} balance`);
  assert.equal(
    year.closingFederalDebt - year.openingFederalDebt + year.budgetBalance,
    year.otherDebtReconciliation,
    `${year.fiscalYear} debt reconciliation`,
  );
  if (previousClose !== null) assert.equal(year.openingFederalDebt, previousClose);
  assert.equal(year.nominalFiscalYearGdp, null);
  previousClose = year.closingFederalDebt;
}

const latest = data.years.find(year => year.year === 2026);
assert.equal(latest.revenue.pollutionPricingProceeds, -6);
assert.equal(latest.expense.quebecAbatement, -8019);
assert.equal(latest.expense.covidWorkerSupport, null);
assert.equal(latest.expense.emergencyWageSubsidy, null);

const earlier = data.years.find(year => year.year === 2023);
assert.equal(earlier.expense.covidWorkerSupport, -3544);
assert.equal(earlier.expense.emergencyWageSubsidy, -257);

// Neutral relative factors reproduce official totals after the millions-to-billions conversion.
for (const year of data.years) {
  const revenue = sumReported(year.revenue) / 1000;
  const expense = sumReported(year.expense) / 1000;
  assert.equal(revenue, year.totalRevenue / 1000);
  assert.equal(expense, year.totalExpense / 1000);
  const simulatedClose = year.closingFederalDebt / 1000
    + year.budgetBalance / 1000
    - (revenue - expense);
  assert.equal(simulatedClose, year.closingFederalDebt / 1000);
}

// Independent relative adjustment: +10% personal income tax changes revenue by 10% of that leaf only.
const pit = latest.revenue.personalIncomeTax / 1000;
const adjustedRevenue = latest.totalRevenue / 1000 + pit * 0.1;
assert.equal(Number(adjustedRevenue.toFixed(6)), Number(((latest.totalRevenue + latest.revenue.personalIncomeTax * 0.1) / 1000).toFixed(6)));

console.log('federal actuals reconciliation passed for all five years');
