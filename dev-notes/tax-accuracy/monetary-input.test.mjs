import assert from 'node:assert/strict'
import { register } from 'node:module'
import { test } from 'node:test'
import { createPinia, setActivePinia } from 'pinia'
import { monetaryAmountError, parseMonetaryInput } from '../../src/domains/calculator/utils/monetaryInput.js'

register('./resolve-store.mjs', import.meta.url)
const { useCalculatorStore } = await import('../../src/domains/calculator/store/calculator.js')

test('locale decides the decimal/grouping separators and preserves cents, zero and blank', () => {
  for (const [locale, text, value] of [
    ['en', '1,234.56', 1234.56], ['en', '$1,234.56', 1234.56],
    ['en', '1\u00a0234.56', 1234.56], ['en', '.5', 0.5], ['en', '12.', 12],
    ['fr', '1 234,56', 1234.56], ['fr', '1\u00a0234,56', 1234.56],
    ['fr', '1\u202f234,56\u00a0$', 1234.56], ['fr', '500,00', 500],
    ['fr', ',5', 0.5], ['fr', '12,', 12],
    ['fr', '0,00', 0], ['en', '0.00', 0], ['fr', '\u00a0', undefined], ['en', '', undefined],
    ['fr', '1\u202f000\u202f000\u202f000,00', 1_000_000_000],
  ]) {
    assert.deepEqual(parseMonetaryInput(text, locale), { value }, `${locale}: ${JSON.stringify(text)}`)
  }
})

test('invalid input is never stripped, truncated, rounded, or treated as a blank', () => {
  for (const [locale, text, error] of [
    ['en', '15000.123', 'maxDecimal'], ['fr', '15000,000', 'maxDecimal'],
    ['en', '1100000000', 'maxBillion'], ['en', '-25', 'minValue'],
    ['en', '500,00', 'monetaryFormat'], ['fr', '1,234.56', 'monetaryFormat'],
    ['fr', '1234.56', 'monetaryFormat'], ['en', '1e5', 'monetaryFormat'],
    ['fr', '1 23,45', 'monetaryFormat'], ['en', '1.2.3', 'monetaryFormat'],
    ['en', '1,234 567', 'monetaryFormat'], ['en', '500 dollars', 'monetaryFormat'],
    ['fr', '12\n345', 'monetaryFormat'], ['en', '$', 'monetaryFormat'], ['fr', ',', 'monetaryFormat'],
  ]) {
    assert.deepEqual(parseMonetaryInput(text, locale), { error }, `${locale}: ${JSON.stringify(text)}`)
  }
  assert.equal(monetaryAmountError(0.001), 'maxDecimal')
  assert.equal(monetaryAmountError(NaN), 'validNumber')
  assert.equal(monetaryAmountError('1'), 'validNumber')
})

test('every monetary field invalidates the live return; clearing and zero recover it', () => {
  const storage = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  })
  setActivePinia(createPinia())
  const tax = useCalculatorStore()
  tax.setSelectedRegion('Ontario')
  tax.setIncome(80000)
  tax.setRrspDeduction(5000)
  const before = tax.federalReturn.tax

  for (const [field, setter] of [
    ['rrspDeduction', 'setRrspDeduction'], ['income', 'setIncome'], ['otherIncome', 'setOtherIncome'],
    ['selfEmploymentIncome', 'setSelfEmploymentIncome'], ['capitalGainsBeforeJune25', 'setCapitalGainsBeforeJune25'],
    ['capitalGainsAfterJune25', 'setCapitalGainsAfterJune25'], ['eligibleDividends', 'setEligibleDividends'],
    ['ineligibleDividends', 'setIneligibleDividends'], ['medicalExpenses', 'setMedicalExpenses'],
  ]) {
    tax.setMonetaryInput(field, '15000,123', 'fr')
    assert.equal(tax.monetaryDrafts[field].error, 'maxDecimal')
    assert.equal(tax.hasInvalidAmounts, true)
    assert.equal(tax.annualIncome, null)
    assert.equal(tax.federalReturn, null)
    assert.equal(tax.regionalReturn, null)
    assert.equal(tax[setter](1_100_000_000), false)
    assert.equal(tax.hasInvalidAmounts, true)
    tax.setMonetaryInput(field, '0,00', 'fr')
    assert.equal(tax[field], 0)
    assert.equal(tax.hasInvalidAmounts, false)
    tax.setMonetaryInput(field, '', 'en')
    assert.equal(tax[field], undefined)
    assert.equal(tax.hasInvalidAmounts, false)
    tax.setIncome(80000)
    tax.setRrspDeduction(5000)
    assert.equal(tax.federalReturn.tax, before)
  }
  tax.setSelectedRegion('Quebec')
  tax.setMonetaryInput('otherIncome', '???', 'fr')
  assert.equal(tax.netProvincialTaxPerPeriod, 0)
  tax.resetCalculator()
  assert.deepEqual(tax.monetaryDrafts, {})
  assert.equal(tax.hasInvalidAmounts, false)
})
