// Independent annual form arithmetic for one $80,000 employee, not a tax engine.
// Run: node dev-notes/tax-accuracy/employee-reference.mjs [--json]
// Source evidence and scope: employee-reference.md. No production imports.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

export const salaryCAD = 80_000
const regions = ['AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT']
const years = [2023, 2024, 2025, 2026]
const salary = salaryCAD * 100
const toCents = dollars => dollars * 100
// Inputs and outputs are cents; rates are basis points unless marked ppm.
// Round non-negative amounts at the applicable form line, half up.
const scaled = (amount, rate, scale = 10_000) => Math.floor((amount * rate + scale / 2) / scale)
const excess = (a, b) => Math.max(0, a - b)

// From Schedule 8 CPP/QPP and annual EI and QPIP schedules.
// [YMPE $, YAMPE $ (same as YMPE before CPP2), QPP base bp, EI cap $,
//  EI bp, QC EI bp, QPIP cap $, QPIP ppm]
const contributions = {
  2023: [66600, 66600, 540, 61500, 163, 127, 91000, 4940],
  2024: [68500, 73200, 540, 63200, 166, 132, 94000, 4940],
  2025: [71300, 81200, 540, 65700, 164, 131, 98000, 4940],
  2026: [74600, 85000, 530, 68900, 163, 130, 103000, 4300],
}

// Only the return column containing this case's taxable income.
// [bracket floor $, marginal bp, printed cumulative tax ¢, BPA $, credit bp]
// For 2026 project the Part A cumulative base using the published annual
// brackets (not the whole-dollar payroll K/KP withholding constants).
const cumulative = (...slices) =>
  Math.round(slices.reduce((sum, [width, bp]) => sum + width * bp, 0) / 100)

const federal = {
  // [Part A column as above, Canada employment amount $]
  2023: [[53359, 2050, 800385, 15000, 1500], 1368],
  2024: [[55867, 2050, 838005, 15705, 1500], 1433],
  2025: [[57375, 2050, 831938, 16129, 1450], 1471],
  2026: [[58523, 2050, cumulative([58523, 1400]), 16452, 1400], 1501],
}

const regional = {
  2023: {
    AB: [0, 1000, 0, 21003, 1000],
    BC: [45654, 770, 231009, 11981, 506],
    MB: [36842, 1275, 397894, 15000, 1080],
    NB: [47715, 1400, 448521, 12458, 940],
    NL: [41457, 1450, 360676, 10382, 870],
    NS: [59180, 1667, 702467, 8481, 879],
    NT: [48326, 860, 285123, 16593, 590],
    NU: [50877, 700, 203508, 17925, 400],
    ON: [49231, 915, 248617, 11865, 505],
    PE: [63969, 1670, 754836, 12750, 980],
    QC: [49275, 1900, 689850, 17183, 1400],
    SK: [49720, 1250, 522060, 17661, 1050],
    YT: [53359, 900, 341498, 15000, 640],
  },
  2024: {
    AB: [0, 1000, 0, 21885, 1000],
    BC: [47937, 770, 242561, 12580, 506],
    MB: [47000, 1275, 507600, 15780, 1080],
    NB: [49958, 1400, 469605, 13044, 940],
    NL: [43198, 1450, 375823, 10818, 870],
    NS: [59180, 1667, 702467, 8481, 879],
    NT: [50597, 860, 298522, 17373, 590],
    NU: [53268, 700, 213072, 18767, 400],
    ON: [51446, 915, 259802, 12399, 505],
    PE: [64313, 1665, 746615, 13500, 965],
    QC: [51780, 1900, 724920, 18056, 1400],
    SK: [52057, 1250, 546599, 18491, 1050],
    YT: [55867, 900, 357549, 15705, 640],
  },
  2025: {
    AB: [60000, 1000, 480000, 22323, 800],
    BC: [49279, 770, 249352, 12932, 506],
    MB: [47000, 1275, 507600, 15780, 1080],
    NB: [51306, 1400, 482276, 13396, 940],
    NL: [44192, 1450, 384470, 11067, 870],
    NS: [61015, 1667, 724251, 11744, 879],
    NT: [51964, 860, 306588, 17842, 590],
    NU: [54707, 700, 218828, 19274, 400],
    ON: [52886, 915, 267074, 12747, 505],
    PE: [64656, 1660, 738604, 14650, 950],
    QC: [53255, 1900, 745570, 18571, 1400],
    SK: [53463, 1250, 561362, 19491, 1050],
    YT: [57375, 900, 367200, 16129, 640],
  },
  2026: {
    AB: [61200, 1000, cumulative([61200, 800]), 22769, 800],
    BC: [50363, 770, cumulative([50363, 560]), 13216, 560],
    MB: [47000, 1275, cumulative([47000, 1080]), 15780, 1080],
    NB: [52333, 1400, cumulative([52333, 940]), 13664, 940],
    NL: [44678, 1450, cumulative([44678, 870]), 13094, 870],
    NS: [61991, 1667, cumulative([30995, 879], [61991 - 30995, 1495]), 11932, 879],
    NT: [53003, 860, cumulative([53003, 590]), 18198, 590],
    NU: [55801, 700, cumulative([55801, 400]), 19659, 400],
    ON: [53891, 915, cumulative([53891, 505]), 12989, 505],
    PE: [65820, 1660, cumulative([33928, 950], [65820 - 33928, 1347]), 15000, 950],
    QC: [54345, 1900, cumulative([54345, 1400]), 18952, 1400],
    SK: [54532, 1250, cumulative([54532, 1050]), 20381, 1050],
    YT: [58523, 900, cumulative([58523, 640]), 16452, 640],
  },
}

