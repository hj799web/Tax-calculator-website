import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import {
  buildEducationalPreset,
  canonicalPresetLeaves,
  officialBudgetInputs,
  parseEducationalScenarioRequest,
  parseScenarioNumber,
  simulateBudgetInputs,
  validateBudgetInputs,
} from '../../src/domains/budget/utils/educationalPresets.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const actuals = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/federalActuals2026.json'), 'utf8'));
const official = JSON.parse(readFileSync(join(root, 'tests/fiscal/official-reference-2026-11-06.json'), 'utf8'));
const portfolio = JSON.parse(readFileSync(join(root, 'tests/fiscal/portfolio-expenses-reference.json'), 'utf8'));

const near = (actual, expected, message) => {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual} != ${expected}`);
};

assert.match(official.independence, /not loaded from the application dataset/);

for (const year of official.years) {
  const snapshot = canonicalPresetLeaves(year.year);
  const detail = portfolio.years.find(entry => entry.year === year.year);
  const revenue = snapshot.leaves.filter(leaf => leaf.side === 'revenue')
    .reduce((total, leaf) => total + leaf.actualMillions, 0);
  const spending = snapshot.leaves.filter(leaf => leaf.side === 'spending')
    .reduce((total, leaf) => total + leaf.actualMillions, 0);
  assert.equal(revenue, year.totalRevenue, `${year.fiscalYear} canonical revenue leaves`);
  assert.equal(spending, year.totalExpense, `${year.fiscalYear} canonical spending leaves exclude the debt-servicing alias`);
  assert.equal(snapshot.leaves.filter(leaf => leaf.id === 'debtServicing').length, 0);

  const negative = snapshot.leaves.find(leaf => leaf.actualAmount < 0);
  if (negative) {
    assert.equal(negative.adjustable, false, `${year.fiscalYear} negative leaf stays fixed`);
    const rejected = buildEducationalPreset(year.year, {
      kind: 'singleLine',
      side: negative.side,
      id: negative.id,
      deltaBillions: 1,
    });
    assert.equal(rejected.ok, false);
    assert.equal(rejected.reason, 'fixedLeaf');
  }

  const actual = buildEducationalPreset(year.year, { kind: 'actual' });
  assert.equal(actual.ok, true);
  near(actual.revenue, year.totalRevenue / 1000, `${year.fiscalYear} actual revenue`);
  near(actual.spending, year.totalExpense / 1000, `${year.fiscalYear} actual expense`);
  near(actual.balance, year.budgetBalance / 1000, `${year.fiscalYear} actual balance`);
  near(actual.closingDebt, year.closingFederalDebt / 1000, `${year.fiscalYear} actual closing debt`);
  assert.equal(actual.changedLines.length, 0);
  assert.ok(actual.lines.every(line => line.factor === 1));

  for (const target of [0, 10]) {
    for (const revenueShare of [0, 0.5, 1]) {
      const preset = buildEducationalPreset(year.year, {
        kind: 'balance',
        targetBalanceBillions: target,
        revenueShare,
      });
      assert.equal(preset.ok, true, `${year.fiscalYear} target ${target} share ${revenueShare}`);
      const gap = target - (year.budgetBalance / 1000);
      near(preset.balance, target, `${year.fiscalYear} target attained`);
      near(preset.revenue - (year.totalRevenue / 1000), gap * revenueShare, `${year.fiscalYear} revenue contribution`);
      near((year.totalExpense / 1000) - preset.spending, gap * (1 - revenueShare), `${year.fiscalYear} spending contribution`);
      near(
        preset.closingDebt,
        (year.closingFederalDebt / 1000) + (year.budgetBalance / 1000) - target,
        `${year.fiscalYear} hypothetical closing debt`,
      );
      assert.ok(preset.lines.every(line => line.factor >= 0 && line.factor <= 2));
      assert.ok(preset.lines.filter(line => !line.adjustable).every(line => line.factor === 1));
    }
  }

  const pit = buildEducationalPreset(year.year, {
    kind: 'singleLine',
    side: 'revenue',
    id: 'personalIncomeTax',
    deltaBillions: -10,
  });
  const cht = buildEducationalPreset(year.year, {
    kind: 'singleLine',
    side: 'spending',
    id: 'canadaHealthTransfer',
    deltaBillions: 10,
  });
  assert.equal(pit.ok, true);
  assert.equal(cht.ok, true);
  near(pit.balance, (year.budgetBalance / 1000) - 10, `${year.fiscalYear} unfunded PIT reduction`);
  near(cht.balance, (year.budgetBalance / 1000) - 10, `${year.fiscalYear} unfunded CHT expansion`);
  assert.equal(pit.changedLines.length, 1);
  assert.equal(cht.changedLines.length, 1);
  near(cht.changedLines[0].simulatedAmount, (detail.canadaHealthTransfer / 1000) + 10, `${year.fiscalYear} CHT amount`);

  const zero = buildEducationalPreset(year.year, {
    kind: 'singleLine',
    side: 'revenue',
    id: 'personalIncomeTax',
    deltaBillions: -(year.revenue.personalIncomeTax / 1000),
  });
  assert.equal(zero.ok, true);
  assert.equal(zero.lines.find(line => line.id === 'personalIncomeTax').factor, 0);

  assert.equal(buildEducationalPreset(year.year, {
    kind: 'balance',
    targetBalanceBillions: 1000,
    revenueShare: 0.5,
  }).reason, 'infeasible');
  assert.equal(buildEducationalPreset(year.year, {
    kind: 'balance',
    targetBalanceBillions: 0,
    revenueShare: Number.NaN,
  }).reason, 'invalidShare');
  assert.equal(buildEducationalPreset(year.year, {
    kind: 'balance',
    targetBalanceBillions: Number.POSITIVE_INFINITY,
    revenueShare: 0.5,
  }).reason, 'invalidTarget');
  assert.equal(buildEducationalPreset(year.year, {
    kind: 'singleLine',
    side: 'spending',
    id: 'publicDebtCharges',
    deltaBillions: 1,
  }).reason, 'fixedLeaf');
  assert.equal(buildEducationalPreset(year.year, {
    kind: 'singleLine',
    side: 'revenue',
    id: 'personalIncomeTax',
    deltaBillions: '10',
  }).reason, 'invalidSingleLine');
  const belowActual = (year.budgetBalance / 1000) - 1;
  assert.equal(buildEducationalPreset(year.year, {
    kind: 'balance',
    targetBalanceBillions: belowActual,
    revenueShare: 0.5,
  }).reason, belowActual < 0 ? 'negativeTarget' : 'targetBelowActual');
  assert.equal(buildEducationalPreset(year.year, {
    kind: 'balance',
    targetBalanceBillions: -1,
    revenueShare: 0.5,
  }).reason, 'negativeTarget');
  assert.equal(buildEducationalPreset(year.year, {
    kind: 'singleLine',
    side: 'revenue',
    id: 'personalIncomeTax',
    deltaBillions: 10,
  }).reason, 'receiptIncrease');
  assert.equal(buildEducationalPreset(year.year, {
    kind: 'singleLine',
    side: 'spending',
    id: 'canadaHealthTransfer',
    deltaBillions: -10,
  }).reason, 'transferCut');
  assert.equal(buildEducationalPreset(year.year, {
    kind: 'actual',
    extra: true,
  }).reason, 'unknownField');
}

const exampleYear = official.years.find(year => year.year === 2026);
const examples = [
  [{ kind: 'actual' }, 526.412, 565.728, -39.316, 1306.114],
  [{ kind: 'balance', targetBalanceBillions: 0, revenueShare: 1 }, 565.728, 565.728, 0, 1266.798],
  [{ kind: 'balance', targetBalanceBillions: 0, revenueShare: 0 }, 526.412, 526.412, 0, 1266.798],
  [{ kind: 'balance', targetBalanceBillions: 0, revenueShare: 0.5 }, 546.070, 546.070, 0, 1266.798],
  [{ kind: 'balance', targetBalanceBillions: 10, revenueShare: 0.5 }, 551.070, 541.070, 10, 1256.798],
  [{ kind: 'singleLine', side: 'revenue', id: 'personalIncomeTax', deltaBillions: -10 }, 516.412, 565.728, -49.316, 1316.114],
  [{ kind: 'singleLine', side: 'spending', id: 'canadaHealthTransfer', deltaBillions: 10 }, 526.412, 575.728, -49.316, 1316.114],
];
for (const [request, revenue, spending, balance, closingDebt] of examples) {
  const preset = buildEducationalPreset(2026, request);
  assert.equal(preset.ok, true);
  near(preset.revenue, revenue, `2025-26 ${request.kind} revenue`);
  near(preset.spending, spending, `2025-26 ${request.kind} spending`);
  near(preset.balance, balance, `2025-26 ${request.kind} balance`);
  near(preset.closingDebt, closingDebt, `2025-26 ${request.kind} debt`);
}
assert.equal(exampleYear.totalRevenue, 526412);

const officialInputs = officialBudgetInputs(2026);
assert.equal(validateBudgetInputs(officialInputs, 2026), true);
assert.equal(simulateBudgetInputs(officialInputs).ok, true);

const valid = buildEducationalPreset(2026, { kind: 'balance', targetBalanceBillions: 0, revenueShare: 1 }).inputs;
assert.equal(validateBudgetInputs(valid, 2026), true);
assert.equal(validateBudgetInputs({ ...valid, revenueSources: { ...valid.revenueSources, personalIncomeTax: { rate: '1.1' } } }, 2026), false);
assert.equal(validateBudgetInputs({ ...valid, revenueSources: { ...valid.revenueSources, unknownTax: { rate: 1 } } }, 2026), false);
assert.equal(validateBudgetInputs({ ...valid, currentYear: 2025 }, 2026), false);
assert.equal(validateBudgetInputs({ ...valid, taxExpenditures: { personalTaxCredits: { adjustmentFactor: 0 } } }, 2026), false);
assert.equal(validateBudgetInputs({
  ...valid,
  spendingCategories: {
    ...valid.spendingCategories,
    majorTransfersToGovernments: {
      children: {
        ...valid.spendingCategories.majorTransfersToGovernments.children,
        canadaHealthTransfer: { adjustmentFactor: 2.1 },
      },
    },
  },
}, 2026), false);
assert.equal(validateBudgetInputs({
  ...valid,
  revenueSources: {
    ...valid.revenueSources,
    otherRevenue: { rate: 1.2 },
  },
}, 2026), false);

const before = JSON.stringify(actuals);
buildEducationalPreset(2026, { kind: 'actual' });
assert.equal(JSON.stringify(actuals), before);

assert.equal(parseScenarioNumber('').reason, 'blankInput');
assert.equal(parseScenarioNumber('   ').reason, 'blankInput');
assert.equal(parseScenarioNumber('abc').reason, 'invalidNumber');
assert.equal(parseScenarioNumber('1e309').reason, 'invalidNumber');
assert.equal(parseScenarioNumber(Number.NaN).reason, 'invalidNumber');
assert.equal(parseScenarioNumber('0').ok, true);
assert.equal(parseScenarioNumber('0').value, 0);
assert.equal(parseScenarioNumber(0).value, 0);

assert.equal(parseEducationalScenarioRequest('mixedBalance', { revenueSharePercent: '' }).reason, 'blankShare');
assert.equal(parseEducationalScenarioRequest('mixedBalance', { revenueSharePercent: '0' }).ok, true);
assert.equal(parseEducationalScenarioRequest('mixedBalance', { revenueSharePercent: '0' }).request.revenueShare, 0);
assert.equal(parseEducationalScenarioRequest('surplusTarget', {
  revenueSharePercent: '50',
  surplusTarget: '',
}).reason, 'blankTarget');
assert.equal(parseEducationalScenarioRequest('surplusTarget', {
  revenueSharePercent: '50',
  surplusTarget: '-5',
}).reason, 'negativeTarget');
assert.equal(parseEducationalScenarioRequest('surplusTarget', {
  revenueSharePercent: '50',
  surplusTarget: '0',
}).ok, true);
assert.equal(parseEducationalScenarioRequest('pitReduction', { pitReduction: '' }).reason, 'blankSingleLine');
assert.equal(parseEducationalScenarioRequest('pitReduction', { pitReduction: '-1' }).reason, 'receiptIncrease');
assert.equal(parseEducationalScenarioRequest('pitReduction', { pitReduction: '0' }).ok, true);
assert.equal(parseEducationalScenarioRequest('chtExpansion', { chtExpansion: '' }).reason, 'blankSingleLine');
assert.equal(parseEducationalScenarioRequest('chtExpansion', { chtExpansion: '-2' }).reason, 'transferCut');
assert.equal(parseEducationalScenarioRequest('chtExpansion', { chtExpansion: '0' }).ok, true);

console.log('Educational preset canonical checks passed');
