import { classifyProposal } from '../classification/policyTopics.js'
import { annualSeriesComplete, isReportedAmount, reportedAnnualSum } from '../fiscal/annualCells.js'
import { validateImplementationRecord } from '../status/implementationStatus.js'

export function sourceIdPattern(electionNumber) {
  return new RegExp(`^EL-${electionNumber}-\\d{7}-P$`)
}

function createChecker() {
  const errors = []
  let checks = 0
  return {
    errors,
    get checks() {
      return checks
    },
    pass(condition, message) {
      checks += 1
      if (!condition) errors.push(message)
    },
  }
}

function annualCellValid(value, status) {
  if (status === 'reported' || status == null) return isReportedAmount(value) && (status == null || status === 'reported')
  if (status === 'source_blank' || status === 'source_dash' || status === 'unavailable') return value === null
  return false
}

function validateAnnualSeries(checker, series, years, label) {
  const annual = series?.annual
  const statuses = series?.annualCellStatus
  checker.pass(Array.isArray(annual) && annual.length === years.length, `annual length ${label}`)
  if (!Array.isArray(annual) || annual.length !== years.length) return false

  if (statuses != null) {
    checker.pass(Array.isArray(statuses) && statuses.length === years.length, `annual status length ${label}`)
  }

  const cellsOk = annual.every((value, index) => annualCellValid(value, statuses ? statuses[index] : (isReportedAmount(value) ? 'reported' : null)))
  checker.pass(cellsOk, `annual ${label}`)
  return cellsOk
}

/**
 * Generic catalog schema. Costing length, source-ID form and election identity
 * come from the dataset metadata rather than a single election's constants.
 * Missing annual cells stay null and keep their source status.
 */
export function validateCatalogSchema(catalog) {
  const checker = createChecker()
  checker.pass(catalog && Array.isArray(catalog.records), 'catalog.records missing')
  if (!catalog || !Array.isArray(catalog.records)) {
    return { ok: false, errors: checker.errors, checks: checker.checks }
  }

  const years = Array.isArray(catalog.years) ? catalog.years : []
  checker.pass(years.length > 0 && years.every((year) => Number.isInteger(year)), 'costing years metadata')
  checker.pass(Number.isInteger(catalog.election), 'election number metadata')
  checker.pass(new Set(catalog.records.map((record) => record.sourceId)).size === catalog.records.length, 'source IDs must be unique')

  const idPattern = Number.isInteger(catalog.election) ? sourceIdPattern(catalog.election) : null

  catalog.records.forEach((record, index) => {
    checker.pass(record.indexOrdinal === index + 1, `indexOrdinal ${index + 1}`)
    checker.pass(typeof record.sourceId === 'string' && record.sourceId.length > 0, `sourceId ${index + 1}`)
    if (idPattern) checker.pass(idPattern.test(record.sourceId), `sourceId ${record.sourceId}`)
    checker.pass(typeof record.sourceUrl === 'string' && record.sourceUrl.endsWith(`/${record.sourceId}`), `sourceUrl ${record.sourceId}`)
    const status = validateImplementationRecord(record)
    checker.pass(status.ok, `implementation evidence ${record.sourceId}`)
    if (!record.costing) return

    const costing = record.costing
    const annualOk = validateAnnualSeries(checker, costing, years, record.sourceId)
    checker.pass(Number.isSafeInteger(costing.total), `total ${record.sourceId}`)
    if (annualOk && Number.isSafeInteger(costing.total)) {
      if (annualSeriesComplete(costing.annual)) {
        const sum = costing.annual.reduce((total, value) => total + value, 0)
        checker.pass(costing.roundingDifference === costing.total - sum && Math.abs(costing.roundingDifference) <= 3, `rounding ${record.sourceId}`)
      } else {
        checker.pass(costing.roundingDifference == null, `incomplete rounding ${record.sourceId}`)
        const reportedSum = reportedAnnualSum(costing.annual)
        if (costing.reportedCellsSumDifference != null && reportedSum != null) {
          checker.pass(
            costing.reportedCellsSumDifference === costing.total - reportedSum,
            `reported sum difference ${record.sourceId}`,
          )
        }
      }
    }
    checker.pass([costing.policy, costing.method, costing.uncertainty].every((text) => typeof text === 'string' && text.length > 0), `method ${record.sourceId}`)
    if (costing.alternativeBasis) {
      const alt = costing.alternativeBasis
      const altOk = validateAnnualSeries(checker, alt, years, `cash ${record.sourceId}`)
      checker.pass(alt.basis === 'cash' && Number.isSafeInteger(alt.total), `cash basis ${record.sourceId}`)
      if (altOk && annualSeriesComplete(alt.annual)) {
        checker.pass(alt.annual.reduce((total, value) => total + value, 0) === alt.total, `cash ${record.sourceId}`)
      }
    }
    if (costing.components) {
      costing.components.forEach((part, partIndex) => {
        const partOk = validateAnnualSeries(checker, part, years, `component ${record.sourceId} ${partIndex}`)
        checker.pass(Number.isSafeInteger(part.total), `component total ${record.sourceId}`)
        if (partOk && annualSeriesComplete(part.annual)) {
          checker.pass(Math.abs(part.total - part.annual.reduce((total, value) => total + value, 0)) <= 3, `component ${record.sourceId}`)
        }
      })
      for (let year = 0; year < years.length; year += 1) {
        const parent = costing.annual[year]
        const parts = costing.components.map((part) => part.annual[year])
        if (!isReportedAmount(parent) || parts.some((value) => !isReportedAmount(value))) continue
        checker.pass(
          Math.abs(parent - parts.reduce((total, value) => total + value, 0)) <= 1,
          `component year ${record.sourceId}`,
        )
      }
      if (costing.components.every((part) => Number.isSafeInteger(part.total))) {
        checker.pass(Math.abs(costing.total - costing.components.reduce((total, part) => total + part.total, 0)) <= 1, `component total ${record.sourceId}`)
      }
    }
    const classification = classifyProposal(record)
    checker.pass(Boolean(classification.topic), `topic ${record.sourceId}`)
  })

  return {
    ok: checker.errors.length === 0,
    errors: checker.errors,
    checks: checker.checks,
  }
}

