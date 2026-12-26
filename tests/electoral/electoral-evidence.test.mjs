import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { FEATURES } from '../../src/features.js';
import { isElectoralEvidenceEnabled } from '../../src/domains/electoral/access.js';
import { classifyProposal, SUGGESTED_COMPARISONS } from '../../src/domains/electoral/classification/policyTopics.js';
import { buildElectoralCsv } from '../../src/domains/electoral/export/csvExport.js';
import { formatSignedMillions } from '../../src/domains/electoral/format/electoralFormat.js';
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
const catalog = JSON.parse(readFileSync(join(root, 'src/domains/electoral/data/pbo-2025-catalog-expanded.json'), 'utf8'));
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
assert.equal(FEATURES.PRESETS, false);
assert.equal(FEATURES.SENTIMENT, false);
assert.equal(FEATURES.BADGES, false);
assert.equal(isElectoralEvidenceEnabled({}), false);
assert.equal(isElectoralEvidenceEnabled({ preview: 'electoral' }), process.env.NODE_ENV !== 'production');

const validation = validateExpandedCatalog(catalog);
assert.equal(validation.ok, true, validation.errors.join('; '));
assert.equal(catalog.records.length, 60);
assert.equal(catalog.records.filter((record) => record.costing).length, 25);
assert.equal(catalog.records.filter((record) => record.sourceId).length, 60);
assert.equal(catalog.records.reduce((count, record) => count + (record.costing ? record.costing.annual.length : 0), 0), 125);
assert.equal(catalog.records.filter((record) => record.costing?.visual === true).length, 17);
assert.equal(catalog.records.filter((record) => record.implementationStatus !== 'unknown').length, 4);
assert.equal(pilot.schemaVersion, 1);
assert.equal(pilot.records.length, 60);
assert.equal(registry.elections.find((election) => election.year === 2019).status, 'not-imported');
assert.equal(registry.elections.find((election) => election.year === 2021).status, 'not-imported');
assert.equal(registry.elections.find((election) => election.year === 2025).status, 'available');
assert.equal(registry.elections.find((election) => election.year === 2025).defaultAnalysisId, 'EL-45-1078606-P');
assert.equal('COSTING_YEARS' in fiscalConvention, false);
assert.equal('MONEY_UNIT' in fiscalConvention, false);

assert.equal(records.length, 60);
assert.equal(records.filter((record) => !record.costing).length, 35);
for (const record of records) {
  assert.ok(RESEARCH_SUMMARIES_FR[record.sourceId]?.label, `French label ${record.sourceId}`);
  if (!record.costing) {
    assert.equal(publishedFiveYearImpact(record.costing), null);
    assert.equal(toDisplayAmount(publishedFiveYearImpact(record.costing), 'cost'), null);
  } else {
    assert.equal(publishedFiveYearImpact(record.costing), record.costing.total);
    assert.notEqual(record.costing.total, undefined);
    const sum = record.costing.annual.reduce((total, value) => total + value, 0);
    assert.equal(roundingDifference(record.costing), record.costing.total - sum);
  }
  const status = validateImplementationRecord(record);
  assert.equal(status.ok, true, record.sourceId);
}

const pending = records.find((record) => record.sourceId === 'EL-45-1048493-P');
assert.equal(pending.costing, null);
assert.equal(fiveYearOrUnavailable(pending), 'unavailable');

function fiveYearOrUnavailable(record) {
  return record.costing ? record.costing.total : 'unavailable';
}

assert.equal(filterProposals(records, { party: 'Liberal' }).length, 13);
assert.equal(filterProposals(records, { topic: 'personalIncomeTax' }).length >= 2, true);
assert.equal(filterProposals(records, { keyword: 'EL-45-1048889-P' }).length, 1);
assert.equal(filterProposals(records, { keyword: 'defence' }).length, 1);
assert.equal(filterProposals(records, { financial: 'available' }).length, 25);
assert.equal(filterProposals(records, { financial: 'pending' }).length, 35);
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
assert.equal(formatSignedMillions(25769, 'en'), '+25,769');
assert.match(formatSignedMillions(25769, 'fr'), /25/);

const rounding = records.find((record) => record.sourceId === 'EL-45-1078606-P');
assert.equal(rounding.costing.total, -208);
assert.equal(rounding.costing.annual.reduce((total, value) => total + value, 0), -209);
assert.equal(rounding.costing.roundingDifference, 1);
assert.equal(publishedFiveYearImpact(rounding.costing), -208);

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
assert.equal(predating.costing, null);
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
assert.match(genericCsv, /cashYear2020,cashYear2021/);
assert.doesNotMatch(genericCsv, /year2026/);
assert.match(csv, /EL-45-1048493-P/);
assert.doesNotMatch(csv.split('\n').find((line) => line.includes('EL-45-1048493-P')), /(?:^|,)0(?:,|$)/);
const pendingRow = csv.split('\n').find((line) => line.includes('EL-45-1048493-P'));
assert.match(pendingRow, /unavailable/);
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
assert.equal(validateExpandedCatalog(catalog).counts.costed, 25);
assert.equal(validateExpandedCatalog(catalog).counts.visual, 17);
assert.equal(validateExpandedCatalog(catalog).counts.outcomes, 4);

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
