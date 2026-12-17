# Tax calculator verification

Run from the repository root with Node 22.14 or newer and the locked npm
dependencies installed. The browser check needs Chrome or Chromium and a
running calculator (by default on port 3001). Use a localhost URL or HTTPS
for the browser clipboard checks.

```sh
node dev-notes/tax-accuracy/Fiscal-Insights-tax-2023-2026.mjs --self-check
node dev-notes/tax-accuracy/Fiscal-Insights-tax-2023-2026.mjs
node --test dev-notes/tax-accuracy/*.test.mjs
TAX_SHOW_COMPARISON=1 node --test dev-notes/tax-accuracy/tax-store.test.mjs
node dev-notes/tax-accuracy/tax-outputs.browser.mjs
npm run lint -- --no-fix
npm run build
git diff --check
```

`TAX_SHOW_COMPARISON=1` reports expected, actual and signed differences in
cents for every checked line of the 52 independently sourced employee
examples and both assignment Ontario cases. Source matrices: [annual
parameters](annual-sources.md), [income and contributions](annual-income-sources.md),
[federal and Québec](federal-quebec-sources.md), [other provincial and
territorial returns](regional-sources.md) and [employee
examples](employee-reference.md).

## Results

The companion script is unchanged. The corrected JSON uses the enacted
Manitoba thresholds for 2025 and 2026; see [annual sources](annual-sources.md).

| Calculator code | Reference JSON | Schedules checked | Missing income year | Schedule mismatches | Marginal probes failed | Other checks failed | Exit |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
| Baseline | Original | 42 | 2026 | 22 | 277 / 600 | 43 / 164 | 1 |
| Baseline | Corrected | 42 | 2026 | 21 | 269 / 600 | 43 / 164 | 1 |
| Updated | Original | 56 | None | 2 | 16 / 807 | 0 / 220 | 1 |
| Updated | Corrected | 56 | None | 0 | 0 / 807 | 0 / 220 | 0 |

The original baseline's 2025 Manitoba mismatch was a fixture error.
The corrected fixture also fixes the 2026 Manitoba expectation, but the
baseline calculator did not have 2026, so its mismatch count falls by one.
To reproduce both baseline checks from the corrected checkout, run:

```sh
checker="$PWD/dev-notes/tax-accuracy/Fiscal-Insights-tax-2023-2026.mjs"
git worktree add --detach /tmp/fiscal-insights-tax-baseline b38c0090279590f3586958a2512bea3b0f102c4d
(cd /tmp/fiscal-insights-tax-baseline && node dev-notes/tax-accuracy/Fiscal-Insights-tax-2023-2026.mjs)
(cd /tmp/fiscal-insights-tax-baseline && node "$checker")
```

The checker reads the JSON next to the script and loads calculator
modules from the current directory. Both baseline runs are expected to exit 1.

- The focused tests cover all 56 corrected schedules and 807 marginal
  probes, the live Pinia store, annual inputs, deductions, thresholds,
  credits and contribution limits. The 2025 Ontario $80,000/$120,000
  examples reconcile to $60,047.94/$86,891.02 take-home with no line
  differences. The 2025 Québec $80,000 example reconciles to $56,666.72
  after abatement, provincial tax, QPP, EI and QPIP.
- The only difference in the 52-employee comparison is one cent of
  Newfoundland and Labrador 2026 regional tax: $7,331.19 expected versus
  $7,331.18 calculated, and $57,856.69 versus $57,856.70 take-home. The
  independent projection rounds the previous bracket's base first; the
  calculator uses full-precision slices until final 2026 forms are available.
- Chrome exercised the real route: income year changes and reload,
  zero, annual/monthly rates, annual other income and medical expenses,
  Ontario and Québec, chart updates and English and French PDF downloads.
  The follow-up also verified typing and clipboard paste in both languages,
  including French `500,00` and narrow/non-breaking spaces, and checked
  the localized welcome metadata and FAQ. On Node 22.14.0, the PDF check
  normalizes the WinAnsi en dash without dropping the fiscal-year assertion.
- The browser check also opens `/#/how-it-works` in English and French,
  checks for raw translation keys and all 12 FAQ answers, and verifies the
  separate `how-it-works.html` guide against key calculator behaviours.
- Before the follow-up, the 2025 Ontario estimate for an $80,000 salary
  with a $5,000 RRSP deduction retained its old result after entering
  `15000.123` or a salary of `1100000000`. The browser regression now
  checks localized errors, hidden estimates and charts, and unavailable PDF
  export until the input is corrected. Blank optional amounts and zero
  remain valid.
- For a 2025 Québec salary of $80,000 and $5,000 in eligible medical
  expenses, the provincial credit is $234.68 with $50,000 of spouse net
  income and $534.68 with explicit zero. When the applicable spouse
  information is missing, only the Québec medical credit is omitted and
  the estimate says so. See [the Schedule B sources](federal-quebec-sources.md#québec-line-381-medical-expenses-and-spouse-net-income).
- Targeted lint passed. Repository-wide lint reproduced the baseline 77
  errors and 43 warnings with no diagnostic changes. The production
  build passed with the same three reported warning groups as baseline.
  The project has no configured npm test script.
