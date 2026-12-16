import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { calculateRegionalTax } from '../../src/domains/calculator/utils/regionalTax.js';

const assignment = JSON.parse(readFileSync(new URL('./Fiscal-Insights-tax-2023-2026.json', import.meta.url)));

function calculate(year, region, amounts) {
  // The enacted freeze applies instead of the indexed Manitoba schedule in the original assignment.
  const rates = region === 'MB' && year >= 2025
    ? [[47000, 1080], [100000, 1275], [null, 1740]]
    : assignment.brackets[year]?.[region];
  const brackets = rates?.map(([upTo, basisPoints]) => ({ upTo, rate: basisPoints / 10000 }));
  const { federal, regionalBpaMax } = assignment.parameters[year] ?? {};
  const params = {
    personalAmountMax: regionalBpaMax?.[region],
    phaseOut: region === 'YT' ? { start: federal.phaseStart, end: federal.phaseEnd, floor: federal.bpaMin } : undefined,
    employmentCap: federal?.employmentCap,
  };
  return calculateRegionalTax({ year, region, brackets, params, maritalStatus: 'Single', ...amounts });
}

const inCents = (dollars) => Math.round(dollars * 100);

// Independently evaluated from each year's Part A printed bases, BPA, line
// 58840 rate, and ON premium (2026: published annual marginal slices).
// Columns: gross tax, calculated standard credits, final regional tax, in cents.
const ordinaryEmployee = {
  AB: [[793690, 251289, 542401], [791620, 261516, 530104], [669740, 214053, 455687], [668330, 219292, 449038]],
  BC: [[490615, 81501, 409114], [482994, 85244, 397750], [478004, 87870, 390134], [503100, 100008, 403092]],
  MB: [[940113, 206560, 733553], [917666, 216503, 701163], [915269, 218307, 696962], [916531, 220563, 695968]],
  NB: [[891677, 155889, 735788], [878461, 162720, 715741], [869628, 167598, 702030], [866290, 172081, 694209]],
  NL: [[910400, 126219, 784181], [897301, 131236, 766065], [888809, 134855, 753954], [887426, 154308, 733118]],
  NS: [[1039018, 110815, 928203], [1035567, 112052, 923515], [1023628, 142201, 881427], [1020593, 145690, 874903]],
  NT: [[552093, 122242, 429851], [544181, 127674, 416507], [538874, 131426, 407448], [536920, 134759, 402161]],
  NU: [[402952, 88204, 314748], [394330, 92134, 302196], [388697, 94830, 293867], [386108, 97206, 288902]],
  ON: [[524380, 80754, 518626], [513403, 84161, 504242], [505779, 86762, 494017], [502565, 89039, 488526]],
  PE: [[1012016, 165384, 846632], [993851, 171448, 822403], [976283, 181294, 794989], [971901, 186604, 785297]],
  SK: [[892673, 228762, 663911], [885412, 238955, 646457], [880250, 251208, 629042], [879349, 262747, 616602]],
  YT: [[575588, 131161, 444427], [567204, 136990, 430214], [561591, 141015, 420576], [559497, 144611, 414886]],
};

for (const [region, fourYears] of Object.entries(ordinaryEmployee)) {
  for (const [index, expected] of fourYears.entries()) {
    const year = 2023 + index;
    test(`${region} ${year} $80,000 salary: gross, credits and net regional tax`, () => {
      const employmentIncome = 80000;
      const pensionCredit = [3123.45, 3217.50, 3356.10, 3519.45][index];
      const eiCredit = [1002.45, 1049.12, 1077.48, 1123.07][index];
      const taxableIncome = employmentIncome - [631, 838, 1026, 927][index];
      const result = calculate(year, region, {
        employmentIncome, pensionCredit, eiCredit, taxableIncome, netIncome: taxableIncome,
      });
      assert.deepEqual([result.gross, result.credits, result.tax].map(inCents), expected);
    });
  }
}

test('both 2025 Ontario assignment cases match all Form ON428 lines to the cent', () => {
  for (const { salaryCAD, expectedCents: e } of assignment.examples.ontario2025.cases) {
    const tax = calculate(2025, 'ON', {
      employmentIncome: salaryCAD, netIncome: e.taxableIncome / 100, taxableIncome: e.taxableIncome / 100,
      pensionCredit: e.cppBase / 100, eiCredit: e.ei / 100,
    });
    for (const [actual, expected] of Object.entries({
      gross: 'ontarioTaxGross', credits: 'ontarioTaxCredits', base: 'ontarioBase',
      surtaxTier1: 'ontarioSurtaxTier1', surtaxTier2: 'ontarioSurtaxTier2',
      healthPremium: 'ontarioHealthPremium', tax: 'ontarioTax',
    })) {
      assert.equal(inCents(tax[actual]), e[expected], `$${salaryCAD} ${actual}`);
    }
    assert.equal(tax.taxReduction, 0);
    assert.equal(tax.liftCredit, 0);
  }
});

