import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { FEATURES } from '../../src/features.js';
import { isElectoralEvidenceEnabled } from '../../src/domains/electoral/access.js';
import { classifyProposal, SUGGESTED_COMPARISONS } from '../../src/domains/electoral/classification/policyTopics.js';
import { buildElectoralCsv } from '../../src/domains/electoral/export/csvExport.js';
import { formatSignedMillions } from '../../src/domains/electoral/format/electoralFormat.js';
import { annualCellStatus, annualStatuses } from '../../src/domains/electoral/fiscal/annualCells.js';
import * as fiscalConvention from '../../src/domains/electoral/fiscal/signConvention.js';
import {
  accountingBasis,
  cashAlternative,
  publishedFiveYearImpact,
  roundingDifference,
  toDisplayAmount,
} from '../../src/domains/electoral/fiscal/signConvention.js';
import { RESEARCH_SUMMARIES_FR } from '../../src/domains/electoral/localization/researchSummaries.js';
import {
  validateCatalogSchema,
  validateElectionDataset,
  validateExpandedCatalog,
} from '../../src/domains/electoral/schema/validateCatalog.js';
import { filterProposals, normalizeSearchText } from '../../src/domains/electoral/search/filterProposals.js';
import { validPdfUrl } from '../../src/domains/electoral/status/extractionStatus.js';
import {
  distinguishOutcome,
  mapImplementationStatus,
  validateImplementationRecord,
} from '../../src/domains/electoral/status/implementationStatus.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const catalog = JSON.parse(readFileSync(join(root, 'src/domains/electoral/data/pbo-2025-catalog-complete-research.json'), 'utf8'));
const expanded = JSON.parse(readFileSync(join(root, 'src/domains/electoral/data/pbo-2025-catalog-expanded.json'), 'utf8'));
const pilot = JSON.parse(readFileSync(join(root, 'src/domains/electoral/data/pbo-2025-catalog-pilot.json'), 'utf8'));
const registry = JSON.parse(readFileSync(join(root, 'src/domains/electoral/data/election-registry.json'), 'utf8'));

const records = catalog.records.map((record) => {
  const classification = classifyProposal(record);
  return {
    ...record,
    topic: classification.topic,
    classificationSource: classification.classificationSource,
    implementationStatusUi: mapImplementationStatus(record.implementationStatus),
  };
});

