import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  calculateFederalTax,
  calculateQuebecTax,
} from '../../src/domains/calculator/utils/federalQuebecTax.js';

const reference = JSON.parse(readFileSync(new URL('./Fiscal-Insights-tax-2023-2026.json', import.meta.url), 'utf8'));
const brackets = (year, region) =>
  reference.brackets[year][region].map(([limit, rate]) => ({ upTo: limit ?? Infinity, rate: rate / 10000 }));

function federal(year, amounts) {
  const { bpaMax, bpaMin, phaseStart, phaseEnd, employmentCap, medicalCeiling } = reference.parameters[year].federal;
  return calculateFederalTax({
    year,
    region: 'ON',
    params: {
      federalBrackets: brackets(year, 'FED'),
      federalBasicPersonalAmount: bpaMax,
      bpaPhaseOut: { start: phaseStart, end: phaseEnd, floor: bpaMin },
      credits: { employmentAmount: employmentCap, medicalExpensesThreshold: medicalCeiling },
    },
    ...amounts,
  });
}

function quebec(year, amounts) {
  return calculateQuebecTax({ year, brackets: brackets(year, 'QC'), bpa: reference.parameters[year].regionalBpaMax.QC,
    ...amounts });
}

const columns = (result, keys) => keys.map((key) => result[key]);

test('Federal 2025 reproduces the Ontario T1 lines at $80,000 and $120,000', () => {
  for (const { salaryCAD, expectedCents: e } of reference.examples.ontario2025.cases) {
    const result = federal(2025, {
      netIncome: e.taxableIncome / 100,
      taxableIncome: e.taxableIncome / 100,
      employmentIncome: salaryCAD,
      pensionCredit: e.cppBase / 100,
      eiCredit: e.ei / 100,
    });
    assert.deepEqual(columns(result, ['gross', 'credits', 'base', 'tax', 'abatement']),
      [e.federalTaxGross / 100, e.federalTaxCredits / 100, e.federalTax / 100, e.federalTax / 100, 0]);
  }
});

test('Federal BPA and medical thresholds use net income; employment credit uses employment only', () => {
  const result = federal(2025, {
    netIncome: 215648, taxableIncome: 30000, employmentIncome: 500, medicalExpenses: 3000,
  });
  assert.deepEqual(columns(result, ['basicPersonalAmount', 'employmentAmount', 'medicalThreshold', 'medicalAmount']),
    [15333.50, 500, 2834, 166]);
  assert.equal(federal(2025, { netIncome: 40000, taxableIncome: 20000 }).employmentAmount, 0);
  assert.equal(federal(2025, { netIncome: 40000, taxableIncome: 20000 }).medicalThreshold, 1200);
});

test('Federal line 34990 follows the printed worksheet and enacted 2026 rate; excludes dividend credit', () => {
  const facts = { netIncome: 150000, taxableIncome: 150000 };
  assert.equal(federal(2024, { ...facts, medicalExpenses: 53000 }).topUpCredit, 0);
  assert.equal(federal(2025, { ...facts, medicalExpenses: 52834 }).topUpCredit, 43.79);
  assert.equal(federal(2026, { ...facts, medicalExpenses: 52890 }).topUpCredit, 79.26);
  assert.equal(federal(2025, { ...facts, eligibleDividends: 50000 }).topUpCredit, 0);
  assert.equal(federal(2025, { ...facts, medicalExpenses: 44080 }).topUpCredit, 0);
});

test('Dividend credits use taxable amounts federally and cash amounts in Québec, and cannot create a refund', () => {
  const facts = { netIncome: 40000, taxableIncome: 40000 };
  const eligible = federal(2025, { ...facts, eligibleDividends: 1000 });
  const ordinary = federal(2025, { ...facts, ineligibleDividends: 1000 });
  assert.deepEqual(columns(eligible, ['eligibleTaxableDividends', 'dividendCredit']), [1380, 207.27]);
  assert.deepEqual(columns(ordinary, ['ineligibleTaxableDividends', 'dividendCredit']), [1150, 103.85]);
  assert.equal(quebec(2025, { ...facts, eligibleDividends: 1000 }).dividendCredit, 161.46);
  assert.equal(quebec(2025, { ...facts, ineligibleDividends: 1000 }).dividendCredit, 39.33);
  const low = { netIncome: 2530, taxableIncome: 2530, eligibleDividends: 1000, ineligibleDividends: 1000 };
  for (const result of [federal(2025, { ...low, region: 'QC' }), quebec(2025, low)]) {
    assert.equal(result.tax, 0);
    assert.equal(result.credits, result.gross);
  }
});

