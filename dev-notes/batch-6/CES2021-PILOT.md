# CES 2021 pilot — ingestion and validation record

December 24, 2026. Research only; no production activation, merge, or deployment.

## Input and provenance
User supplied cora-cdem-ces-E-2021_F1.csv (20,968 campaign records; 1,090 columns; 20,968 distinct campaign response IDs; no missing IDs).
SHA-256: 647275ae98b5a2c4adaac085022ae06c00f4a8a81cd55d4ec1645901084b05e0
Exact repository release/version still to be verified; CSV column count differs from the 1,062 variables listed in the November 1, 2023 codebook. Required analysis variables and codebook coding were verified. The file contains invalid UTF-8 in unrelated text fields; use Latin-1 decoding for this numeric/ASCII-only extraction, not as a claim about the original textual encoding.

Dataset citation: Stephenson, Laura B., Allison Harell, Daniel Rubenson and Peter John Loewen, 2021 Canadian Election Study. https://doi.org/10.7910/DVN/XBZHKC ; alternative archive https://doi.org/10.5683/SP3/MMXTFC .
Codebook: https://www.cnes.community/wp-content/uploads/2024/10/2021-Canadian-Election-Study-Technical-Report-and-Codebook-v2.pdf ; public release November 1, 2023; printed pp. 1–5, 13, 17, 90–95.
Campaign fieldwork August 17–September 19, 2021. Online quota sample; adult Canadian citizens and permanent residents. Original full and restricted campaign weights rake to 2016 Census province, gender, age and education margins.

## Changes to initial analysis plan
- Positive finite cps21_weight_general_all weights: 20,921; 47 territorial respondents have no full weights and are excluded. Restricted-weight sample: 18,963 positive weights.
- Use all four response codes: 1 less, 2 same, 3 more, 4 combined don't know/prefer not to answer. Keep code 4 in denominator; genuinely absent answers excluded and counted.
- Housing and childcare are mutually exclusive randomized questions. Use Governmentspending_affordablehou and Governmentspending_affordableho0 flags, not a general missing-response classification. Validate exact agreement between assigned flags and observed answers. All assigned weighted responses were coded 1–4.
- The previously deferred justice item is now usable as two separate randomized wording arms, using justice_law. The wording treatments must not be pooled as one policy estimate.
- Five unsplit spending items plus two housing/childcare items and two justice wording arms = nine distributions. No demographic or party subgroup breakdowns in this national pilot.
- Tabulate each using the general and restricted campaign weights. Weighted share equals sum of eligible valid weights for response category divided by the total valid weight in that question/arm. Keep full precision, unweighted category counts, assignment counts, excluded-weight counts, missing counts, weighted denominators and Kish effective n. No probability-sampling margin of error; weighting cannot eliminate coverage or selection bias.
- Results must remain historical survey evidence, independent of the simulator and its inputs; no prediction of approval of a specific budget, no personalized targeting, no dollar amounts inferred from preference percentages.

## Verification
A standard-library Python CSV reader and an independent pandas/NumPy implementation were executed against the exact supplied input. All 18 weighted distributions were computed, with valid counts, assigned counts, weighted denominators, category counts and shares cross-checked (198 comparisons passed). Maximum full vs restricted estimate difference was approximately 0.504 percentage points; this is a sensitivity diagnostic, not a measure of total survey error.
The original R draft has not been run and does not implement all split-arm refinements; use the tested Python pilot rather than that draft for this input.
A research-only aggregate JSON and both executed scripts were delivered to the owner as a separate archive. Neither microdata nor aggregate estimates are committed here pending dataset-specific terms verification. No individual rows, identifiers, free-text answers or other microdata may be published.

## Publication gate and next work
CORA describes access through Odesi for non-commercial users (https://www.queensu.ca/cora/about); the exact CES dataset-specific reuse terms could not be retrieved. Confirm public aggregate redistribution in the context of Fiscal Insights' corporate structure, exact archive version and attribution. Do not assume either a prohibition or blanket permission from the general CORA description.
After clearance: version the approved aggregate fixture and tested scripts; add bilingual topic mapping and source/field dates; implement a read-only panel; test that survey figures never change with simulator edits. For later historical trends, obtain 2019 and 2025 CES files and verify question wording, splits, weights and comparability. Historical category-level extraction and PBO proposal extraction continue independently. Keep legacy sentiment and presets disabled pending approved replacements.
