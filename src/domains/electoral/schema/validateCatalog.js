import { classifyProposal } from '../classification/policyTopics.js'
import { validateImplementationRecord } from '../status/implementationStatus.js'

export function validateExpandedCatalog(catalog) {
  const errors = []
  const check = (condition, message) => {
    if (!condition) errors.push(message)
  }

  check(catalog && Array.isArray(catalog.records), 'catalog.records missing')
  if (!catalog || !Array.isArray(catalog.records)) {
    return { ok: false, errors, checks: 0 }
  }

  let checks = 0
  const pass = (condition, message) => {
    checks += 1
    check(condition, message)
  }

  pass(catalog.records.length === 60, 'expected 60 indexed proposals')
  pass(new Set(catalog.records.map((record) => record.sourceId)).size === 60, 'source IDs must be unique')
  pass(Array.isArray(catalog.years) && catalog.years.join(',') === '2026,2027,2028,2029,2030', 'costing years')
  pass(catalog.election === 45, 'election number 45')

  let costed = 0
  let visual = 0
  let outcomes = 0
  let annualCount = 0

  catalog.records.forEach((record, index) => {
    pass(record.indexOrdinal === index + 1, `indexOrdinal ${index + 1}`)
    pass(/^EL-45-\d{7}-P$/.test(record.sourceId), `sourceId ${record.sourceId}`)
    pass(typeof record.sourceUrl === 'string' && record.sourceUrl.endsWith(`/${record.sourceId}`), `sourceUrl ${record.sourceId}`)
    const status = validateImplementationRecord(record)
    pass(status.ok, `implementation evidence ${record.sourceId}`)
    if (record.implementationStatus !== 'unknown') outcomes += 1
    if (!record.costing) return
    costed += 1
    const costing = record.costing
    annualCount += Array.isArray(costing.annual) ? costing.annual.length : 0
    if (costing.visual === true) visual += 1
    pass(Array.isArray(costing.annual) && costing.annual.length === 5 && costing.annual.every(Number.isSafeInteger), `annual ${record.sourceId}`)
    pass(Number.isSafeInteger(costing.total), `total ${record.sourceId}`)
    const sum = costing.annual.reduce((total, value) => total + value, 0)
    pass(costing.roundingDifference === costing.total - sum && Math.abs(costing.roundingDifference) <= 3, `rounding ${record.sourceId}`)
    pass([costing.policy, costing.method, costing.uncertainty].every((text) => typeof text === 'string' && text.length > 0), `method ${record.sourceId}`)
    if (costing.alternativeBasis) {
      const alt = costing.alternativeBasis
      pass(alt.basis === 'cash' && alt.annual.reduce((total, value) => total + value, 0) === alt.total, `cash ${record.sourceId}`)
    }
    if (costing.components) {
      costing.components.forEach((part) => {
        pass(part.annual.length === 5 && part.annual.every(Number.isSafeInteger) && Math.abs(part.total - part.annual.reduce((total, value) => total + value, 0)) <= 3, `component ${record.sourceId}`)
      })
      for (let year = 0; year < 5; year += 1) {
        pass(Math.abs(costing.annual[year] - costing.components.reduce((total, part) => total + part.annual[year], 0)) <= 1, `component year ${record.sourceId}`)
      }
      pass(Math.abs(costing.total - costing.components.reduce((total, part) => total + part.total, 0)) <= 1, `component total ${record.sourceId}`)
    }
    const classification = classifyProposal(record)
    pass(Boolean(classification.topic), `topic ${record.sourceId}`)
  })

  pass(costed === 25, 'expected 25 detailed costings')
  pass(visual === 17, 'expected 17 visual checks')
  pass(outcomes === 4, 'expected 4 documented outcomes')
  pass(annualCount === 125, 'expected 125 annual estimates')

  return {
    ok: errors.length === 0,
    errors,
    checks,
    counts: {
      records: catalog.records.length,
      costed,
      visual,
      outcomes,
      annualCount,
    },
  }
}