test('Québec $80,000 standard employee reconciles each annual return', () => {
  // Independently calculated from the T1 and TP-1 lines in federal-quebec-sources.md.
  const cases = [
    { year: 2023, enhanced: 631, qppBase: 3407.40, ei: 781.05, qpip: 395.20,
      federalLines: [13335.90, 3142.75, 10193.15, 1681.87, 8511.28],
      quebecLines: [1315, 78054, 12366.51, 2405.62, 9960.89, 0, 9960.89] },
    { year: 2024, enhanced: 838, qppBase: 3510, ei: 834.24, qpip: 395.20,
      federalLines: [13155.53, 3281.62, 9873.91, 1629.20, 8244.71],
      quebecLines: [1380, 77782, 12189.58, 2527.84, 9661.74, 0, 9661.74] },
    { year: 2025, enhanced: 1026, qppBase: 3661.20, ei: 860.67, qpip: 395.20,
      federalLines: [12747.18, 3264.98, 9482.20, 1564.56, 7917.64],
      quebecLines: [1420, 77554, 12072.51, 2599.94, 9472.57, 0, 9472.57] },
    { year: 2026, enhanced: 927, qppBase: 3768.30, ei: 895.70, qpip: 344,
      federalLines: [12405.97, 3214.54, 9191.43, 1516.59, 7674.84],
      quebecLines: [1450, 77623, 12031.12, 2653.28, 9377.84, 0, 9377.84] },
  ];
  for (const { year, enhanced, qppBase, ei, qpip, federalLines, quebecLines } of cases) {
    const facts = { netIncome: 80000 - enhanced, taxableIncome: 80000 - enhanced, employmentIncome: 80000 };
    const federalFacts = { ...facts, region: 'QC', pensionCredit: qppBase, eiCredit: ei, qpipCredit: qpip };
    assert.deepEqual(columns(federal(year, federalFacts), ['gross', 'credits', 'base', 'abatement', 'tax']),
      federalLines, `Federal ${year}`);
    assert.deepEqual(columns(quebec(year, facts), [
      'workerDeduction', 'taxableIncome', 'gross', 'credits', 'base', 'healthServicesFund', 'tax',
    ]), quebecLines, `Québec ${year}`);
    assert.equal(federal(year, { ...federalFacts, qualifiesForQuebecAbatement: false }).tax, federalLines[2]);
  }
});

test('Québec work and family medical adjustments do not carry to federal income', () => {
  const facts = { netIncome: 35000, taxableIncome: 32000, employmentIncome: 14000, selfEmploymentIncome: 6000 };
  const qc = quebec(2025, { ...facts, maritalStatus: 'married', spouseNetIncome: 10000,
    quebecIncomeAdjustment: -100, medicalExpenses: 4000 });
  assert.deepEqual(columns(qc, ['workerDeduction', 'netIncome', 'taxableIncome', 'medicalThreshold', 'medicalCredit']),
    [1200, 33700, 30700, 1311, 537.80]);
  assert.equal(federal(2025, { ...facts, region: 'QC' }).taxableIncome, 32000);
  assert.equal(quebec(2025, { ...facts, selfEmploymentIncome: -12000 }).workerDeduction, 840);
});

test('Québec Schedule B parts A and C reproduce the published 2025 medical expenses example', () => {
  // CRA's "Claiming amounts for caregivers and home accessibility expenses"
  // shows Schedule B lines 10 ($33,265), 12 ($15,000), 36 ($1,510), 39
  // ($1,447.95) and 40 ($62.05). TP-1 line 389 then credits 20% = $12.41.
  const result = quebec(2025, {
    netIncome: 33265, taxableIncome: 33265, maritalStatus: 'Married or Common-Law',
    medicalExpenses: 1510, spouseNetIncome: 15000,
  });
  assert.deepEqual(columns(result, ['medicalThreshold', 'medicalAmount', 'medicalCredit']),
    [1447.95, 62.05, 12.41]);
});