assert.equal(FEATURES.ELECTORAL_EVIDENCE_EXPLORER, false);
assert.equal(FEATURES.EVIDENCE_EXPLORER, false);
assert.equal(FEATURES.PRESETS, false);
assert.equal(FEATURES.SENTIMENT, false);
assert.equal(FEATURES.BADGES, false);
assert.equal(isElectoralEvidenceEnabled({}), false);
assert.equal(isElectoralEvidenceEnabled({ preview: 'electoral' }), process.env.NODE_ENV !== 'production');
const evidenceAccess = readFileSync(join(root, 'src/domains/evidence/access.js'), 'utf8');
assert.match(evidenceAccess, /publicOpinion: \{ id: 'publicOpinion', status: 'unavailable' \}/);
assert.match(evidenceAccess, /export function isPublicOpinionCollectionAvailable\(\) \{\n  return false;/);

const validation = validateExpandedCatalog(catalog);
assert.equal(validation.ok, true, validation.errors.join('; '));
assert.equal(catalog.records.length, 60);
assert.equal(catalog.records.filter((record) => record.costing).length, 60);
assert.equal(catalog.records.filter((record) => record.sourceId).length, 60);
assert.equal(new Set(catalog.records.map((record) => record.sourceId)).size, 60);
assert.equal(catalog.records.reduce((count, record) => count + (record.costing ? record.costing.annual.length : 0), 0), 300);
assert.equal(catalog.records.filter((record) => record.costing?.visual === true).length, 44);
assert.equal(catalog.records.filter((record) => record.implementationStatus !== 'unknown').length, 4);
assert.equal(catalog.review.partyDocumentCounts.Conservative, 15);
assert.equal(catalog.review.partyDocumentCounts.Liberal, 13);
assert.equal(catalog.review.partyDocumentCounts.NDP, 12);
assert.equal(catalog.review.partyDocumentCounts.Green, 17);
assert.equal(catalog.review.partyDocumentCounts.Bloc, 3);
assert.equal(catalog.review.sourceBlankCells, 8);
assert.equal(catalog.review.sourceDashCells, 4);
assert.equal(catalog.review.reportedZeroCells, 0);
assert.equal(expanded.records.length, 60);
assert.equal(pilot.schemaVersion, 1);
assert.equal(pilot.records.length, 60);
assert.equal(registry.elections.find((election) => election.year === 2019).status, 'not-imported');
assert.equal(registry.elections.find((election) => election.year === 2021).status, 'not-imported');
assert.equal(registry.elections.find((election) => election.year === 2025).status, 'available');
assert.equal(registry.elections.find((election) => election.year === 2025).dataset, 'pbo-2025-catalog-complete-research.json');
assert.equal(registry.elections.find((election) => election.year === 2025).defaultAnalysisId, 'EL-45-1078606-P');
assert.equal('COSTING_YEARS' in fiscalConvention, false);
assert.equal('MONEY_UNIT' in fiscalConvention, false);

assert.equal(records.length, 60);
assert.equal(records.filter((record) => !record.costing).length, 0);
for (const record of records) {
  assert.ok(record.sourceId);
  assert.ok(record.publishedOn);
  assert.ok(record.sourceUrl);
  assert.ok(record.label);
  assert.ok(RESEARCH_SUMMARIES_FR[record.sourceId]?.label, `French label ${record.sourceId}`);
  assert.equal(publishedFiveYearImpact(record.costing), record.costing.total);
  assert.notEqual(record.costing.total, undefined);
  assert.equal(record.costing.annual.length, 5);
  assert.equal(record.costing.annualCellStatus.length, 5);
  record.costing.annual.forEach((value, index) => {
    const status = annualCellStatus(record.costing, index);
    if (status === 'reported') assert.equal(Number.isSafeInteger(value), true, record.sourceId);
    else assert.equal(value, null, `${record.sourceId} missing cell must stay null`);
    assert.notEqual(value, 0);
  });
  if (record.costing.annual.every((value) => Number.isSafeInteger(value))) {
    const sum = record.costing.annual.reduce((total, value) => total + value, 0);
    assert.equal(roundingDifference(record.costing), record.costing.total - sum);
  } else {
    assert.equal(record.costing.roundingDifference, null);
  }
  const status = validateImplementationRecord(record);
  assert.equal(status.ok, true, record.sourceId);
}

const pei = records.find((record) => record.sourceId === 'EL-45-1048493-P');
assert.equal(pei.costing.total, 1119);
assert.equal(publishedFiveYearImpact(pei.costing), 1119);

assert.equal(filterProposals(records, { party: 'Liberal' }).length, 13);
assert.equal(filterProposals(records, { party: 'Conservative' }).length, 15);
assert.equal(filterProposals(records, { party: 'NDP' }).length, 12);
assert.equal(filterProposals(records, { party: 'Green' }).length, 17);
assert.equal(filterProposals(records, { party: 'Bloc' }).length, 3);
assert.equal(filterProposals(records, { topic: 'personalIncomeTax' }).length >= 2, true);
assert.equal(filterProposals(records, { keyword: 'EL-45-1048889-P' }).length, 1);
assert.equal(filterProposals(records, { keyword: 'defence' }).length, 1);
assert.equal(filterProposals(records, { financial: 'available' }).length, 60);
assert.equal(filterProposals(records, { financial: 'pending' }).length, 0);
assert.equal(filterProposals(records, { status: 'legislativelyEnacted' }).length, 2);
assert.equal(filterProposals(records, { status: 'predatingElection' }).length, 2);
assert.equal(normalizeSearchText('Île-du-Prince-Édouard'), 'ile-du-prince-edouard');
assert.equal(filterProposals(records, { keyword: 'Île-du-Prince-Édouard', locale: 'fr' }).length, 2);
assert.equal(filterProposals(records, { keyword: 'ile-du-prince-edouard', locale: 'fr' }).length, 2);
assert.equal(filterProposals(records, { keyword: 'PRESTATION', locale: 'fr' }).length >= 2, true);
assert.equal(filterProposals(records, { keyword: 'défense', locale: 'fr' }).length, 1);
assert.equal(filterProposals(records, { keyword: 'defence', locale: 'fr' }).length, 1);
assert.equal(filterProposals(records, { keyword: 'EL-45-1048889-P', locale: 'fr' }).length, 1);

assert.equal(toDisplayAmount(24900, 'cost'), 24900);
assert.equal(toDisplayAmount(24900, 'budgetaryImpact'), -24900);
assert.equal(toDisplayAmount(-208, 'budgetaryImpact'), 208);
assert.equal(toDisplayAmount(0, 'budgetaryImpact'), 0);
assert.equal(toDisplayAmount(null, 'cost'), null);

const blankRecord = records.find((record) => record.sourceId === 'EL-45-1027837-P');
assert.deepEqual(annualStatuses(blankRecord.costing, 5), ['source_blank', 'reported', 'reported', 'reported', 'reported']);
assert.equal(blankRecord.costing.annual[0], null);
assert.equal(blankRecord.costing.total, -8696);

const dashRecord = records.find((record) => record.sourceId === 'EL-45-1022744-P');
assert.deepEqual(annualStatuses(dashRecord.costing, 5), ['reported', 'source_dash', 'source_dash', 'source_dash', 'source_dash']);
assert.equal(dashRecord.costing.annual.slice(1).every((value) => value === null), true);
assert.equal(dashRecord.costing.total, -1019);

assert.equal(formatSignedMillions(25769, 'en'), '+25,769');
assert.match(formatSignedMillions(25769, 'fr'), /25/);

const rounding = records.find((record) => record.sourceId === 'EL-45-1078606-P');
assert.equal(rounding.costing.total, -208);
assert.equal(rounding.costing.annual.reduce((total, value) => total + value, 0), -209);
assert.equal(rounding.costing.roundingDifference, 1);
assert.equal(publishedFiveYearImpact(rounding.costing), -208);
assert.equal(rounding.costing.components.length, 2);

const defence = records.find((record) => record.sourceId === 'EL-45-1048889-P');
assert.equal(accountingBasis(defence.costing), 'accrual');
assert.equal(cashAlternative(defence.costing).basis, 'cash');
assert.equal(cashAlternative(defence.costing).total, 46400);
assert.notEqual(defence.costing.total, cashAlternative(defence.costing).total);

const missingBasis = records.filter((record) => record.costing && !record.costing.basis);
assert.equal(missingBasis.length, 5);
missingBasis.forEach((record) => assert.equal(accountingBasis(record.costing), null));

const enacted = records.find((record) => record.sourceId === 'EL-45-1024567-P');
assert.equal(enacted.implementationStatusUi, 'legislativelyEnacted');
assert.equal(distinguishOutcome(enacted.implementationStatusUi).legislativeEnactment, true);
assert.equal(distinguishOutcome(enacted.implementationStatusUi).operationalImplementation, false);
assert.equal(distinguishOutcome(enacted.implementationStatusUi).actualFiscalOutcome, false);
assert.ok(enacted.implementationEvidence.sourceUrl);

const predating = records.find((record) => record.sourceId === 'EL-45-1031950-P');
assert.equal(predating.costing.total, 17045);
assert.equal(predating.implementationStatusUi, 'predatingElection');
assert.ok(predating.implementationEvidence.sourceUrl);

for (const pair of SUGGESTED_COMPARISONS) {
  assert.ok(records.find((record) => record.sourceId === pair.leftId));
  assert.ok(records.find((record) => record.sourceId === pair.rightId));
}

function parseCsv(text) {
  const lines = text.split('\n').filter(Boolean);
  const headers = lines[0].split(',');
  return lines.slice(1).map((line) => {
    const cells = [];
    let current = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (char === '"') {
        quoted = !quoted;
      } else if (char === ',' && !quoted) {
        cells.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    cells.push(current);
    return Object.fromEntries(headers.map((header, index) => [header, cells[index]]));
  });
}

function assertCsvRounding(convention) {
  const csv = buildElectoralCsv(records, {
    convention,
    electionYear: 2025,
    years: catalog.years,
    moneyUnit: 'nominal CAD millions',
  });
  const rows = parseCsv(csv);
  const samples = [
    records.find((record) => record.costing?.roundingDifference > 0),
    records.find((record) => record.costing?.roundingDifference < 0),
    records.find((record) => record.costing?.roundingDifference === 0),
  ];
  for (const record of samples) {
    const row = rows.find((entry) => entry.sourceId === record.sourceId);
    const annualSum = catalog.years.reduce((total, year) => total + Number(row[`year${year}`]), 0);
    const published = Number(row.publishedTotal);
    const rounding = Number(row.roundingDifference);
    assert.equal(published - annualSum, rounding, `${record.sourceId} ${convention} rounding identity`);
    assert.equal(rounding, toDisplayAmount(record.costing.roundingDifference, convention));
  }
  return csv;
}

const csv = assertCsvRounding('cost');
assertCsvRounding('budgetaryImpact');
assert.match(csv, /signConvention/);
assert.match(csv, /nominal CAD millions/);
assert.match(csv, /year2026/);
assert.match(csv, /year2026Status/);
assert.doesNotMatch(csv.split('\n')[0], /year2025/);
const genericCsv = buildElectoralCsv([{
  electionYear: 2019,
  indexOrdinal: 1,
  party: 'Example',
  label: 'Example proposal',
  sourceId: 'EL-43-0000001-P',
  sourceUrl: 'https://example.test/epc/43/EL-43-0000001-P',
  publishedOn: '2019-09-01',
  topic: 'other',
  classificationSource: 'fixture',
  implementationStatusUi: 'unknown',
  idStatus: 'fixture',
  costingPeriod: [2020, 2021],
  moneyUnit: 'nominal CAD millions',
  costing: null,
}], { convention: 'cost', electionYear: 2019, years: [2020, 2021], moneyUnit: 'nominal CAD millions' });
assert.match(genericCsv, /year2020,year2021/);
assert.match(genericCsv, /year2020Status,year2021Status/);
assert.match(genericCsv, /cashYear2020,cashYear2021/);
assert.doesNotMatch(genericCsv, /year2026/);
assert.match(csv, /EL-45-1048493-P/);
const blankRow = parseCsv(csv).find((row) => row.sourceId === 'EL-45-1027837-P');
assert.equal(blankRow.year2026, '');
assert.equal(blankRow.year2026Status, 'source_blank');
assert.notEqual(blankRow.year2026, '0');
const dashRow = parseCsv(csv).find((row) => row.sourceId === 'EL-45-1022744-P');
assert.equal(dashRow.year2027, '');
assert.equal(dashRow.year2027Status, 'source_dash');
assert.match(csv, /EL-45-1048889-P/);
assert.match(csv, /46400/);

const impactCsv = buildElectoralCsv(records, { convention: 'budgetaryImpact', electionYear: 2025, years: catalog.years });
assert.match(impactCsv, /budgetaryImpact/);
assert.match(impactCsv, /-46400/);

assert.equal(validPdfUrl('https://distribution-a617274656661637473.pbo-dpb.ca/91a1ce844d2d244892210a9b0070dfb8c9f254d2872a550ca500de0235d9db54'), true);
assert.equal(validPdfUrl(''), false);
assert.equal(validPdfUrl(null), false);

const genericCatalog = {
  schemaVersion: 2,
  election: 43,
  years: [2020, 2021],
  records: [{
    indexOrdinal: 1,
    party: 'Example',
    publishedOn: '2019-09-01',
    label: 'Example proposal',
    sourceId: 'EL-43-0000001-P',
    sourceUrl: 'https://example.test/epc/43/EL-43-0000001-P',
    idStatus: 'fixture',
    implementationStatus: 'unknown',
    costing: null,
  }],
};
assert.equal(validateCatalogSchema(genericCatalog).ok, true, validateCatalogSchema(genericCatalog).errors.join('; '));
assert.equal(validateElectionDataset(genericCatalog, { indexed: 60, election: 45 }).ok, false);
assert.equal(validateElectionDataset(catalog).ok, true);
assert.equal(validateExpandedCatalog(catalog).counts.indexed, 60);
assert.equal(validateExpandedCatalog(catalog).counts.costed, 60);
assert.equal(validateExpandedCatalog(catalog).counts.visual, 44);
assert.equal(validateExpandedCatalog(catalog).counts.outcomes, 4);
assert.equal(validateExpandedCatalog(catalog).counts.sourceBlankCells, 8);
assert.equal(validateExpandedCatalog(catalog).counts.sourceDashCells, 4);

const pendingFixture = {
  schemaVersion: 2,
  election: 43,
  years: [2020, 2021],
  records: [{
    indexOrdinal: 1,
    party: 'Example',
    publishedOn: '2019-09-01',
    label: 'Pending proposal',
    sourceId: 'EL-43-0000002-P',
    sourceUrl: 'https://example.test/epc/43/EL-43-0000002-P',
    idStatus: 'fixture',
    implementationStatus: 'unknown',
    costing: null,
  }],
};
assert.equal(validateCatalogSchema(pendingFixture).ok, true);
assert.equal(publishedFiveYearImpact(pendingFixture.records[0].costing), null);

const electoralDir = join(root, 'src/domains/electoral');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? walk(path) : [path];
});
for (const file of walk(electoralDir).filter((path) => /\.(js|vue|json)$/.test(path))) {
  const text = readFileSync(file, 'utf8');
  assert.doesNotMatch(text, /budgetSimulator|educationalPresets|reference-projection|tax-store|domains\/calculator|domains\/budget/);
}

console.log('electoral evidence unit checks passed');
