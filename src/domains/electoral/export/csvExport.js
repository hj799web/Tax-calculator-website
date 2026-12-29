import { annualStatuses } from '../fiscal/annualCells.js'
import { publishedFiveYearImpact, toDisplayAmount } from '../fiscal/signConvention.js'

function csvCell(value) {
  if (value === null || value === undefined) return ''
  const text = String(value)
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

function costingYears(records, years) {
  if (Array.isArray(years) && years.length > 0) return years
  const fromRecord = records.find((record) => Array.isArray(record.costingPeriod))?.costingPeriod
  return Array.isArray(fromRecord) ? fromRecord : []
}

function displayAnnual(annual, years, convention) {
  return years.map((_, index) => {
    if (!Array.isArray(annual) || annual[index] === undefined) return null
    return toDisplayAmount(annual[index], convention)
  })
}

export function buildElectoralCsv(records, {
  convention = 'cost',
  electionYear,
  years,
  moneyUnit,
} = {}) {
  const period = costingYears(records, years)
  const unit = moneyUnit ?? records.find((record) => record.moneyUnit)?.moneyUnit ?? ''
  const headers = [
    'electionYear',
    'indexOrdinal',
    'party',
    'label',
    'sourceId',
    'sourceUrl',
    'publishedOn',
    'topic',
    'classificationSource',
    'financialData',
    'unit',
    'signConvention',
    'accountingBasis',
    ...period.map((year) => `year${year}`),
    'publishedTotal',
    'roundingDifference',
    ...period.map((year) => `year${year}Status`),
    ...period.map((year) => `cashYear${year}`),
    'cashPublishedTotal',
    ...period.map((year) => `cashYear${year}Status`),
    'implementationStatus',
    'implementationSourceUrl',
    'extractionStatus',
    'visualCheck',
    'idStatus',
  ]

  const rows = records.map((record) => {
    const costing = record.costing
    const annual = costing ? displayAnnual(costing.annual, period, convention) : period.map(() => null)
    const annualStatus = costing ? annualStatuses(costing, period.length) : period.map(() => 'unavailable')
    const published = costing ? toDisplayAmount(publishedFiveYearImpact(costing), convention) : null
    const rounding = costing && typeof costing.roundingDifference === 'number'
      ? toDisplayAmount(costing.roundingDifference, convention)
      : ''
    const cash = costing?.alternativeBasis
    const cashAnnual = cash ? displayAnnual(cash.annual, period, convention) : period.map(() => null)
    const cashStatus = cash ? annualStatuses(cash, period.length) : period.map(() => 'unavailable')
    const cashTotal = cash ? toDisplayAmount(cash.total, convention) : null
    return [
      electionYear ?? record.electionYear ?? '',
      record.indexOrdinal,
      record.party,
      record.label,
      record.sourceId,
      record.sourceUrl,
      record.publishedOn,
      record.topic,
      record.classificationSource,
      costing ? 'available' : 'unavailable',
      unit,
      convention,
      costing?.basis || '',
      ...annual,
      published,
      rounding,
      ...annualStatus,
      ...cashAnnual,
      cashTotal,
      ...cashStatus,
      record.implementationStatusUi,
      record.implementationEvidence?.sourceUrl || '',
      costing?.status || 'financial extraction pending',
      costing ? String(Boolean(costing.visual)) : '',
      record.idStatus,
    ].map(csvCell).join(',')
  })

  return [headers.join(','), ...rows].join('\n')
}

export function downloadCsv(filename, csvText) {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
