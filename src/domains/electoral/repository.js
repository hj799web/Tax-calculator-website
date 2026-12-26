import expandedCatalog from './data/pbo-2025-catalog-expanded.json'
import pilotCatalog from './data/pbo-2025-catalog-pilot.json'
import electionRegistry from './data/election-registry.json'
import { classifyProposal } from './classification/policyTopics.js'
import { localizedResearch } from './localization/researchSummaries.js'
import { validateExpandedCatalog } from './schema/validateCatalog.js'
import { mapImplementationStatus, validateImplementationRecord } from './status/implementationStatus.js'

export function listElections() {
  return electionRegistry.elections
}

export function getPilotCatalog() {
  return pilotCatalog
}

export function getExpandedCatalog() {
  return expandedCatalog
}

export function getCatalogValidation() {
  return validateExpandedCatalog(expandedCatalog)
}

function normalizeRecord(record, catalog) {
  const classification = classifyProposal(record)
  const status = validateImplementationRecord(record)
  return {
    ...record,
    electionYear: 2025,
    electionNumber: catalog.election,
    topic: classification.topic,
    classificationSource: classification.classificationSource,
    implementationStatusUi: mapImplementationStatus(record.implementationStatus),
    implementationEvidenceValid: status.ok,
    financialAvailable: Boolean(record.costing),
    sourceInstitution: 'Office of the Parliamentary Budget Officer',
    costingPeriod: catalog.years,
    moneyUnit: catalog.moneyUnit,
    signConventionSource: catalog.sign,
    originalIndex: catalog.originalIndex,
    sourceIndex: catalog.sourceIndex,
    accessedOn: catalog.accessedOn,
  }
}

export function loadElectionArchive(year = 2025) {
  const election = electionRegistry.elections.find((entry) => entry.year === Number(year))
  if (!election || election.status !== 'available') {
    return {
      available: false,
      election: election || null,
      records: [],
      catalog: null,
    }
  }
  const records = expandedCatalog.records.map((record) => normalizeRecord(record, expandedCatalog))
  return {
    available: true,
    election,
    records,
    catalog: expandedCatalog,
    coverage: {
      indexed: records.length,
      costed: records.filter((record) => record.costing).length,
      pending: records.filter((record) => !record.costing).length,
      visual: records.filter((record) => record.costing?.visual === true).length,
      outcomes: records.filter((record) => record.implementationStatus !== 'unknown').length,
    },
  }
}

export function findProposal(sourceId, year = 2025) {
  return loadElectionArchive(year).records.find((record) => record.sourceId === sourceId) || null
}

export function localizeProposal(record, locale) {
  if (!record) return null
  return {
    ...record,
    localized: localizedResearch(record, locale),
  }
}
