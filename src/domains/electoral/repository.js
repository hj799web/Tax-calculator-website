import completeCatalog from './data/pbo-2025-catalog-complete-research.json'
import expandedCatalog from './data/pbo-2025-catalog-expanded.json'
import pilotCatalog from './data/pbo-2025-catalog-pilot.json'
import electionRegistry from './data/election-registry.json'
import { classifyProposal } from './classification/policyTopics.js'
import { localizedResearch } from './localization/researchSummaries.js'
import { coverageFromCatalog, validateExpandedCatalog } from './schema/validateCatalog.js'
import { mapImplementationStatus, validateImplementationRecord } from './status/implementationStatus.js'

const DATASETS = {
  'pbo-2025-catalog-complete-research.json': completeCatalog,
  'pbo-2025-catalog-expanded.json': expandedCatalog,
}

export function listElections() {
  return electionRegistry.elections
}

export function defaultElectionYear() {
  return electionRegistry.elections.find((election) => election.status === 'available')?.year ?? null
}

export function getPilotCatalog() {
  return pilotCatalog
}

export function getExpandedCatalog() {
  return expandedCatalog
}

export function getCompleteCatalog() {
  return completeCatalog
}

export function getCatalogValidation() {
  return validateExpandedCatalog(completeCatalog)
}

function catalogForElection(election) {
  if (!election?.dataset) return null
  return DATASETS[election.dataset] || null
}

function normalizeRecord(record, catalog, election) {
  const classification = classifyProposal(record)
  const status = validateImplementationRecord(record)
  return {
    ...record,
    electionYear: election.year,
    electionNumber: catalog.election,
    topic: classification.topic,
    classificationSource: classification.classificationSource,
    implementationStatusUi: mapImplementationStatus(record.implementationStatus),
    implementationEvidenceValid: status.ok,
    financialAvailable: Boolean(record.costing),
    sourceInstitution: 'Office of the Parliamentary Budget Officer',
    costingPeriod: catalog.years,
    moneyUnit: election.moneyUnit || catalog.moneyUnit,
    originalBaseline: election.originalBaseline || catalog.originalBaseline || null,
    originalBaselineFr: election.originalBaselineFr || catalog.originalBaselineFr || null,
    signConventionSource: catalog.sign,
    originalIndex: catalog.originalIndex,
    sourceIndex: catalog.sourceIndex,
    accessedOn: catalog.accessedOn,
  }
}

export function loadElectionArchive(year = defaultElectionYear()) {
  const election = electionRegistry.elections.find((entry) => entry.year === Number(year))
  const catalog = catalogForElection(election)
  if (!election || election.status !== 'available' || !catalog) {
    return {
      available: false,
      election: election || null,
      records: [],
      catalog: null,
    }
  }
  const records = catalog.records.map((record) => normalizeRecord(record, catalog, election))
  const coverage = coverageFromCatalog(catalog)
  return {
    available: true,
    election,
    records,
    catalog,
    coverage: {
      indexed: coverage.indexed,
      costed: coverage.costed,
      pending: coverage.pending,
      visual: coverage.visual,
      outcomes: coverage.outcomes,
      sourceBlankCells: coverage.sourceBlankCells,
      sourceDashCells: coverage.sourceDashCells,
    },
  }
}

export function findProposal(sourceId, year = defaultElectionYear()) {
  return loadElectionArchive(year).records.find((record) => record.sourceId === sourceId) || null
}

export function localizeProposal(record, locale) {
  if (!record) return null
  return {
    ...record,
    localized: localizedResearch(record, locale),
  }
}
