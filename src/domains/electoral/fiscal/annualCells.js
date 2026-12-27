/**
 * Annual observation statuses. Reported values, explicit zeros, source blanks,
 * printed dashes and unavailable observations stay distinct. Missing cells are
 * never converted to zero.
 */
export const ANNUAL_CELL_STATUSES = Object.freeze([
  'reported',
  'source_blank',
  'source_dash',
  'unavailable',
])

export function isReportedAmount(value) {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

export function annualCellStatus(series, index) {
  if (!series || !Array.isArray(series.annual) || index < 0 || index >= series.annual.length) {
    return 'unavailable'
  }
  const recorded = Array.isArray(series.annualCellStatus) ? series.annualCellStatus[index] : null
  if (ANNUAL_CELL_STATUSES.includes(recorded)) return recorded
  if (isReportedAmount(series.annual[index])) return 'reported'
  if (series.annual[index] === null || series.annual[index] === undefined) return 'unavailable'
  return 'unavailable'
}

export function annualStatuses(series, length) {
  const size = Number.isInteger(length) ? length : (series?.annual?.length || 0)
  return Array.from({ length: size }, (_, index) => annualCellStatus(series, index))
}

export function reportedAnnualSum(annual) {
  if (!Array.isArray(annual)) return null
  const reported = annual.filter(isReportedAmount)
  if (reported.length === 0) return null
  return reported.reduce((total, value) => total + value, 0)
}

export function annualSeriesComplete(annual) {
  return Array.isArray(annual) && annual.length > 0 && annual.every(isReportedAmount)
}

export function cellStatusLabelKey(status) {
  if (status === 'source_blank') return 'sourceBlank'
  if (status === 'source_dash') return 'sourceDash'
  if (status === 'reported') return 'reported'
  return 'unavailable'
}
