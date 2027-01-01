# D5B — Initial source register

Checked 2026-12-31, against development 684418404816c2e1042ffb8eaf760cf65b9bcdf2. This register separates newly inspected public evidence from earlier repository-reported verification. A source index check is not full cell-level validation.

| Source | Coverage / vintage | Repository reference | Current review status |
|---|---|---|---|
| [CRA annual rates 2025](https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/last-year.html), [2026](https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html) | Annual income-year rates; rolling links require year check | dev-notes/tax-accuracy/annual-sources.md | 2025/26 pages found and annual-rate distinction checked; no new full schedule comparison |
| [Revenu Québec annual rates](https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/income-tax-rates/) | Regional income tax | dev-notes/tax-accuracy/federal-quebec-sources.md | Search result confirms 2025/26 coverage; direct retrieval blocked; detailed review pending |
| [CPP rates](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html), [EI rates](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html), QPP/QPIP, annual return forms | Contributions and return-specific rules 2023–26 | dev-notes/tax-accuracy/annual-income-sources.md; regional-sources.md; federal-quebec-sources.md | Existing documented review; not newly reopened or rechecked in D5 |
| [Fiscal Reference Tables, November 2026](https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026.html) | Public Accounts accrual; 2021–22 to 2025–26 | src/domains/budget/data/federalActuals2026.json | New 40-cell comparison below; detailed component audit still pending |
| [Public Accounts 2026 Volume I section 3](https://www.tpsgc-pwgsc.gc.ca/recgen/cpc-pac/2026/vol1/s3/index-eng.html), [expenses table](https://www.tpsgc-pwgsc.gc.ca/recgen/cpc-pac/2026/vol1/s3/charges-expenses-eng.html) | Table 3.6, 2023/24/26 publications and comparative columns | src/domains/budget/data/portfolioExpenses2026.json; dev-notes/batch-4c/source-verification-2026-12-20.md | Earlier repository reports 105 selected rows checked; new D5 direct expenses page failed retrieval, no independent row audit claimed |
| [Budget 2026 Annex 1](https://www.budget.canada.ca/2026/report-rapport/anx1-en.html) | Published 2026–27 to 2030–31 outlook, November 2026 | src/domains/budget/data/economicReference2026.json | Table A1.8 opened; published balances, closing debt, revenue, debt charges and ratios match stored headline series by inspection; no full component/assumption audit |
| [Statistics Canada 36-10-0699-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610069901) | Annual nominal GDP, release 2026-11-30, vector v1592185792 | src/domains/budget/data/statcanNominalGdp20261130.json | Table ID, title and release verified; individual vector values not independently extracted in D5 |
| Homepage education | Twelve service profiles | dev-notes/batch-8/D2-SOURCE-REGISTER.md | Full source-by-source audit pending |

## Newly compared fiscal values

Public pages opened: [Part 1](https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-1.html) Tables 1, 2 and 3; [Part 2](https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-2.html) Tables 7 and 10. Monetary values are nominal CAD millions, except debt/GDP (%). The source rows were transcribed from the opened HTML and compared in JavaScript against the eight corresponding fields in the actual repository JSON. 40/40 exact matches; no discrepancies. This is a targeted validation of five supported fiscal years, not the research-only historical explorer.

| FY | Revenue | Expense | Signed balance | Closing accumulated deficit | Debt charges | Published debt/GDP | Personal income tax | OAS benefits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2021–22 | 413277 | 503592 | -90315 | 1139975 | 24487 | 45.0 | 198385 | 60774 |
| 2022–23 | 447815 | 483137 | -35322 | 1173013 | 34955 | 41.0 | 207872 | 69392 |
| 2023–24 | 459549 | 521425 | -61876 | 1236151 | 47273 | 41.7 | 217696 | 76036 |
| 2024–25 | 510951 | 547299 | -36348 | 1266484 | 53410 | 40.7 | 234319 | 80294 |
| 2025–26 | 526412 | 565728 | -39316 | 1306114 | 53541 | 40.2 | 247735 | 82741 |

Review order: full active-data component audit; annual return updates; source conflicts and missing values; projection component validation; gated historical and PBO costings separately. Do not treat arithmetic identities, older repository claims or green CI as a substitute for direct source review. Do not activate research features in D5. Archive exact source editions and record reviewer, date, cell range, discrepancy and resolution when doing further checks.
