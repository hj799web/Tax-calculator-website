import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { projectReference, publishedShockValue } from '../../src/domains/budget/utils/referenceProjection.js';
import {
  isEmptyPlan,
  carryForwardFingerprint,
  carryPreviewIsCurrent,
  parseProjectionShare,
  previewHistoricalCarryForward,
  projectionPayload,
  projectionShareQuery,
  setInterestMode,
  setPlanDelta,
  validateProjectionPayload,
} from '../../src/domains/budget/utils/projectionPlan.js';
import { validateEconomicReference, validateStatcanGdp } from '../../src/domains/budget/data/projectionModel.js';
import { historicalGdpComparison } from '../../src/domains/budget/utils/gdpComparison.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const statcan = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/statcanNominalGdp20261130.json'), 'utf8'));
const appData = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/economicReference2026.json'), 'utf8'));
const fixture = JSON.parse(readFileSync(join(root, 'tests/fiscal/economic-reference-2026-11-05.json'), 'utf8'));
const actuals = JSON.parse(readFileSync(join(root, 'src/domains/budget/data/federalActuals2026.json'), 'utf8'));

assert.equal(validateEconomicReference(appData).length, 0);
assert.equal(validateStatcanGdp(statcan).length, 0);
assert.match(fixture.independence, /not loaded from the application dataset/);
assert.deepEqual(appData.baseline, fixture.baseline);
assert.deepEqual(appData.scenarios, fixture.scenarios);
assert.deepEqual(appData.publishedSensitivity, fixture.publishedSensitivity);

const sourceBefore = JSON.stringify(appData);
const neutral = projectReference(appData, {});
assert.equal(JSON.stringify(appData), sourceBefore, 'source fixture stays immutable');

const expected = [
  [2027, -62.3, 1366.5, 39.9],
  [2028, -62.5, 1429.0, 40.2],
  [2029, -57.6, 1486.6, 40.4],
  [2030, -53.4, 1540.1, 40.3],
  [2031, -52.9, 1593.0, 40.1],
];
neutral.forEach((year, index) => {
  assert.equal(year.fiscalYearEnd, expected[index][0]);
  assert.equal(year.signedBalance, expected[index][1]);
  assert.equal(year.closingFederalDebt, expected[index][2]);
  assert.equal(Number(year.debtToGdpPercent.toFixed(1)), expected[index][3]);
  assert.equal(year.kind, 'publishedForecast');
  assert.equal(year.incrementalInterest, 0);
});
assert.equal(neutral[0].openingFederalDebt, actuals.years.find(year => year.year === 2026).closingFederalDebt / 1000);
assert.ok(Math.abs(neutral[0].otherDebtAdjustment + 1.914) < 1e-9);
assert.equal(Number(neutral[1].balanceRoundingResidual.toFixed(1)), 0.1);
assert.equal(Number(neutral[4].balanceRoundingResidual.toFixed(1)), 0.1);
assert.equal(neutral[0].netActuarialLossesGains, -0.4);

const oneOff = projectReference(appData, { annual: { 2027: { program: { otherDirectProgramExpenses: 10 } } } });
assert.equal(oneOff[0].signedBalance, -72.3);
assert.equal(oneOff[0].closingFederalDebt, 1376.5);
assert.equal(oneOff[4].closingFederalDebt, 1603);
assert.equal(oneOff[1].deltaProgram, 0);
assert.equal(oneOff[0].kind, 'illustrativePlan');
assert.equal(oneOff[1].kind, 'illustrativePlan');
assert.equal(oneOff[4].kind, 'illustrativePlan');
assert.equal(oneOff[1].debtDelta, 10);
assert.equal(oneOff[1].closingFederalDebt, 1439);
assert.notEqual(Number(oneOff[1].debtToGdpPercent.toFixed(1)), 40.2);

const recurringUp = projectReference(appData, { recurring: { program: { otherDirectProgramExpenses: 10 } } });
assert.equal(recurringUp[4].closingFederalDebt, 1643);
const recurringDown = projectReference(appData, { recurring: { program: { otherDirectProgramExpenses: -10 } } });
assert.equal(recurringDown[4].closingFederalDebt, 1543);

