import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { FEATURES } from '../../src/features.js';
import { isElectoralEvidenceEnabled } from '../../src/domains/electoral/access.js';
import { classifyProposal, SUGGESTED_COMPARISONS } from '../../src/domains/electoral/classification/policyTopics.js';
import { buildElectoralCsv } from '../../src/domains/electoral/export/csvExport.js';
import { formatSignedMillions } from '../../src/domains/electoral/format/electoralFormat.js';
import {
  accountingBasis,
  cashAlternative,
  publishedFiveYearImpact,
  roundingDifference,
  toDisplayAmount,
} from '../../src/domains/electoral/fiscal/signConvention.js';
import { RESEARCH_SUMMARIES_FR } from '../../src/domains/electoral/localization/researchSummaries.js';
import { validateExpandedCatalog } from '../../src/domains/electoral/schema/validateCatalog.js';
import { filterProposals } from '../../src/domains/electoral/search/filterProposals.js';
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
assert.equal(filterProposals(records, { financial: 'available' }).length, 25);
assert.equal(filterProposals(records, { financial: 'pending' }).length, 35);
assert.equal(filterProposals(records, { status: 'legislativelyEnacted' }).length, 2);
assert.equal(filterProposals(records, { status: 'predatingElection' }).length, 2);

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

const csv = buildElectoralCsv(records, { convention: 'budgetaryImpact', electionYear: 2025 });
assert.match(csv, /signConvention/);
assert.match(csv, /budgetaryImpact/);
assert.match(csv, /nominal CAD millions/);
assert.match(csv, /EL-45-1048493-P/);
assert.doesNotMatch(csv.split('\n').find((line) => line.includes('EL-45-1048493-P')), /(?:^|,)0(?:,|$)/);
const pendingRow = csv.split('\n').find((line) => line.includes('EL-45-1048493-P'));
assert.match(pendingRow, /unavailable/);
assert.match(csv, /EL-45-1048889-P/);
assert.match(csv, /46400|-46400/);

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