export function coverageFromCatalog(catalog) {
  const records = catalog?.records || []
  const annualCells = records.reduce((count, record) => count + (record.costing?.annual?.length || 0), 0)
  const statuses = records.flatMap((record) => record.costing?.annualCellStatus || [])
  return {
    indexed: records.length,
    costed: records.filter((record) => record.costing).length,
    pending: records.filter((record) => !record.costing).length,
    visual: records.filter((record) => record.costing?.visual === true).length,
    outcomes: records.filter((record) => record.implementationStatus !== 'unknown').length,
    annualCount: annualCells,
    sourceIds: records.filter((record) => record.sourceId).length,
    sourceBlankCells: statuses.filter((status) => status === 'source_blank').length,
    sourceDashCells: statuses.filter((status) => status === 'source_dash').length,
    reportedZeroCells: records.reduce((count, record) => (
      count + (record.costing?.annual || []).filter((value) => value === 0).length
    ), 0),
  }
}

function reviewValue(catalog, keys) {
  for (const key of keys) {
    if (catalog?.review?.[key] != null) return catalog.review[key]
  }
  return undefined
}

/**
 * Election-specific integrity checks. Expected coverage is read from the
 * dataset review block when present, otherwise from the supplied expectations.
 */
export function validateElectionDataset(catalog, expectations = {}) {
  const checker = createChecker()
  const coverage = coverageFromCatalog(catalog)
  const expected = {
    indexed: expectations.indexed ?? reviewValue(catalog, ['indexed', 'records']),
    withCosting: expectations.withCosting ?? reviewValue(catalog, ['withCosting']) ?? (
      reviewValue(catalog, ['indexed', 'records']) != null && catalog?.records?.every((record) => record.costing)
        ? catalog.records.length
        : undefined
    ),
    withVisualCostCheck: expectations.withVisualCostCheck ?? reviewValue(catalog, ['withVisualCostCheck']),
    withImplementationEvidence: expectations.withImplementationEvidence ?? reviewValue(catalog, ['withImplementationEvidence']),
    election: expectations.election ?? catalog?.election,
    years: expectations.years ?? catalog?.years,
    annualCells: expectations.annualCells ?? catalog?.review?.checks?.annualCells,
    sourceBlankCells: expectations.sourceBlankCells ?? catalog?.review?.sourceBlankCells,
    sourceDashCells: expectations.sourceDashCells ?? catalog?.review?.sourceDashCells,
    reportedZeroCells: expectations.reportedZeroCells ?? catalog?.review?.reportedZeroCells,
  }

  if (expected.indexed != null) checker.pass(coverage.indexed === expected.indexed, `expected ${expected.indexed} indexed proposals`)
  if (expected.withCosting != null) checker.pass(coverage.costed === expected.withCosting, `expected ${expected.withCosting} detailed costings`)
  if (expected.withVisualCostCheck != null) checker.pass(coverage.visual === expected.withVisualCostCheck, `expected ${expected.withVisualCostCheck} visual checks`)
  if (expected.withImplementationEvidence != null) {
    checker.pass(coverage.outcomes === expected.withImplementationEvidence, `expected ${expected.withImplementationEvidence} documented outcomes`)
  }
  if (expected.election != null) checker.pass(catalog?.election === expected.election, `election number ${expected.election}`)
  if (Array.isArray(expected.years)) {
    checker.pass(Array.isArray(catalog?.years) && catalog.years.join(',') === expected.years.join(','), 'costing years')
  }
  if (expected.withCosting != null && Array.isArray(catalog?.years)) {
    checker.pass(coverage.annualCount === expected.withCosting * catalog.years.length, 'annual estimate count')
  }
  if (expected.annualCells != null) checker.pass(coverage.annualCount === expected.annualCells, 'annual observation positions')
  if (expected.sourceBlankCells != null) checker.pass(coverage.sourceBlankCells === expected.sourceBlankCells, 'source blank cells')
  if (expected.sourceDashCells != null) checker.pass(coverage.sourceDashCells === expected.sourceDashCells, 'source dash cells')
  if (expected.reportedZeroCells != null) checker.pass(coverage.reportedZeroCells === expected.reportedZeroCells, 'reported zero cells')

  if (catalog?.review?.partyDocumentCounts) {
    Object.entries(catalog.review.partyDocumentCounts).forEach(([party, count]) => {
      checker.pass(catalog.records.filter((record) => record.party === party).length === count, `party count ${party}`)
    })
  }

  return {
    ok: checker.errors.length === 0,
    errors: checker.errors,
    checks: checker.checks,
    counts: coverage,
  }
}

export function validateExpandedCatalog(catalog) {
  const schema = validateCatalogSchema(catalog)
  const dataset = validateElectionDataset(catalog)
  return {
    ok: schema.ok && dataset.ok,
    errors: [...schema.errors, ...dataset.errors],
    checks: schema.checks + dataset.checks,
    counts: dataset.counts,
  }
}
