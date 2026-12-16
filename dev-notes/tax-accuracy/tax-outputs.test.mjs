import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createTaxResultFormatters, createTaxResultRows } from '../../src/domains/calculator/utils/taxResults.js'

// These are display-model fixtures, not a reference calculation of annual liability.
const quebecAmounts = {
  grossCashPerPeriod: 2_500,
  netFederalTaxPerPeriod: 300,
  netProvincialTaxPerPeriod: 450,
  incomeTaxPerPeriod: 750,
  pensionPlanContributionPerPeriod: 125,
  eiPremiumPerPeriod: 40,
  qpipContributionPerPeriod: 10,
  healthServicesFundContributionPerPeriod: 0,
  totalContributionsPerPeriod: 175,
  totalTaxPerPeriod: 925,
  netIncomeAfterCreditsPerPeriod: 1_575,
}

test('Québec results show separate taxes and contributions without double-counting chart slices', () => {
  const rows = createTaxResultRows(quebecAmounts, true)
  const slices = rows.filter((row) => row.color)
  const grossCash = rows.find((row) => row.key === 'grossCash')
  assert.deepEqual(slices.map((row) => row.key), [
    'federalTax', 'provincialTax', 'qppContribution', 'eiPremium', 'qpipContribution', 'takeHome',
  ])
  assert.deepEqual(slices.map((row) => row.amount), [300, 450, 125, 40, 10, 1575])
  assert.equal(slices.reduce((sum, row) => sum + row.amount, 0), grossCash.amount)
  assert.equal(slices.reduce((sum, row) => sum + row.share, 0), 1)
  assert.equal(rows.find((row) => row.key === 'totalDeductions').amount, 925)
  assert.equal(rows.find((row) => row.key === 'totalContributions').share, 0.07)
})

test('non-Québec zero results use CPP with finite zero shares and no QPIP', () => {
  const zeroAmounts = Object.fromEntries(Object.keys(quebecAmounts).map((key) => [key, 0]))
  const rows = createTaxResultRows(zeroAmounts, false)
  assert.ok(rows.some((row) => row.key === 'cppContribution'))
  assert.ok(!rows.some((row) => row.key === 'qppContribution' || row.key === 'qpipContribution'))
  assert.ok(rows.every((row) => row.amount === 0 && row.share === 0))
})

test('Québec Schedule F only appears when payable and stays outside total income tax', () => {
  const amounts = {
    ...quebecAmounts,
    healthServicesFundContributionPerPeriod: 25,
    totalContributionsPerPeriod: 200,
    totalTaxPerPeriod: 950,
    netIncomeAfterCreditsPerPeriod: 1550,
  }
  const rows = createTaxResultRows(amounts, true)
  const fund = rows.find((row) => row.key === 'healthServicesFundContribution')
  assert.equal(fund.amount, 25)
  assert.equal(fund.share, 0.01)
  assert.ok(fund.color)
  assert.equal(rows.find((row) => row.key === 'incomeTax').amount, 750)
  assert.equal(rows.find((row) => row.key === 'totalContributions').amount, 200)
  assert.equal(rows.filter((row) => row.color).reduce((total, row) => total + row.amount, 0), 2500)
  assert.ok(!createTaxResultRows(amounts, false).some((row) => row.key === fund.key))
})

test('both locales cover all rows, with localized cents and percent formatting', () => {
  const amounts = { ...quebecAmounts, healthServicesFundContributionPerPeriod: 25 }
  const labels = new Set([true, false].flatMap((isQuebec) =>
    createTaxResultRows(amounts, isQuebec).map((row) => row.key)))
  for (const language of ['en', 'fr']) {
    const messages = JSON.parse(readFileSync(new URL(`../../src/i18n/${language}.json`, import.meta.url)))
    for (const label of labels) assert.ok(messages.result[label], `${language}: result.${label}`)
  }
  const normalizeSpaces = (text) => text.replace(/[\u00a0\u202f]/g, ' ')
  const en = createTaxResultFormatters('en')
  const fr = createTaxResultFormatters('fr')
  assert.equal(en.currency(1575.2), '$1,575.20')
  assert.equal(en.percent(0), '0.00%')
  assert.equal(normalizeSpaces(fr.currency(1575.2)), '1 575,20 $')
  assert.equal(normalizeSpaces(fr.percent(0)), '0,00 %')
})