test('Ontario applies dividend credit after surtax and LIFT before the health premium', () => {
  const high = calculate(2025, 'ON', {
    netIncome: 118926, taxableIncome: 118926, pensionCredit: 3356.10, eiCredit: 1077.48, eligibleDividends: 10000,
  });
  assert.equal(high.dividendCredit, 1380);
  assert.equal(high.surtaxTier1, 480.02);
  assert.equal(high.surtaxTier2, 289.12);
  assert.equal(high.tax, 8249.26);
  const lift = calculate(2025, 'ON', { employmentIncome: 30000, netIncome: 30000, taxableIncome: 30000 });
  assert.equal(lift.liftCredit, 871.28);
  assert.equal(lift.healthPremium, 300);
  assert.equal(lift.tax, 300);
  const basic = calculate(2025, 'ON', { netIncome: 18000, taxableIncome: 18000 });
  assert.equal(basic.taxReduction, 265.28);
  assert.equal(basic.tax, 0);
});

test('PEI applies its 2023 surtax after dividend credits and removes it in 2024', () => {
  const inputs = { netIncome: 130000, taxableIncome: 130000, eligibleDividends: 10000 };
  const historical = calculate(2023, 'PE', inputs);
  assert.equal(historical.dividendCredit, 1449);
  assert.equal(historical.surtaxTier1, 337.70);
  assert.equal(historical.tax, 16214.74);
  assert.equal(calculate(2024, 'PE', inputs).surtaxTier1, 0);
});

test('Alberta supplemental credit uses the indexed first-band threshold', () => {
  const inputs = { netIncome: 150000, taxableIncome: 150000, medicalExpenses: 80000 };
  const old = calculate(2024, 'AB', inputs);
  assert.equal(old.supplementalCredit, 0);
  const first = calculate(2025, 'AB', inputs);
  assert.equal(first.supplementalCredit, 788.78);
  assert.equal(first.tax, 5056.10);
  const indexed = calculate(2026, 'AB', inputs);
  assert.equal(indexed.supplementalCredit, 772.54);
  assert.equal(indexed.tax, 5017.30);
});

test('regional medical expenses use local ceilings and net rather than taxable income', () => {
  const result = calculate(2025, 'BC', { netIncome: 100000, taxableIncome: 40000, medicalExpenses: 3000 });
  assert.equal(result.medicalThreshold, 2689);
  assert.equal(result.medicalAmount, 311);
  assert.equal(result.credits, 670.10);
});

test('2026 individual reductions apply after credits and respect marital eligibility', () => {
  for (const [region, income, expectedReduction, expectedTax] of [
    ['BC', 35000, 354.29, 865.61],
    ['NB', 25000, 738.74, 326.84],
    ['NL', 25000, 712.56, 323.26],
    ['NS', 18000, 150, 383.38],
    ['PE', 25000, 250, 700],
  ]) {
    const inputs = { netIncome: income, taxableIncome: income };
    const result = calculate(2026, region, inputs);
    assert.equal(result.taxReduction, expectedReduction, region);
    assert.equal(result.tax, expectedTax, region);
    const married = calculate(2026, region, { ...inputs, maritalStatus: 'Married' });
    assert.equal(married.taxReduction, region === 'BC' ? expectedReduction : 0, region);
  }
});

test('Manitoba, Nova Scotia and Yukon use distinct BPA rules', () => {
  const mb = calculate(2025, 'MB', { netIncome: 300000, taxableIncome: 60000 });
  assert.equal(mb.personalAmount, 7890);
  assert.equal(calculate(2026, 'MB', { netIncome: 400000, taxableIncome: 100000 }).personalAmount, 0);
  assert.equal(calculate(2025, 'MB', { netIncome: 20000, taxableIncome: 20000 }).manitobaFamilyAmount, 265);
  assert.equal(calculate(2024, 'NS', { netIncome: 50000, taxableIncome: 40000 }).personalAmount, 9981);
  assert.equal(calculate(2025, 'NS', { netIncome: 50000, taxableIncome: 40000 }).personalAmount, 11744);
  const yt = calculate(2025, 'YT', { netIncome: 215648, taxableIncome: 100000, employmentIncome: 500, selfEmploymentIncome: 30000 });
  assert.equal(yt.personalAmount, 15333.50);
  assert.equal(yt.employmentAmount, 500);
});

test('regional dividend credit rates change only in the sourced years and never refund tax', () => {
  for (const [year, region, credit] of [
    [2023, 'SK', 24.21], [2024, 'SK', 28.97], [2024, 'NS', 34.39], [2025, 'NS', 17.25],
  ]) {
    const result = calculate(year, region, { netIncome: 60000, taxableIncome: 60000, ineligibleDividends: 1000 });
    assert.equal(result.dividendCredit, credit);
  }
  for (const region of Object.keys(ordinaryEmployee)) {
    const result = calculate(2025, region, { netIncome: 0, taxableIncome: 0, eligibleDividends: 1000 });
    assert.equal(result.tax, 0);
    assert.equal(result.credits, 0);
    assert.equal(result.dividendCredit, 0);
  }
});

test('invalid years, jurisdictions, brackets and amounts are not silently replaced', () => {
  assert.throws(() => calculate(2022, 'NB', {}), RangeError);
  assert.throws(() => calculate(2025, 'QC', {}), RangeError);
  assert.throws(() => calculate(2025, 'BC', { brackets: [{ upTo: 10, rate: 0.1 }] }), TypeError);
  assert.throws(() => calculate(2025, 'BC', { netIncome: NaN, taxableIncome: 0 }), TypeError);
  assert.throws(() => calculate(2025, 'BC', { netIncome: 0, taxableIncome: 0, params: {} }), TypeError);
  assert.throws(() => calculate(2025, 'YT', { netIncome: 0, taxableIncome: 0, params: { personalAmountMax: 16129 } }), TypeError);
});
