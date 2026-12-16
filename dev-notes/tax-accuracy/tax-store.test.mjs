import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createPinia, setActivePinia } from 'pinia';
import { employeeCases } from './employee-reference.mjs';

register('./resolve-store.mjs', import.meta.url);
const { useYearStore } = await import('../../src/domains/calculator/store/year.js');
const { useCalculatorStore } = await import('../../src/domains/calculator/store/calculator.js');
const { useSalaryStore } = await import('../../src/domains/calculator/store/salary.js');
const { getTaxParams, getProvincialBrackets } = await import('../../src/domains/calculator/constants/annualParameters.js');
const { calculateBracketTax } = await import('../../src/domains/calculator/utils/taxCalculations.js');
const reference = JSON.parse(readFileSync(new URL('./Fiscal-Insights-tax-2023-2026.json', import.meta.url)));

const cents = number => Math.round(number * 100);
const byCode = {
  AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick',
  NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', NT: 'Northwest Territories',
  NU: 'Nunavut', ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec',
  SK: 'Saskatchewan', YT: 'Yukon',
};
const stored = new Map();
Object.defineProperty(global, 'localStorage', {
  configurable: true,
  value: { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) },
});

function fresh() {
  stored.clear();
  setActivePinia(createPinia());
  return { years: useYearStore(), tax: useCalculatorStore(), salary: useSalaryStore() };
}

test('income-year IDs persist and stay distinct from filing year and budget fiscal year', () => {
  const { years } = fresh();
  assert.equal(years.selectedTaxYear, '2025');
  for (const [year, { filingYear }] of Object.entries(reference.parameters)) {
    years.setSelectedTaxYear(year);
    assert.equal(years.filingYear, String(filingYear));
    assert.equal(years.rateYear, year);
    assert.equal(years.provisional, year === '2026');
  }
  assert.equal(years.budgetYear, '2025-26');
  setActivePinia(createPinia());
  assert.equal(useYearStore().selectedTaxYear, '2026');
  assert.throws(() => getTaxParams('2027'), /Unsupported income year/);
  assert.throws(() => getProvincialBrackets('2026', 'XX'), /Unsupported province/);
});

test('annual extras are counted once; equal annual and bi-weekly salaries produce the same return', () => {
  const { tax, salary } = fresh();
  tax.setSelectedRegion('Ontario');
  tax.setIncome(78000);
  tax.setOtherIncome(8000);
  tax.setSelfEmploymentIncome(10000);
  tax.setEligibleDividends(1000);
  tax.setIneligibleDividends(500);
  tax.setCapitalGainsBeforeJune25(2000);
  tax.setCapitalGainsAfterJune25(4000);
  tax.setRrspDeduction(32000);
  tax.setMedicalExpenses(12000);
  const annual = tax.annualIncome;
  const annualTax = tax.totalTaxPerPeriod;
  assert.equal(annual.grossCash, 103500);
  assert.equal(annual.totalIncome, 100955);
  assert.equal(annual.employmentIncome, 78000);
  // Employment uses the first ceiling and $6,700 of CPP2 earnings. The
  // business pays both shares only on the remaining $3,200 of CPP2 room.
  assert.equal(annual.pension, 4558.10);
  assert.equal(annual.ei, 1077.48);
  assert.equal(tax.annualIncome.taxableIncome, 67753);
  salary.selectSalaryRate('Bi-weekly');
  tax.setIncome(3000);
  assert.deepEqual(tax.annualIncome, annual);
  assert.equal(cents(tax.totalTaxPerPeriod * 26), cents(annualTax));
});

test('zero, unearned income, Québec switch and reset do not leak stale deductions', () => {
  const { tax } = fresh();
  tax.setSelectedRegion('Quebec');
  tax.setIncome(0);
  assert.equal(tax.grossCashPerPeriod, 0);
  assert.equal(tax.totalTaxPerPeriod, 0);
  assert.equal(tax.netIncomeAfterCreditsPerPeriod, 0);
  tax.setOtherIncome(60000);
  assert.equal(tax.annualIncome.pension, 0);
  assert.equal(tax.annualIncome.ei, 0);
  assert.equal(tax.annualIncome.qpip, 0);
  tax.setIncome(80000);
  assert.equal(tax.annualIncome.qpip, 395.2);
  tax.setSelectedRegion('Ontario');
  assert.equal(tax.qpipContributionPerPeriod, 0);
  tax.setMedicalExpenses(12000);
  tax.resetCalculator();
  assert.equal(tax.medicalExpenses, undefined);
  assert.equal(tax.grossCashPerPeriod, 0);
});

test('all 56 verified annual schedules: exact bands and both sides of 213 finite thresholds', () => {
  let probes = 0;
  for (const [year, schedules] of Object.entries(reference.brackets)) {
    for (const [region, original] of Object.entries(schedules)) {
      // Final MB428 (2025) and the continued freeze (2026) supersede the
      // original CRA summary values. See annual-sources.md.
      const expected = region === 'MB' && Number(year) >= 2025
        ? [[47000, 1080], [100000, 1275], [null, 1740]]
        : original;
      const actual = region === 'FED'
        ? getTaxParams(year).federalBrackets
        : getProvincialBrackets(year, region);
      assert.deepEqual(actual.map(({ rate, upTo }) => [Number.isFinite(upTo) ? upTo : null, Math.round(rate * 10000)]), expected);
      const points = [0, 100000, 2000000, ...expected.slice(0, -1).flatMap(([cap]) => [cap - 1, cap, cap + 1])];
      for (const point of points) {
        // An independent sum of incremental rate increases.
        const gross = expected.reduce(
          (sum, [, bp], i) => sum + (i === 0 ? point * bp
            : Math.max(0, point - expected[i - 1][0]) * (bp - expected[i - 1][1])),
          0,
        ) / 10000;
        assert.ok(Math.abs(calculateBracketTax(point, actual) - gross) < 1e-8, `${year} ${region}: ${point}`);
        probes++;
      }
    }
  }
  assert.equal(probes, 807);
});

