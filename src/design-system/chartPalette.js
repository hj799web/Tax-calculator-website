/* Institutional chart colours for live pages.
 * Presentation only: callers keep the same datasets, values, and missing-value handling.
 */

export const FI_CHART_PALETTE = [
  '#102331',
  '#64717C',
  '#927545',
  '#48695F',
  '#765D75',
  '#8A5A44',
  '#1B3546',
  '#505D68',
  '#765B31',
  '#3D4F5C',
]

export const FI_CHART_ACTUAL = '#102331'
export const FI_CHART_PROJECTION = '#765B31'
export const FI_CHART_SIMULATION = '#48695F'
export const FI_CHART_NEGATIVE = '#7A2E2E'
export const FI_CHART_GRID = 'rgba(16, 35, 49, 0.12)'
export const FI_CHART_TICK = '#102331'

export const TAX_SLICE_COLORS = {
  federalTax: '#102331',
  provincialTax: '#64717C',
  cppContribution: '#927545',
  qppContribution: '#927545',
  eiPremium: '#48695F',
  qpipContribution: '#765D75',
  healthServicesFundContribution: '#8A5A44',
  takeHome: '#1B3546',
}

export function chartColor(index) {
  const palette = FI_CHART_PALETTE
  return palette[Math.abs(Number(index) || 0) % palette.length]
}

export function generateInstitutionalColors(count) {
  const size = Math.max(0, Number(count) || 0)
  return Array.from({ length: size }, (_, index) => chartColor(index))
}

export function taxSliceColor(row) {
  if (!row || !row.key) return FI_CHART_PALETTE[0]
  return TAX_SLICE_COLORS[row.key] || chartColor(0)
}