const workerDeductionCap = { 2023: 1315, 2024: 1380, 2025: 1420, 2026: 1450 }
const ontarioSurtax = {
  2023: [5315, 6802],
  2024: [5554, 7108],
  2025: [5710, 7307],
  2026: [5818, 7446],
}

function incomeTax(taxable, [floor, rate, priorTax, bpa, creditRate], additionalCreditBase) {
  assert.ok(taxable >= toCents(floor))
  const gross = priorTax + scaled(taxable - toCents(floor), rate)
  const credits = scaled(toCents(bpa) + additionalCreditBase, creditRate)
  return { gross, credits, afterCredits: excess(gross, credits) }
}

function employeeCase(year, region) {
  const qc = region === 'QC'
  const [ympe, yampe, qppBaseRate, eiCap, eiRate, qcEiRate, qpipCap, qpipPpm] = contributions[year]
  const firstSlice = excess(Math.min(salary, toCents(ympe)), toCents(3500))
  const pensionBase = scaled(firstSlice, qc ? qppBaseRate : 495)
  const pensionFirstAdditional = scaled(firstSlice, 100)
  const pensionSecondAdditional = scaled(excess(Math.min(salary, toCents(yampe)), toCents(ympe)), 400)
  const pension = pensionBase + pensionFirstAdditional + pensionSecondAdditional
  const ei = scaled(Math.min(salary, toCents(eiCap)), qc ? qcEiRate : eiRate)
  const qpip = qc ? scaled(Math.min(salary, toCents(qpipCap)), qpipPpm, 1_000_000) : 0

  const enhancedDeduction = pensionFirstAdditional + pensionSecondAdditional
  const federalTaxableIncome = salary - enhancedDeduction
  const qcWorkerDeduction = qc ? Math.min(scaled(salary, 600), toCents(workerDeductionCap[year])) : 0
  const regionalTaxableIncome = federalTaxableIncome - qcWorkerDeduction

  const [federalColumn, employmentAmountCAD] = federal[year]
  const sharedCreditBase = pensionBase + ei
  const federalCalculation = incomeTax(
    federalTaxableIncome, federalColumn, toCents(employmentAmountCAD) + sharedCreditBase + qpip,
  )
  const quebecAbatement = qc ? scaled(federalCalculation.afterCredits, 1650) : 0
  const federalTax = federalCalculation.afterCredits - quebecAbatement

  // TP-1 line 350 already takes base QPP, EI and QPIP into account.
  // YT428 line 58310 uses the same employment amount as T1 line 31260.
  const regionalCreditBase = qc ? 0 : sharedCreditBase + (region === 'YT' ? toCents(employmentAmountCAD) : 0)
  const localCalculation = incomeTax(regionalTaxableIncome, regional[year][region], regionalCreditBase)
  const [threshold1, threshold2] = ontarioSurtax[year]
  const ontarioSurtaxTier1 = region === 'ON' ? scaled(excess(localCalculation.afterCredits, toCents(threshold1)), 2000) : 0
  const ontarioSurtaxTier2 = region === 'ON' ? scaled(excess(localCalculation.afterCredits, toCents(threshold2)), 3600) : 0
  // Only the relevant ON428 health premium band, not a general premium function.
  if (region === 'ON') assert.ok(regionalTaxableIncome > toCents(72600) && regionalTaxableIncome <= toCents(200000))
  const ontarioHealthPremium = region === 'ON' ? toCents(750) : 0
  const regionalTax = localCalculation.afterCredits + ontarioSurtaxTier1 + ontarioSurtaxTier2 + ontarioHealthPremium
  const combinedDeductions = federalTax + regionalTax + pension + ei + qpip

  return {
    year,
    region,
    salaryCAD,
    status: year === 2026 ? 'published-parameters-estimate' : 'annual-return',
    expectedCents: {
      grossIncome: salary,
      pensionBase, pensionFirstAdditional, pensionSecondAdditional, pension, ei, qpip,
      enhancedDeduction, federalTaxableIncome, regionalTaxableIncome, qcWorkerDeduction,
      federalTaxGross: federalCalculation.gross,
      federalTaxCredits: federalCalculation.credits,
      federalTaxBeforeAbatement: federalCalculation.afterCredits,
      quebecAbatement, federalTax,
      regionalTaxGross: localCalculation.gross,
      regionalTaxCredits: localCalculation.credits,
      regionalTaxBeforeAdjustments: localCalculation.afterCredits,
      ontarioSurtaxTier1, ontarioSurtaxTier2, ontarioHealthPremium,
      regionalTax, combinedDeductions, takeHome: salary - combinedDeductions,
    },
  }
}