function compareLines(context, actual, expected, tolerance = 0) {
  const actualCents = Object.fromEntries(Object.entries(actual).map(([line, value]) => [line, cents(value)]));
  const difference = Object.fromEntries(Object.entries(expected).map(([line, value]) => [line, actualCents[line] - value]));
  if (process.env.TAX_SHOW_COMPARISON === '1') console.log(JSON.stringify({ context, expected, actual: actualCents, difference }));
  for (const [line, delta] of Object.entries(difference)) {
    assert.ok(Math.abs(delta) <= tolerance, `${context} ${line}: expected ${expected[line]}¢, actual ${actualCents[line]}¢, difference ${delta}¢`);
  }
}

for (const { year, region, salaryCAD, expectedCents } of employeeCases) {
  test(`actual store: ${year} ${region}, standard $80,000 employee`, () => {
    const { tax, years } = fresh();
    years.setSelectedTaxYear(String(year));
    tax.setSelectedRegion(byCode[region]);
    tax.setMaritalStatus('Single');
    tax.setIncome(salaryCAD);
    const { annualIncome: income, federalReturn: federal, regionalReturn: local } = tax;
    // The projected NL column rounds the base first; the calculator keeps
    // unrounded slices until the final 2026 return establishes the convention.
    const tolerance = year === 2026 && region === 'NL' ? 1 : 0;
    compareLines(`${year} ${region}`, {
      grossIncome: income.grossCash,
      pensionBase: income.pensionBreakdown.cppBase,
      pensionFirstAdditional: income.pensionBreakdown.cppFirstAdditional,
      pensionSecondAdditional: income.pensionBreakdown.cpp2,
      pension: income.pension, ei: income.ei, qpip: income.qpip,
      enhancedDeduction: income.enhancedDeduction,
      federalTaxableIncome: income.taxableIncome,
      regionalTaxableIncome: local.taxableIncome ?? income.taxableIncome,
      qcWorkerDeduction: local.workerDeduction ?? 0,
      federalTaxGross: federal.gross, federalTaxCredits: federal.credits,
      federalTaxBeforeAbatement: federal.base, quebecAbatement: federal.abatement, federalTax: federal.tax,
      regionalTaxGross: local.gross, regionalTaxCredits: local.credits,
      regionalTaxBeforeAdjustments: local.base,
      ontarioSurtaxTier1: local.surtaxTier1 ?? 0, ontarioSurtaxTier2: local.surtaxTier2 ?? 0,
      ontarioHealthPremium: local.healthPremium ?? 0,
      regionalTax: local.tax,
      combinedDeductions: tax.totalTaxPerPeriod, takeHome: tax.netIncomeAfterCreditsPerPeriod,
    }, expectedCents, tolerance);
  });
}

for (const { salaryCAD, expectedCents } of reference.examples.ontario2025.cases) {
  test(`Ontario 2025 assignment: compare every line for $${salaryCAD}`, () => {
    const { tax } = fresh();
    tax.setSelectedRegion('Ontario');
    tax.setIncome(salaryCAD);
    const { annualIncome: income, federalReturn: federal, regionalReturn: ontario } = tax;
    compareLines(`Ontario 2025 $${salaryCAD}`, {
      cppBase: income.pensionBreakdown.cppBase,
      cppFirstAdditional: income.pensionBreakdown.cppFirstAdditional,
      cpp2: income.pensionBreakdown.cpp2,
      cppTotal: income.pension,
      ei: income.ei,
      enhancedDeduction: income.enhancedDeduction,
      taxableIncome: income.taxableIncome,
      federalTaxGross: federal.gross, federalTaxCredits: federal.credits, federalTax: federal.tax,
      ontarioTaxGross: ontario.gross, ontarioTaxCredits: ontario.credits, ontarioBase: ontario.base,
      ontarioSurtaxTier1: ontario.surtaxTier1, ontarioSurtaxTier2: ontario.surtaxTier2,
      ontarioHealthPremium: ontario.healthPremium, ontarioTax: ontario.tax,
      combinedDeductions: tax.totalTaxPerPeriod, takeHome: tax.netIncomeAfterCreditsPerPeriod,
    }, expectedCents);
  });
}

test('integrated federal dividend credit uses cash inputs exactly once', () => {
  for (const example of reference.examples.dividends.cases) {
    const { tax } = fresh();
    tax.setSelectedRegion('Ontario');
    tax.setIncome(80000);
    const original = tax.annualIncome.totalIncome;
    tax.setEligibleDividends(example.eligibleCash);
    tax.setIneligibleDividends(example.otherThanEligibleCash);
    assert.equal(tax.annualIncome.totalIncome - original, example.taxable);
    assert.equal(tax.federalReturn.dividendCredit, example.credit);
  }
});
