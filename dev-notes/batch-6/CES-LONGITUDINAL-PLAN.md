# CES longitudinal research — provisional crosswalk and release gates

December 24, 2026. Internal research specification only. No survey microdata or aggregate estimates in this commit.

## Source review
- 2019 online codebook, v1.0 April 29 2020, section 8.3.5, printed pp. 121–124: https://dimension.usherbrooke.ca/documents/CES2019Codebook.pdf . Text inspected; page screenshot request failed.
- 2021: public-release codebook dated Nov 1 2023 and owner-supplied CSV; see CES2021-PILOT.md. Expanded private research package reports 30 national distributions (15 items/arms, 2 weights), 201 available and 37 suppressed subgroup distributions. Tax contribution routing and income coding remain unresolved.
- 2025 preliminary codebook dated June 6 2025, pp. 65–72: https://c-dem.ca/wp-content/uploads/2025/06/CES-2025-Preliminary-Codebook.pdf . Text and education page screenshot inspected. The preliminary weighting section lists cps21/pes21 variable names; do not assume these are the final file names.
- Archive links: 2019 online https://doi.org/10.5683/SP3/ZRKSXR and https://doi.org/10.7910/DVN/DUS88V ; 2021 https://doi.org/10.5683/SP3/MMXTFC and https://doi.org/10.7910/DVN/XBZHKC ; 2025 https://doi.org/10.5683/SP4/SSIISF and https://doi.org/10.7910/DVN/2YAQ8D . Neither 2019 nor 2025 microdata acquired in this review.

## Candidate campaign spending series
All candidate items use four codes: 1 less, 2 about same, 3 more, 4 don't know/prefer not to answer. Preserve code 4; exclude actual missing values with counts. Common English question wording and codes establish a candidate comparison, not final equivalence of sample, routing, fieldwork or context.

| Topic | 2019 | 2021 | 2025 preliminary |
|---|---|---|---|
| Education | cps19_spend_educ | cps21_spend_educ | cps25_spend_educ |
| Environment | cps19_spend_env | cps21_spend_env | cps25_spend_env |
| Defence | cps19_spend_defence | cps21_spend_defence | cps25_spend_defence |
| Immigrants and minorities | cps19_spend_imm_min | cps21_spend_imm_min | cps25_spend_imm_min |
| Justice/law | cps19_spend_just_law | cps21_spend_just_law | cps25_spend_just_law |
| Indigenous reconciliation | not in 2019 spending block | cps21_spend_rec_indi | cps25_spend_rec_indi |
| Affordable housing | not in 2019 spending block | cps21_spend_afford_h | cps25_spend_afford_h |
| National childcare | not in 2019 spending block | cps21_spend_nation_c | cps25_spend_nation_c |

Justice/law is embedded wording: resolve each year's assignment and wording before comparing separate arms. Housing/childcare routing must be checked before comparing 2021 and 2025. 2019 spending block randomizes five questions; don't substitute zero for a missing topic. Other questions elsewhere in 2019 not ruled out. Begin with four simple common topics; retain year-specific questions in explorer. Never interpolate missing years or present independent repeated cross-sections as same-person changes.

## Acquisition and verification
Acquire original data plus final codebook, release version, file checksum, terms and citation for each year. Start 2019 online/2025 web, then 2015, 2011, 2008, older CES and Democracy Checkups (2019–2023 listed at https://c-dem.ca/datasets/). Keep survey variants and waves separate. R package ces v1.1.0 documents download_ces_dataset, download_all_ces_datasets and download_pdf_codebook (https://cran.r-project.org/web/packages/ces/index.html); its 2025 source is Harvard, so the outage can still block it. No live download verified. 
Check fieldwork, population, mode, wave, weights, census calibration, response codes, routing, EN/FR wording and missing values. Use the appropriate wave-specific weights; no conventional probability-sample margin of error for nonprobability panels. For single-axis descriptive subgroups retain proposed screen n>=100, Kish effective n>=100, every category n>=10. No targeted political messaging, inferred individual opinions or personalized political scoring. Keep public opinion invariant to budget sliders. Reconcile alternative weights and independently replicate each distribution. Extend question families (inequality, redistribution, taxation, government intervention) only after this validation. Income comparison pending exact coding and definition check.

## Publication permission
CORA describes Odesi access for non-commercial users: https://www.queensu.ca/cora/about . The exact 2021 archive release and license could not be retrieved via Borealis or DataCite in this session. Contact cora@queensu.ca and admin@c-dem.ca for dataset-specific terms for derived aggregate display/download on a free educational website operated by a for-profit corporation. Do not represent the free website as a nonprofit organization. Ask about future monetization and redistribution separately; obtain appropriate attribution. Neither free access nor the R package's MIT software license establishes data reuse terms. No permission request sent by this commit.

## Implementation release gates
Phase 1: read-only historical public opinion research, validated aggregate schema, bilingual question metadata, source and wave labels, methodology, suppressed/unavailable state; use synthetic development fixtures until publication rights confirmed. Phase 2: verified longitudinal comparisons (no invented points), regional and demographic descriptive summaries, downloadable aggregate extracts only where authorized. Phase 3: link by policy topic to historical finances and archived PBO costings without converting preferences into dollar amounts or combining these different evidence types. Existing legacy sentiment remains disabled. Neutral educational presets can be implemented independently on canonical fiscal engine with preview, consent and regression tests. All production PRs and deployment require owner approval.
