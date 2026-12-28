import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FI_CHART_PALETTE,
  TAX_SLICE_COLORS,
  chartColor,
  generateInstitutionalColors,
  taxSliceColor,
} from '../../src/design-system/chartPalette.js'

test('institutional chart palette stays on the approved colours', () => {
  assert.deepEqual(FI_CHART_PALETTE.slice(0, 6), [
    '#102331',
    '#64717C',
    '#927545',
    '#48695F',
    '#765D75',
    '#8A5A44',
  ])
})

test('generateInstitutionalColors cycles without inventing rainbow hues', () => {
  const colors = generateInstitutionalColors(12)
  assert.equal(colors.length, 12)
  assert.equal(colors[0], '#102331')
  assert.equal(colors[10], colors[0])
  assert.equal(chartColor(1), '#64717C')
})

test('tax slice colours keep take-home and contribution keys distinct', () => {
  assert.equal(taxSliceColor({ key: 'federalTax' }), TAX_SLICE_COLORS.federalTax)
  assert.equal(taxSliceColor({ key: 'takeHome' }), TAX_SLICE_COLORS.takeHome)
  assert.notEqual(TAX_SLICE_COLORS.federalTax, TAX_SLICE_COLORS.takeHome)
})
