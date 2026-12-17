// Run from the Fiscal Insights checkout with Node 22.14+.
// --self-check validates only the reference data, without loading a checkout.
// The normal run imports the local project's two pure calculation modules.
// It does not exercise Vue, Pinia, full returns, payroll eligibility or PDF output.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const reference = JSON.parse(readFileSync(new URL('./Fiscal-Insights-tax-2023-2026.json', import.meta.url), 'utf8'))
const cents = amount => Math.round((amount + 1e-9) * 100)
const codes = 'AB BC FED MB NB NL NS NT NU ON PE QC SK YT'.split(' ')

// Each change in rate applies to all dollars above the preceding threshold.
// This uses a different method from the project's per-bracket subtraction.
function gross(income, bands) {
  let result = income * bands[0][1]
  for (let i = 1; i < bands.length; i++) {
    result += Math.max(0, income - bands[i - 1][0]) * (bands[i][1] - bands[i - 1][1])
  }
  return result / 10000
}

function checkReference(r) {
  assert.deepEqual(Object.keys(r.brackets), ['2023','2024','2025','2026'])
  let thresholds = 0
  for (const [year, table] of Object.entries(r.brackets)) {
    const {federal:f, employee:p, regionalBpaMax, filingYear} = r.parameters[year]
    assert.equal(filingYear, Number(year) + 1)
    assert.deepEqual(Object.keys(table).sort(), codes)
    assert.deepEqual(Object.keys(regionalBpaMax).sort(), codes.filter(k => k !== 'FED'))
    assert.equal(f.firstRate, table.FED[0][1] / 10000)
    assert.equal(f.phaseStart, table.FED[2][0])
    assert.equal(f.phaseEnd, table.FED[3][0])
    for (const bands of Object.values(table)) {
      let last = 0
      for (const [i, [cap,bp]] of bands.entries()) {
        assert.ok(Number.isInteger(bp) && bp > 0 && bp < 10000)
        if (i === bands.length - 1) { assert.equal(cap, null); continue }
        assert.ok(Number.isInteger(cap) && cap > last)
        const at = gross(cap, bands)
        assert.ok(Math.abs((at - gross(cap - 1, bands)) * 10000 - bp) < 0.00001)
        assert.ok(Math.abs((gross(cap + 1, bands) - at) * 10000 - bands[i + 1][1]) < 0.00001)
        last = cap
        thresholds++
      }
    }
    for (const type of ['cpp','qpp']) {
      assert.equal(cents((p.firstCeiling - p.exemption) * p[type+'Rate']), cents(p[type+'MaxFirst']))
    }
    assert.equal(cents(((p.secondCeiling ?? p.firstCeiling) - p.firstCeiling) * p.secondRate), cents(p.secondMax))
    for (const type of ['ei','qcEi','qpip']) {
      const cap = type === 'qpip' ? p.qpipCeiling : p.eiCeiling
      assert.equal(cents(cap * p[type+'Rate']), cents(p[type+'Max']))
    }
  }
  assert.equal(thresholds, 213)
  for (const test of r.examples.dividends.cases) {
    const eligible = test.eligibleCash * 1.38
    const other = test.otherThanEligibleCash * 1.15
    assert.equal(cents(eligible + other), cents(test.taxable))
    assert.equal(cents(eligible * 0.150198 + other * 0.090301), cents(test.credit))
  }
  for (const {salaryCAD:salary, expectedCents:e} of r.examples.ontario2025.cases) {
    const {federal:f, employee:p, regionalBpaMax:b} = r.parameters['2025']
    const first = Math.min(salary, p.firstCeiling) - p.exemption
    const second = Math.min(salary, p.secondCeiling) - p.firstCeiling
    assert.equal(e.cppFirstAdditional, cents(first * p.includedFirstEnhancedRate))
    assert.equal(e.cppBase, cents(first * (p.cppRate - p.includedFirstEnhancedRate)))
    assert.equal(e.cpp2, cents(second * p.secondRate))
    assert.equal(e.cppTotal, e.cppBase + e.cppFirstAdditional + e.cpp2)
    assert.equal(e.ei, cents(p.eiMax))
    assert.equal(e.enhancedDeduction, e.cppFirstAdditional + e.cpp2)
    assert.equal(e.taxableIncome, cents(salary) - e.enhancedDeduction)
    const net = e.taxableIncome / 100
    const shared = (e.cppBase + e.ei) / 100
    assert.equal(e.federalTaxCredits, cents((f.bpaMax + f.employmentCap + shared) * f.firstRate))
    assert.equal(e.ontarioTaxCredits, cents((b.ON + shared) * 0.0505))
    // The returns use pre-rounded cumulative tax for the preceding bands.
    for (const [region,key] of [['FED','federalTaxGross'],['ON','ontarioTaxGross']]) {
      const bands = r.brackets['2025'][region]
      const i = bands.findIndex(([cap]) => cap === null || net <= cap)
      const floor = bands[i-1][0]
      assert.equal(e[key], cents(gross(floor,bands)) + cents((net-floor) * bands[i][1] / 10000))
    }
    assert.equal(e.federalTax, e.federalTaxGross - e.federalTaxCredits)
    assert.equal(e.ontarioBase, e.ontarioTaxGross - e.ontarioTaxCredits)
    assert.equal(e.ontarioSurtaxTier1, Math.round(Math.max(0, e.ontarioBase - 571000) * 0.20))
    assert.equal(e.ontarioSurtaxTier2, Math.round(Math.max(0, e.ontarioBase - 730700) * 0.36))
    assert.ok(net > 72600 && net <= 200000)
    assert.equal(e.ontarioHealthPremium, 75000)
    assert.equal(e.ontarioTax, e.ontarioBase + e.ontarioSurtaxTier1 + e.ontarioSurtaxTier2 + e.ontarioHealthPremium)
    assert.equal(e.combinedDeductions, e.federalTax + e.ontarioTax + e.cppTotal + e.ei)
    assert.equal(e.takeHome, cents(salary) - e.combinedDeductions)
  }
}