const override = projectReference(appData, {
  recurring: { program: { otherDirectProgramExpenses: 10 } },
  annual: { 2028: { program: { otherDirectProgramExpenses: 0 } } },
});
assert.equal(override[0].deltaProgram, 10);
assert.equal(override[1].deltaProgram, 0);
assert.equal(override[4].closingFederalDebt, 1633);

const pit = projectReference(appData, { annual: { 2027: { revenue: { personalIncomeTax: 25.87 } } } });
assert.equal(Number(pit[0].signedBalance.toFixed(2)), -36.43);
assert.equal(Number(pit[0].closingFederalDebt.toFixed(2)), 1340.63);

const cht = projectReference(appData, { annual: { 2027: { program: { canadaHealthTransfer: -57.4 } } } });
assert.equal(Number(cht[0].signedBalance.toFixed(1)), -4.9);

const surplus = projectReference(appData, { annual: { 2027: { revenue: { personalIncomeTax: 100 } } } });
assert.equal(surplus[0].signedBalance, 37.7);
assert.equal(surplus[0].closingFederalDebt, 1266.5);

const proxy = projectReference(appData, {
  annual: { 2027: { program: { otherDirectProgramExpenses: 10 } } },
  interestMode: 'incrementalProxy',
});
assert.equal(proxy[0].incrementalInterest, 0);
assert.equal(proxy[1].incrementalInterest, 0.38);
assert.equal(proxy[4].closingFederalDebt, 1604.56417410792);

const savings = projectReference(appData, {
  recurring: { program: { otherDirectProgramExpenses: -10 } },
  interestMode: 'incrementalProxy',
});
assert.ok(savings[1].incrementalInterest < 0);

assert.throws(() => projectReference(appData, { annual: { 2027: { revenue: { personalIncomeTax: NaN } } } }));
assert.throws(() => projectReference(appData, { annual: { 2027: { revenue: { otherTaxes: 1 } } } }));
assert.throws(() => projectReference(appData, { annual: { 2026: { program: { otherDirectProgramExpenses: 1 } } } }));
assert.throws(() => projectReference(appData, { annual: { 2027: { program: { otherDirectProgramExpenses: 151 } } } }));
assert.throws(() => projectReference(appData, { interestMode: 'fullRefi' }));

assert.equal(publishedShockValue([-5.6, -5.9, -6.4], 1), -5.6);
assert.equal(publishedShockValue([-5.6, -5.9, -6.4], 3), null);
assert.equal(publishedShockValue([-5.6, -5.9, -6.4], 5), null);

const plan = setPlanDelta({}, {
  scope: 'annual',
  year: 2027,
  type: 'program',
  id: 'otherDirectProgramExpenses',
  value: 10,
}, appData);
assert.equal(validateProjectionPayload(projectionPayload(plan), appData).annual['2027'].program.otherDirectProgramExpenses, 10);
assert.equal(validateProjectionPayload({ ...projectionPayload(plan), interestMode: 'incrementalProxy' }, appData), null);
assert.equal(validateProjectionPayload({ ...projectionPayload(plan), extra: true }, appData), null);
assert.equal(validateProjectionPayload({ ...projectionPayload(plan), plan: undefined }, appData), null);
assert.equal(validateProjectionPayload({ ...projectionPayload(plan), forecastVintage: '2020-01-01' }, appData), null);
assert.equal(validateProjectionPayload({
  ...projectionPayload(plan),
  plan: { ...projectionPayload(plan).plan, recurring: { revenue: [], program: {} } },
}, appData), null);
assert.equal(validateProjectionPayload({
  ...projectionPayload(plan),
  plan: { ...projectionPayload(plan).plan, annual: { 2027: 'bad' } },
}, appData), null);
assert.equal(validateProjectionPayload({
  ...projectionPayload(plan),
  plan: { annual: {}, interestMode: 'referenceOnly' },
}, appData), null);
assert.equal(validateProjectionPayload({
  ...projectionPayload(plan),
  plan: {
    ...projectionPayload(plan).plan,
    annual: { 2027: { program: { otherDirectProgramExpenses: 10 }, extra: 1 } },
  },
}, appData), null);
assert.equal(validateProjectionPayload({
  ...projectionPayload(plan),
  plan: {
    ...projectionPayload(plan).plan,
    annual: { 2027: { program: { otherDirectProgramExpenses: '10' } } },
  },
}, appData), null);

