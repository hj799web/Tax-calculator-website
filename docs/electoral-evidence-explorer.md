# Electoral Evidence Explorer

Batch 6F.2. Read-only archive of Parliamentary Budget Officer electoral costings. This domain is independent of the tax calculator, budget simulator and projection model. The electoral collection is also available from the Evidence Explorer hub in development research preview.

## Architecture

| Concern | Location |
| --- | --- |
| Source datasets | `src/domains/electoral/data/` |
| Election registry | `src/domains/electoral/data/election-registry.json` |
| Schema validation | `src/domains/electoral/schema/validateCatalog.js` (`validateCatalogSchema` is generic; `validateElectionDataset` reads coverage from dataset metadata) |
| Policy classification | `src/domains/electoral/classification/policyTopics.js` |
| Fiscal calculations | `src/domains/electoral/fiscal/signConvention.js` |
| Annual cell statuses | `src/domains/electoral/fiscal/annualCells.js` |
| Search and filtering | `src/domains/electoral/search/filterProposals.js` |
| Implementation status | `src/domains/electoral/status/implementationStatus.js` |
| Source attribution and loading | `src/domains/electoral/repository.js` |
| Localization of research summaries | `src/domains/electoral/localization/researchSummaries.js` |
| CSV export | `src/domains/electoral/export/csvExport.js` |
| Interface | `src/views/ElectoralEvidenceView.vue` |
| Shared hub | `src/views/EvidenceExplorerView.vue` |

The explorer uses static, versioned JSON. It does not call a database server or an external runtime API.

## Datasets

- Primary source: `pbo-2025-catalog-complete-research.json` (schema version 2, election 45 / 2025). Imported from `docs/batch-6-evidence-research` commit `b497f801364aae045e80df8dcd56a510970e6bdd`, blob `28a373e82c26788e6586248e6b536beedfaeca19`.
- Provenance only: `pbo-2025-catalog-expanded.json` and `pbo-2025-catalog-pilot.json`.
- Research validator: `validate-pbo-2025-complete.mjs`.

The Canadian Election Study catalog is research metadata only. Private CES data and public-opinion scores are not imported. The public-opinion collection remains unavailable.

## Sign convention

Source amounts use the PBO cost convention: a positive cost worsens the budgetary balance; a negative cost improves it. The interface toggle converts displayed amounts to budgetary impact by reversing the sign. Published cumulative totals are never recalculated from rounded annual figures. Source blanks, printed dashes and unavailable observations stay distinct and are never shown as zero.

Cash and accrual estimates are stored and displayed separately. Component costings and interaction effects remain attached to the parent record. Individual proposals are never summed into party platform totals.

## Feature flag

`ELECTORAL_EVIDENCE_EXPLORER` is `false` by default. Public navigation does not link to the explorer while the flag is off.

For local review, open `/#/electoral-evidence?preview=electoral` or `/#/evidence?preview=research&collection=electoralCommitments` while running the development server. Production builds ignore the preview query.

Political presets, subjective badges and sentiment scoring remain disabled.

## Importing another election or additional costings

1. Add a versioned catalog JSON under `src/domains/electoral/data/` using the same record fields: `indexOrdinal`, `party`, `publishedOn`, `label`, `sourceId`, `sourceUrl`, `idStatus`, `implementationStatus`, `costing`.
2. Keep annual estimates in nominal CAD millions for the original costing years. Record the published total separately from the sum of annual figures, including any rounding difference.
3. Leave missing annual cells as `null` and record `annualCellStatus` as `source_blank`, `source_dash` or `unavailable`. Do not insert zeros.
4. Leave `costing` as `null` when extraction is pending. Do not insert zeros.
5. Require `implementationEvidence.sourceUrl` for every status other than `unknown`.
6. Register the election in `election-registry.json` with `status: "available"`, the dataset filename, monetary unit, original costing baseline and optional default proposal identifiers.
7. Add the catalog to the dataset map in `repository.js`. Costing periods, source-ID form, CSV year headers and coverage counts are read from the catalog and registry metadata.
8. Put expected coverage in the catalog `review` block so election-specific integrity checks do not require rewriting the generic schema validator.
9. Add French interface translations for new paraphrased labels and research summaries. Do not invent official French PBO titles.
10. Run `node src/domains/electoral/data/validate-pbo-2025-complete.mjs` for the 2025 catalog, then the electoral unit tests.

2019 and 2021 are registered as `not-imported` so later catalogs can be added without changing the route structure.

## Limitations

- The consolidated catalog is provisional research. Independent source verification remains outstanding.
- Arithmetic reconciliation is not independent source verification.
- Five completed costings do not record an accounting basis in the extracted record.
- Eight annual cells are source blanks and four are printed dashes.
- Implementation evidence exists for four records only. Legislative enactment is not treated as operational implementation or as an actual fiscal outcome.
- Official French PBO titles and costing text were not transcribed. French labels in the interface are translations of research paraphrases.
- Individual PBO page identities remain subject to the catalog `idStatus` notes.
