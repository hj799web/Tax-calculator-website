import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { calculateAnnualIncome } from '../../src/domains/calculator/utils/annualIncome.js';
import { validateStoreAction } from '../../src/utils/storeValidation.js';

const reference = JSON.parse(readFileSync(new URL('./Fiscal-Insights-tax-2023-2026.json', import.meta.url)));

// Supply the annual parameters independently of the application's data binding.
function calculateFor(region, year, inputs) {
  const p = reference.parameters[year].employee;
  const qc = region === 'QC';
  return calculateAnnualIncome({
    region,
    year,
    contributions: {
      pensionPlan: {
        base: {
          [qc ? 'mpe' : 'ympe']: p.firstCeiling,
          ybe: p.exemption,
          rate: qc ? p.qppRate : p.cppRate,
          max: qc ? p.qppMaxFirst : p.cppMaxFirst,
          firstEnhancedRate: p.includedFirstEnhancedRate,
        },
        add: { rate: p.secondRate, min: p.firstCeiling, maxPensionableEarnings: p.secondCeiling, max: p.secondMax },
      },
      ei: { rate: qc ? p.qcEiRate : p.eiRate, max: qc ? p.qcEiMax : p.eiMax, maxInsurableEarnings: p.eiCeiling },
      qpip: qc ? { rate: p.qpipRate, max: p.qpipMax, maxInsurableEarnings: p.qpipCeiling } : undefined,
    },
    ...inputs,
  });
}

test('Ontario 2025 contribution and taxable income lines match the independent examples to the cent', () => {
  for (const { salaryCAD, expectedCents: e } of reference.examples.ontario2025.cases) {
    const result = calculateFor('ON', 2025, { salary: salaryCAD });
    const { cppBase, cppFirstAdditional, cpp2 } = result.pensionBreakdown;
    assert.deepEqual(
      [cppBase, cppFirstAdditional, cpp2, result.pension, result.ei, result.enhancedDeduction, result.taxableIncome],
      [e.cppBase, e.cppFirstAdditional, e.cpp2, e.cppTotal, e.ei, e.enhancedDeduction, e.taxableIncome].map(x => x / 100),
    );
    assert.equal(result.pensionCredit, 3356.10);
    assert.equal(result.eiCredit, 1077.48);
  }
});

test('reaching each year’s annual pension and insurance ceilings', () => {
  for (const year of [2023, 2024, 2025, 2026]) {
    const p = reference.parameters[year].employee;
    for (const region of ['ON', 'QC']) {
      const qc = region === 'QC';
      const result = calculateFor(region, year, { salary: 200000, selfEmploymentIncome: 200000 });
      assert.equal(result.pension, (qc ? p.qppMaxFirst : p.cppMaxFirst) + p.secondMax);
      assert.equal(result.pensionBreakdown.cpp2, p.secondMax);
      assert.equal(result.ei, qc ? p.qcEiMax : p.eiMax);
      assert.equal(result.qpip, qc ? p.qpipMax : 0);
    }
  }
});

test('salary alone multiplies by pay periods; cash and taxable amounts remain distinct', () => {
  const inputs = {
    selfEmploymentIncome: 10000, otherIncome: 2000, eligibleDividends: 1000,
    ineligibleDividends: 1000, capitalGains: 5000, rrspDeduction: 30000,
  };
  const annual = calculateFor('ON', 2025, { ...inputs, salary: 48000 });
  assert.deepEqual(annual, calculateFor('ON', 2025, { ...inputs, salary: 4000, periodMultiplier: 12 }));
  assert.deepEqual(
    [annual.grossCash, annual.totalIncome, annual.grossedUpEligibleDividends,
      annual.grossedUpIneligibleDividends, annual.taxableCapitalGains],
    [67000, 65030, 1380, 1150, 2500],
  );
  const investmentsOnly = calculateFor('QC', 2025, { ...inputs, selfEmploymentIncome: 0 });
  assert.deepEqual([investmentsOnly.pension, investmentsOnly.ei, investmentsOnly.qpip, investmentsOnly.taxableIncome],
    [0, 0, 0, 0]);
});

