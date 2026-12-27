import test from 'node:test'
import assert from 'node:assert/strict'
import { amountSign, formatAmount, isDisplayableAmount } from '../../src/design-system/amount.js'

test('finite amounts including zero remain displayable', () => {
  assert.equal(isDisplayableAmount(0), true)
  assert.equal(isDisplayableAmount(-8.1), true)
  assert.equal(amountSign(0), 'zero')
  assert.equal(formatAmount(0, 'en', 'Unavailable'), '0.0')
  assert.equal(formatAmount(0, 'fr', 'Indisponible'), '0,0')
})

test('non-finite amounts are rejected', () => {
  for (const value of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, '0']) {
    assert.equal(isDisplayableAmount(value), false)
    assert.equal(amountSign(value), 'unavailable')
    assert.equal(formatAmount(value, 'en', 'Unavailable'), 'Unavailable')
  }
})