export const employeeCases = years.flatMap(year => regions.map(region => employeeCase(year, region)))

function selfCheck() {
  for (const year of years) {
    assert.deepEqual(Object.keys(regional[year]).sort(), regions)
  }
  assert.equal(new Set(employeeCases.map(({ year, region }) => `${year}-${region}`)).size, 52)
  for (const { expectedCents: e } of employeeCases) {
    assert.ok(Object.values(e).every(value => Number.isSafeInteger(value) && value >= 0))
    assert.equal(e.combinedDeductions + e.takeHome, e.grossIncome)
  }
  const find = (year, region) => employeeCases.find(test => test.year === year && test.region === region).expectedCents
  // Independently documented line-by-line Ontario case from the assignment.
  const on = find(2025, 'ON')
  assert.deepEqual(
    [on.federalTax, on.regionalTax, on.pension, on.ei, on.combinedDeductions, on.takeHome],
    [955231, 494017, 438210, 107748, 1995206, 6004794],
  )
  assert.equal(find(2023, 'QC').pensionSecondAdditional, 0)
  assert.equal(find(2024, 'QC').pensionSecondAdditional, 18800)
  assert.equal(find(2025, 'QC').qpip, 39520)
  const qc = find(2025, 'QC')
  assert.deepEqual(
    [qc.federalTaxableIncome, qc.regionalTaxableIncome, qc.quebecAbatement, qc.federalTax, qc.regionalTax, qc.takeHome],
    [7897400, 7755400, 156456, 791764, 947257, 5666672],
  )
  assert.equal(find(2026, 'QC').qpip, 34400)
  assert.equal(find(2026, 'AB').pensionSecondAdditional, 21600)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  selfCheck()
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(employeeCases, null, 2))
  } else {
    const dollars = cents => (cents / 100).toFixed(2)
    console.log('Year Region Federal Regional CPP/QPP EI QPIP Take-home (annual CAD)')
    for (const { year, region, expectedCents: e } of employeeCases) {
      console.log(year, region, ...[e.federalTax, e.regionalTax, e.pension, e.ei, e.qpip, e.takeHome].map(dollars))
    }
    console.log('52 independent employee cases passed reference checks; 2026 rows are estimates.')
  }
}