test('Schedule 8 mixed CPP uses the exemption and ceilings once and never doubles wage contributions', () => {
  const result = calculateFor('ON', 2025, { salary: 60000, selfEmploymentIncome: 30000 });
  assert.deepEqual(result.pensionBreakdown.employee, { base: 2796.75, firstAdditional: 565, secondAdditional: 0 });
  assert.deepEqual(result.pensionBreakdown.selfEmployed, { base: 1118.70, firstAdditional: 226, secondAdditional: 792 });
  assert.deepEqual([result.pension, result.pensionCredit, result.enhancedDeduction, result.pensionDeduction, result.netIncome],
    [5498.45, 3356.10, 1583, 2142.35, 87857.65]);
  const justOverExemption = calculateFor('ON', 2025, { salary: 2500, selfEmploymentIncome: 2000 });
  assert.equal(justOverExemption.pension, 119);
  const justOverFirstCeiling = calculateFor('ON', 2025, { salary: 1000, selfEmploymentIncome: 72000 });
  assert.equal(justOverFirstCeiling.pension, 4034.10 * 2 + 136);
});

test('ordinary EI refunds use employment only and include the short partial-refund band', () => {
  const cases = [
    { salary: 0, ei: 0, eiRefund: 0, eiCredit: 0 },
    { salary: 2000, ei: 0, eiRefund: 32.80, eiCredit: 0 },
    { salary: 2001, ei: 1, eiRefund: 31.82, eiCredit: 1 },
    { salary: 2033, ei: 33.34, eiRefund: 0, eiCredit: 33 },
    { salary: 5000, ei: 82, eiRefund: 0, eiCredit: 82 },
  ];
  for (const { salary, ei, eiCredit, eiRefund } of cases) {
    const result = calculateFor('ON', 2025, { salary, selfEmploymentIncome: 30000, otherIncome: 15000 });
    assert.deepEqual([result.ei, result.eiCredit, result.eiRefund], [ei, eiCredit, eiRefund]);
  }
});

test('Québec Schedule R uses the combined $2,000 minimum, employment room and the self-employed rate', () => {
  const below = calculateFor('QC', 2025, { salary: 1000, selfEmploymentIncome: 999 });
  assert.deepEqual([below.qpip, below.qpipRefund, below.qpipCredit], [0, 4.94, 0]);
  const at = calculateFor('QC', 2025, { salary: 1000, selfEmploymentIncome: 1000 });
  assert.deepEqual([at.ei, at.qpip, at.qpipDeduction, at.qpipCredit], [0, 13.72, 3.84, 9.88]);
  const capped = calculateFor('QC', 2025, { salary: 90000, selfEmploymentIncome: 20000 });
  assert.deepEqual([capped.qpip, capped.qpipCredit, capped.qpipDeduction], [514.84, 484.12, 30.72]);
  const self = calculateFor('QC', 2025, { selfEmploymentIncome: 50000 });
  assert.deepEqual([self.pension, self.pensionCredit, self.pensionDeduction, self.ei, self.qpip,
    self.qpipCredit, self.qpipDeduction, self.netIncome], [5952, 2511, 3441, 0, 439, 247, 192, 46367]);
  const self2026 = calculateFor('QC', 2026, { selfEmploymentIncome: 108680 });
  assert.deepEqual([self2026.pension, self2026.qpip, self2026.qpipCredit, self2026.qpipDeduction],
    [9790.60, 786.92, 442.90, 344.02]);
});

test('reject invalid selections and support a finite claimed RRSP deduction without an arbitrary cap', () => {
  assert.throws(() => calculateFor('INVALID', 2025, {}), /tax region/);
  assert.throws(() => calculateFor('QC', 2025, { year: 2022 }), /income year/);
  assert.throws(() => calculateFor('ON', 2025, { periodMultiplier: 0 }), /periodMultiplier/);
  assert.throws(() => calculateFor('ON', 2025, { rrspDeduction: NaN }), /rrspDeduction/);
  for (const valid of [undefined, 0, 60000.25]) {
    assert.equal(validateStoreAction('calculator', 'rrspDeduction', valid).valid, true);
  }
  for (const invalid of [-1, 1.001, NaN, Infinity, '0']) {
    assert.equal(validateStoreAction('calculator', 'rrspDeduction', invalid).valid, false);
  }
  assert.equal(validateStoreAction('calculator', 'selectedRegion', 'Ontario').valid, true);
  assert.equal(validateStoreAction('calculator', 'selectedRegion', 'Atlantis').valid, false);
});