test('Québec line 381 distinguishes missing spouse income, zero and no spouse in all years', () => {
  const facts = { netIncome: 40000, taxableIncome: 40000, medicalExpenses: 4000 };
  const keys = ['medicalThreshold', 'medicalAmount', 'medicalCredit'];
  for (const year of [2023, 2024, 2025, 2026]) {
    const calculate = inputs => columns(quebec(year, { ...facts, ...inputs }), keys);
    for (const maritalStatus of ['married', 'Married or Common-Law', '', 'separated', 'widowed']) {
      for (const spouseNetIncome of [undefined, null, '', -1, NaN, Infinity]) {
        assert.deepEqual(calculate({ maritalStatus, spouseNetIncome }), [null, 0, 0]);
      }
    }
    for (const maritalStatus of ['single', 'Divorced']) {
      assert.deepEqual(calculate({ maritalStatus, spouseNetIncome: 10000 }), [1200, 2800, 560]);
    }
    assert.deepEqual(calculate({ maritalStatus: 'married', spouseNetIncome: 0 }), [1200, 2800, 560]);
    assert.deepEqual(calculate({ maritalStatus: 'married', spouseNetIncome: 30000 }), [2100, 1900, 380]);
    assert.deepEqual(calculate({ maritalStatus: 'married', spouseNetIncome: 160000 }), [6000, 0, 0]);
    for (const maritalStatus of ['', 'separated', 'widowed']) {
      assert.deepEqual(calculate({ maritalStatus, spouseNetIncome: 30000 }), [null, 0, 0]);
      assert.deepEqual(calculate({ maritalStatus, hadSpouse: true }), [null, 0, 0]);
      assert.deepEqual(calculate({ maritalStatus, hadSpouse: true, spouseNetIncome: 30000 }), [2100, 1900, 380]);
      assert.deepEqual(calculate({ maritalStatus, hadSpouse: false, spouseNetIncome: 30000 }), [1200, 2800, 560]);
    }
  }
});

test('Québec line 381 relief does not produce a refund or change the federal medical credit', () => {
  const facts = { netIncome: 40000, taxableIncome: 40000, region: 'QC', maritalStatus: 'married',
    medicalExpenses: 50000, spouseNetIncome: 0 };
  assert.equal(quebec(2025, facts).base, 0);
  assert.deepEqual(federal(2025, facts), federal(2025, { ...facts, spouseNetIncome: 100000 }));
});

test('Individual Québec Schedule F is added after non-refundable credits', () => {
  const facts = { netIncome: 0, taxableIncome: 0 };
  for (const [year, lower, upper] of [
    [2023, 16780, 58350], [2024, 17630, 61315], [2025, 18130, 63060], [2026, 18500, 64355],
  ]) {
    for (const [healthServicesFundIncome, expected] of [
      [lower, 0], [lower + 100, 1], [upper - 100, 150], [upper, 150], [upper + 100, 151], [upper + 100000, 1000],
    ]) {
      const actual = quebec(year, { ...facts, healthServicesFundIncome });
      assert.deepEqual(columns(actual, ['base', 'healthServicesFund', 'tax']), [0, expected, expected]);
    }
  }
  const mixed = quebec(2025, { ...facts, employmentIncome: 80000, selfEmploymentIncome: 10000,
    eligibleDividends: 3000, ineligibleDividends: 1000, taxableCapitalGains: 3000, otherIncome: 3000,
    healthServicesFundDeduction: 1000 });
  assert.deepEqual(columns(mixed, ['healthServicesFundIncome', 'healthServicesFund']), [19000, 8.70]);
  assert.equal(quebec(2025, { ...facts, selfEmploymentIncome: 50000, healthServicesFundIncome: 0 }).healthServicesFund, 0);
});
