# Batch 4C source verification

Verified on 2026-12-20 before production edits. Amounts below are CAD millions from the cited Public Accounts tables. Arithmetic reconciliation alone was not treated as proof of transcription.

## Sources checked

English and French Volume I pages:

- 2023 Section 3 Table 3.6 and Section 2 Tables 11 and 14, including restated comparative 2021–22
- 2024 Section 3 Table 3.6 and Section 2 Tables 11 and 14, current 2023–24
- 2026 Section 3 Table 3.6 and Section 2 Tables 10 and 12, including reclassified comparative 2024–25

Year mapping used for implementation:

- 2021–22: 2023 publication, comparative restated column
- 2022–23: 2023 publication, current column
- 2023–24: 2024 publication, current column
- 2024–25: 2026 publication, comparative reclassified column
- 2025–26: 2026 publication, current column

The 2024 comparative 2022–23 column was not used. Those figures were reclassified and differ from the 2023 current presentation.

## Results

- All 105 selected English Table 3.6 portfolio rows match the research transcription.
- Each selected row’s major transfers + other transfers + other expenses + public debt charges equals the reported portfolio total.
- CHT + CST equals the Fiscal Reference Tables health-and-social parent in every year:
  - 2021–22: 45,133 + 15,474 = 60,607
  - 2022–23: 47,141 + 15,938 = 63,079
  - 2023–24: 49,431 + 16,417 = 65,848
  - 2024–25: 52,070 + 16,909 = 68,979
  - 2025–26: 54,662 + 17,416 = 72,078
- Selected other expenses + remaining net equals the Fiscal Reference Tables other-direct-program parent in every year:
  - 2021–22: 119,840 + 4,605 = 124,445
  - 2022–23: 115,656 + 13,940 = 129,596
  - 2023–24: 124,365 + 15,649 = 140,014
  - 2024–25: 120,817 + 9,637 = 130,454
  - 2025–26: 108,105 + 22,936 = 131,041
- 2024–25 Crown-Indigenous Relations other expenses are −359.
- 2025–26 National Defence other expenses are 36,168; the portfolio total is 39,361.
- Audited segment totals agree with Table 3.6 portfolio totals for the selected rows.

## Disagreements flagged, not forced into the Fiscal Reference Tables

English Table 3.6 is the amount source. French pages were used for official portfolio names.

1. Research French label `Logement, Infrastructures et Collectivités` does not match the 2026 French table. The official French name is `Logement, Infrastructure et Collectivités`.
2. 2023 French Table 3.6 reports National Defence total transfer payments of 1,325 for 2022–23. The English table reports 1,332, equal to other transfer payments of 1,332. Other expenses, debt charges, and the portfolio total still match.
3. 2024 French Table 3.6 reports Global Affairs other transfer payments of 5,255 for 2023–24. The English table reports 5,225. The French row is internally inconsistent: 5,255 + 3,037 = 8,292, while the published French total remains 8,262.

These French-table differences affect only the informational other-transfer column. They are not used as adjustable simulator amounts. Implementation keeps the English published figures and records the disagreements here.

## Design decisions approved for implementation

- Adjust portfolio other program expenses, not full historical portfolio totals.
- Keep the remaining-net residual and any non-positive other-expense line fixed.
- Use schema 3. Preserve a previous saved budget until the user explicitly resets or replaces it.
