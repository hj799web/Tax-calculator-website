import { classifyProposal } from '../classification/policyTopics.js'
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

/**
 * Generic catalog schema. Costing length, source-ID form and election identity
 * come from the dataset metadata rather than a single election's constants.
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
    checker.pass(
      Array.isArray(costing.annual)
        && costing.annual.length === years.length
        && costing.annual.every(Number.isSafeInteger),
      `annual ${record.sourceId}`,
    )
    checker.pass(Number.isSafeInteger(costing.total), `total ${record.sourceId}`)
    if (Array.isArray(costing.annual) && costing.annual.every(Number.isSafeInteger) && Number.isSafeInteger(costing.total)) {
      const sum = costing.annual.reduce((total, value) => total + value, 0)
      checker.pass(costing.roundingDifference === costing.total - sum && Math.abs(costing.roundingDifference) <= 3, `rounding ${record.sourceId}`)
    }
    checker.pass([costing.policy, costing.method, costing.uncertainty].every((text) => typeof text === 'string' && text.length > 0), `method ${record.sourceId}`)
    if (costing.alternativeBasis) {
      const alt = costing.alternativeBasis
      checker.pass(
        alt.basis === 'cash'
          && Array.isArray(alt.annual)
          && alt.annual.length === years.length
          && alt.annual.reduce((total, value) => total + value, 0) === alt.total,
        `cash ${record.sourceId}`,
      )
    }
    if (costing.components) {
      costing.components.forEach((part) => {
        checker.pass(
          Array.isArray(part.annual)
            && part.annual.length === years.length
            && part.annual.every(Number.isSafeInteger)
            && Math.abs(part.total - part.annual.reduce((total, value) => total + value, 0)) <= 3,
          `component ${record.sourceId}`,
        )
      })
      for (let year = 0; year < years.length; year += 1) {
        checker.pass(
          Math.abs(costing.annual[year] - costing.components.reduce((total, part) => total + part.annual[year], 0)) <= 1,
          `component year ${record.sourceId}`,
        )
      }
      checker.pass(Math.abs(costing.total - costing.components.reduce((total, part) => total + part.total, 0)) <= 1, `component total ${record.sourceId}`)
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
  return {
    indexed: records.length,
    costed: records.filter((record) => record.costing).length,
    pending: records.filter((record) => !record.costing).length,
    visual: records.filter((record) => record.costing?.visual === true).length,
    outcomes: records.filter((record) => record.implementationStatus !== 'unknown').length,
    annualCount: records.reduce((count, record) => count + (record.costing?.annual?.length || 0), 0),
    sourceIds: records.filter((record) => record.sourceId).length,
  }
}

/**
 * Election-specific integrity checks. Expected coverage is read from the
 * dataset review block when present, otherwise from the supplied expectations.
 */
export function validateElectionDataset(catalog, expectations = {}) {
  const checker = createChecker()
  const coverage = coverageFromCatalog(catalog)
  const expected = {
    indexed: expectations.indexed ?? catalog?.review?.indexed,
    withCosting: expectations.withCosting ?? catalog?.review?.withCosting,
    withVisualCostCheck: expectations.withVisualCostCheck ?? catalog?.review?.withVisualCostCheck,
    withImplementationEvidence: expectations.withImplementationEvidence ?? catalog?.review?.withImplementationEvidence,
    election: expectations.election ?? catalog?.election,
    years: expectations.years ?? catalog?.years,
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
