import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const app = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/portfolioExpenses2026.json'), 'utf8'));
const fixture = JSON.parse(readFileSync(join(root, 'tests/fiscal/portfolio-expenses-reference.json'), 'utf8'));
const official = JSON.parse(readFileSync(join(root, 'tests/fiscal/official-reference-2026-11-06.json'), 'utf8'));
const frt = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/federalActuals2026.json'), 'utf8'));

assert.match(fixture.independence, /not loaded from the application dataset/);
assert.equal(app.years.length, 5);
assert.equal(fixture.years.length, 5);
assert.equal(app.selectedIds.length, 21);

for (const expected of fixture.years) {
  const actual = app.years.find(year => year.year === expected.year);
  const officialYear = official.years.find(year => year.year === expected.year);
  const frtYear = frt.years.find(year => year.year === expected.year);
  assert.ok(actual, `missing application year ${expected.fiscalYear}`);
  assert.equal(actual.canadaHealthTransfer, expected.canadaHealthTransfer);
  assert.equal(actual.canadaSocialTransfer, expected.canadaSocialTransfer);
  assert.equal(
    expected.canadaHealthTransfer + expected.canadaSocialTransfer,
    officialYear.expense.healthAndSocialTransfers,
    `${expected.fiscalYear} CHT + CST`,
  );
  assert.equal(expected.healthAndSocialTransfersParent, frtYear.expense.healthAndSocialTransfers);
  assert.equal(actual.ministries.length, 21);

  let selected = 0;
  for (const row of expected.ministries) {
    const appRow = actual.ministries.find(entry => entry.id === row.id);
    assert.deepEqual(appRow, row, `${expected.fiscalYear} ${row.id}`);
    const sum = row.majorTransfers + row.otherTransfersAsPublished + row.otherExpenses + row.publicDebtCharges;
    assert.equal(sum, row.totalExpenses, `${expected.fiscalYear} ${row.id} row sum`);
    selected += row.otherExpenses;
  }
  assert.equal(selected, expected.selectedOtherExpenses);
  assert.equal(
    selected + expected.remainingOtherExpenses,
    officialYear.expense.otherDirectProgramExpenses,
    `${expected.fiscalYear} operating split`,
  );
  assert.equal(expected.officialTotalExpenses, officialYear.totalExpense);
}

const latest = fixture.years.find(year => year.year === 2026);
const defence = latest.ministries.find(row => row.id === 'nationalDefence');
assert.equal(defence.otherExpenses, 36168);
assert.equal(defence.totalExpenses, 39361);
assert.equal(latest.canadaHealthTransfer, 54662);
assert.equal(latest.canadaSocialTransfer, 17416);
assert.equal(latest.selectedOtherExpenses, 108105);
assert.equal(latest.remainingOtherExpenses, 22936);

const signed = fixture.years.find(year => year.year === 2025)
  .ministries.find(row => row.id === 'crownIndigenousRelations');
assert.equal(signed.otherExpenses, -359);

const housing2026 = latest.ministries.find(row => row.id === 'housingInfrastructureCommunities');
assert.equal(housing2026.nameFr, 'Logement, Infrastructure et Collectivités');

console.log('portfolio expense identities passed for all five years');