const proxyPlan = setInterestMode(plan, 'incrementalProxy', appData);
assert.equal(proxyPlan.interestMode, 'incrementalProxy');
assert.equal(validateProjectionPayload(projectionPayload(proxyPlan), appData).interestMode, 'incrementalProxy');
assert.equal(isEmptyPlan({ interestMode: 'incrementalProxy', recurring: {}, annual: {} }), false);
assert.equal(isEmptyPlan({ recurring: {}, annual: { 2027: { program: { otherDirectProgramExpenses: 0 } } } }), false);

const share = projectionShareQuery(plan);
assert.equal(parseProjectionShare(share, appData).plan.annual['2027'].program.otherDirectProgramExpenses, 10);
assert.equal(parseProjectionShare({ ...share, pr_r_otherTaxes: '1' }, appData), null);
assert.equal(parseProjectionShare({ pv: '1' }, appData), null);
const proxyShare = projectionShareQuery(proxyPlan);
assert.equal(proxyShare.pi, 'incrementalProxy');
assert.equal(parseProjectionShare(proxyShare, appData).plan.interestMode, 'incrementalProxy');
assert.equal(parseProjectionShare({ ...proxyShare, pi: 'fullRefi' }, appData), null);

const historicalStore = {
  currentYear: 2026,
  revenueSources: {
    personalIncomeTax: { rate: 1.1, actualAmount: 247.735 },
    energyTaxes: { rate: 1, actualAmount: 5.719 },
    otherExciseTaxes: { rate: 1, actualAmount: 7.365 },
  },
  spendingCategories: {
    majorTransfersToGovernments: {
      isGroup: true,
      children: {
        fiscalArrangements: { adjustmentFactor: 0.9, actualAmount: 31.703 },
        canadaHealthTransfer: { adjustmentFactor: 1, actualAmount: 54.0 },
      },
    },
    directProgramExpensesGroup: {
      isGroup: true,
      children: {
        ops_health: { adjustable: true, adjustmentFactor: 1, actualAmount: 1 },
      },
    },
  },
};
const preview = previewHistoricalCarryForward(historicalStore, appData);
assert.equal(preview.allowed, true);
assert.equal(Number(preview.mapped.revenue.personalIncomeTax.toFixed(6)), Number((247.735 * 0.1).toFixed(6)));
assert.equal(preview.lines[0].id, 'personalIncomeTax');
assert.equal(Number(preview.lines[0].delta.toFixed(6)), Number((247.735 * 0.1).toFixed(6)));
assert.equal(preview.years[0].kind, 'illustrativePlan');
assert.equal(preview.openingDebtUnchanged, 1306.114);
assert.deepEqual(preview.unsupported, ['fiscalArrangements']);
assert.equal(previewHistoricalCarryForward({ ...historicalStore, currentYear: 2025 }, appData).allowed, false);
assert.equal(carryPreviewIsCurrent(preview, historicalStore, 'referenceOnly'), true);
const changedStore = {
  ...historicalStore,
  revenueSources: {
    ...historicalStore.revenueSources,
    personalIncomeTax: { rate: 1.2, actualAmount: 247.735 },
  },
};
assert.notEqual(carryForwardFingerprint(changedStore), preview.fingerprint);
assert.equal(carryPreviewIsCurrent(preview, changedStore, 'referenceOnly'), false);
assert.equal(
  Number(previewHistoricalCarryForward(changedStore, appData).mapped.revenue.personalIncomeTax.toFixed(6)),
  Number((247.735 * 0.2).toFixed(6)),
);
assert.equal(
  Number(preview.plan.recurring.revenue.personalIncomeTax.toFixed(6)),
  Number((247.735 * 0.1).toFixed(6)),
);

const comparison = historicalGdpComparison(actuals.years, statcan.years);
const year2024 = comparison.find(year => year.fiscalYearEnd === 2024);
assert.equal(year2024.publishedDebtToGdpPercent, 41.7);
assert.equal(Number(year2024.recomputedDebtToGdpPercent.toFixed(4)), 41.7538);
assert.equal(Number(year2024.recomputedDebtToGdpPercent.toFixed(1)), 41.8);
assert.equal(comparison.find(year => year.fiscalYearEnd === 2026).publishedDebtToGdpPercent, 40.2);

console.log('reference projection mathematical checks passed');
