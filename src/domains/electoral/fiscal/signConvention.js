export const SIGN_CONVENTIONS = {
  cost: 'cost',
  budgetaryImpact: 'budgetaryImpact',
}

export const COSTING_YEARS = [2026, 2027, 2028, 2029, 2030]
export const MONEY_UNIT = 'nominal CAD millions'

/**
 * Source amounts use the PBO cost convention:
 * positive cost worsens the budgetary balance; negative cost improves it.
 * Budgetary impact is the signed opposite of fiscal cost.
 * Null, missing and non-finite values stay unavailable. Zero is preserved.
 */
export function toDisplayAmount(costAmount, convention = SIGN_CONVENTIONS.cost) {
  if (costAmount === null || costAmount === undefined) return null
  if (typeof costAmount !== 'number' || !Number.isFinite(costAmount)) return null
  if (costAmount === 0) return 0
  if (convention === SIGN_CONVENTIONS.budgetaryImpact) return -costAmount
  return costAmount
}

export function publishedFiveYearImpact(costing) {
  if (!costing || costing.total === null || costing.total === undefined) return null
  if (typeof costing.total !== 'number' || !Number.isFinite(costing.total)) return null
  return costing.total
}

export function annualEstimates(costing) {
  if (!costing || !Array.isArray(costing.annual)) return null
  return costing.annual.map((value) => (
    typeof value === 'number' && Number.isFinite(value) ? value : null
  ))
}

export function roundingDifference(costing) {
  if (!costing || typeof costing.roundingDifference !== 'number') return null
  return costing.roundingDifference
}

export function sumAnnual(annual) {
  if (!Array.isArray(annual) || annual.some((value) => typeof value !== 'number')) return null
  return annual.reduce((total, value) => total + value, 0)
}

export function accountingBasis(costing) {
  if (!costing || typeof costing.basis !== 'string' || costing.basis.length === 0) return null
  return costing.basis
}

export function cashAlternative(costing) {
  if (!costing || !costing.alternativeBasis) return null
  return costing.alternativeBasis
}

export function displaySeries(annual, convention) {
  if (!Array.isArray(annual)) return null
  return annual.map((value) => toDisplayAmount(value, convention))
}

export function sharedScale(seriesList) {
  const values = seriesList
    .flatMap((series) => (Array.isArray(series) ? series : []))
    .filter((value) => typeof value === 'number' && Number.isFinite(value))
  if (values.length === 0) return { min: 0, max: 0 }
  const min = Math.min(0, ...values)
  const max = Math.max(0, ...values)
  if (min === max) return { min: min - 1, max: max + 1 }
  const pad = Math.max(1, Math.round((max - min) * 0.08))
  return { min: min - pad, max: max + pad }
}
