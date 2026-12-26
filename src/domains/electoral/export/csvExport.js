import { MONEY_UNIT, publishedFiveYearImpact, toDisplayAmount } from '../fiscal/signConvention.js'

function csvCell(value) {
  if (value === null || value === undefined) return ''
  const text = String(value)
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

export function buildElectoralCsv(records, { convention = 'cost', electionYear = 2025 } = {}) {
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
    'year2026',
    'year2027',
    'year2028',
    'year2029',
    'year2030',
    'publishedTotal',
    'roundingDifference',
    'cashYear2026',
    'cashYear2027',
    'cashYear2028',
    'cashYear2029',
    'cashYear2030',
    'cashPublishedTotal',
    'implementationStatus',
    'implementationSourceUrl',
    'extractionStatus',
    'visualCheck',
    'idStatus',
  ]

  const rows = records.map((record) => {
    const costing = record.costing
    const annual = costing ? costing.annual.map((value) => toDisplayAmount(value, convention)) : [null, null, null, null, null]
    const published = costing ? toDisplayAmount(publishedFiveYearImpact(costing), convention) : null
    const cash = costing?.alternativeBasis
    const cashAnnual = cash ? cash.annual.map((value) => toDisplayAmount(value, convention)) : [null, null, null, null, null]
    const cashTotal = cash ? toDisplayAmount(cash.total, convention) : null
    return [
      electionYear,
      record.indexOrdinal,
      record.party,
      record.label,
      record.sourceId,
      record.sourceUrl,
      record.publishedOn,
      record.topic,
      record.classificationSource,
      costing ? 'available' : 'unavailable',
      MONEY_UNIT,
      convention,
      costing?.basis || '',
      ...annual,
      published,
      costing ? costing.roundingDifference : '',
      ...cashAnnual,
      cashTotal,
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