function audit(r, data, calc) {
  const missing = [], mismatches = {}, failures = []
  let schedules = 0, samples = 0, grossFailures = 0, otherChecks = 0
  const compare = (key, actual, expected) => {
    otherChecks++
    if (!Number.isFinite(actual) || Math.abs(actual - expected) > 0.010001)
      failures.push(key + ' expected ' + expected + ', got ' + actual)
  }
  for (const [year,table] of Object.entries(r.brackets)) {
    if (!Object.hasOwn(data.TAX_PARAMS_BY_YEAR,year)) { missing.push(year); continue }
    const params = data.getTaxParams(year)
    const {federal:f, employee:p, regionalBpaMax} = r.parameters[year]
    mismatches[year] = []
    for (const [code, expected] of Object.entries(table)) {
      schedules++
      const actual = code === 'FED' ? params.federalBrackets : data.getProvincialBrackets(year, code)
      const matches = Array.isArray(actual) && actual.length === expected.length &&
        expected.every(([cap,bp],i) => actual[i]?.upTo === (cap ?? Infinity) &&
          Number.isFinite(actual[i]?.rate) && Math.abs(actual[i].rate - bp / 10000) < 1e-12)
      if (!matches) mismatches[year].push(code)
      if (!Array.isArray(actual) || !actual.length) continue
      const probes = [0, 100000, 2000000, ...expected.slice(0,-1).flatMap(([cap]) => [cap-1,cap,cap+1])]
      for (const amount of probes) {
        const got = calc.calculateBracketTax(amount,actual)
        samples++
        if (!Number.isFinite(got) || Math.abs(got - gross(amount,expected)) > 0.010001) grossFailures++
      }
    }
    const label = year + ' '
    compare(label+'federal BPA',params.federalBasicPersonalAmount,f.bpaMax)
    compare(label+'employment cap',params.credits?.employmentAmount,f.employmentCap)
    compare(label+'medical ceiling',params.credits?.medicalExpensesThreshold,f.medicalCeiling)
    for (const [code,max] of Object.entries(regionalBpaMax))
      compare(label+code+' BPA maximum',params.provincialBasicPersonalAmounts?.[code],max)
    for (const [income,amount] of [[f.phaseStart,f.bpaMax],[(f.phaseStart+f.phaseEnd)/2,(f.bpaMax+f.bpaMin)/2],[f.phaseEnd,f.bpaMin]]) {
      compare(label+'federal BPA at '+income,calc.computeFederalBPAForIncome(params.federalBasicPersonalAmount,params.bpaPhaseOut,income),amount)
    }
    for (const code of ['ON','QC']) {
      const qc = code === 'QC'
      const contrib = data.getContributionsForProvince(year,code)
      const pension = qc ? calc.calculateQppContributions : calc.calculateCppContributions
      const rate = qc ? p.qppRate : p.cppRate
      const top = p.secondCeiling ?? p.firstCeiling
      const incomes = new Set([0,3500,3501,40000,p.firstCeiling-1,p.firstCeiling,p.firstCeiling+1,top-1,top,top+1,150000])
      for (const pay of incomes) {
        const first = Math.max(0, Math.min(pay,p.firstCeiling) - p.exemption)
        const second = Math.max(0, Math.min(pay,top) - p.firstCeiling)
        compare(label+code+' pension at '+pay,pension(pay,false,contrib),first*rate + second*p.secondRate)
      }
      for (const pay of [40000,p.eiCeiling-1,p.eiCeiling,p.eiCeiling+1,150000]) {
        compare(label+code+' EI at '+pay,calc.calculateEiPremiumYearAware(pay,contrib.ei,year),
          Math.min(pay,p.eiCeiling)*(qc ? p.qcEiRate : p.eiRate))
      }
      if (qc) for (const pay of [40000,p.qpipCeiling-1,p.qpipCeiling,p.qpipCeiling+1,150000])
        compare(label+'QPIP at '+pay,calc.calculateQpipContributionYearAware(pay,contrib.qpip),Math.min(pay,p.qpipCeiling)*p.qpipRate)
    }
  }
  for (const d of r.examples.dividends.cases)
    compare('Cash dividend helper',calc.calculateDividendTaxCredit(d.eligibleCash,d.otherThanEligibleCash),d.credit)
  const mismatchCount = Object.values(mismatches).flat().length
  const ok = schedules === 56 && !missing.length && !mismatchCount && !grossFailures && !failures.length
  return {ok,schedules,missing,mismatchCount,mismatches,samples,grossFailures,otherChecks,otherFailures:failures.length,failures}
}

checkReference(reference)
console.log('Reference checks passed for 56 schedules, 213 thresholds, employee maximums, two dividend cases and two Ontario examples.')
if (process.argv[2] !== '--self-check') {
  const local = file => import(pathToFileURL(resolve('src/domains/calculator', file)).href)
  const data = await local('constants/taxData.js')
  const calc = await local('utils/taxCalculations.js')
  const report = audit(reference,data,calc)
  console.log(JSON.stringify(report,null,2))
  console.log('These checks cover data and helpers. Verify the actual store, full returns, UI and PDF separately.')
  if (!report.ok) process.exitCode = 1
}
