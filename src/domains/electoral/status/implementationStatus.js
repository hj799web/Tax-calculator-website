export const IMPLEMENTATION_STATUSES = [
  'unknown',
  'announced',
  'legislativelyEnacted',
  'partiallyImplemented',
  'fullyImplemented',
  'modified',
  'withdrawn',
  'predatingElection',
]

const SOURCE_STATUS_MAP = {
  unknown: 'unknown',
  announced: 'announced',
  enacted_core_measure: 'legislativelyEnacted',
  legislativelyEnacted: 'legislativelyEnacted',
  partiallyImplemented: 'partiallyImplemented',
  fullyImplemented: 'fullyImplemented',
  modified: 'modified',
  withdrawn: 'withdrawn',
  matching_policy_outcome_announced_before_election: 'predatingElection',
  predatingElection: 'predatingElection',
}

export function mapImplementationStatus(sourceStatus) {
  return SOURCE_STATUS_MAP[sourceStatus] || 'unknown'
}

export function implementationEvidenceRequired(uiStatus) {
  return uiStatus !== 'unknown'
}

export function validateImplementationRecord(record) {
  const uiStatus = mapImplementationStatus(record.implementationStatus)
  if (!implementationEvidenceRequired(uiStatus)) {
    return { ok: true, uiStatus, evidence: record.implementationEvidence || null }
  }
  const evidence = record.implementationEvidence
  if (!evidence || typeof evidence.sourceUrl !== 'string' || evidence.sourceUrl.length === 0) {
    return { ok: false, uiStatus, evidence: evidence || null, reason: 'missing-source' }
  }
  return { ok: true, uiStatus, evidence }
}

export function distinguishOutcome(uiStatus) {
  return {
    legislativeEnactment: uiStatus === 'legislativelyEnacted',
    operationalImplementation: uiStatus === 'partiallyImplemented' || uiStatus === 'fullyImplemented',
    actualFiscalOutcome: false,
    predatingElection: uiStatus === 'predatingElection',
  }
}
