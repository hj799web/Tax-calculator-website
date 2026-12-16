# Tax calculator verification

Run from the repository root with Node 22.14 or newer and the locked npm
dependencies installed. The browser check needs Chrome or Chromium and a
running calculator (by default on port 3001).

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

- At baseline (`b38c0090279590f3586958a2512bea3b0f102c4d`), the companion
  checker found 22 bracket mismatches, missing 2026, 277 unsuccessful
  marginal probes and 43 other failures. After the update, all years are
  present, and all 220 other checks pass. The unchanged script reports
  two Manitoba schedule mismatches and 16 marginal probe differences
  because it expects indexed Manitoba thresholds for 2025 and 2026.
  The authoritative annual thresholds and rationale are in
  [annual-sources.md](annual-sources.md#annual-tax-inputs-20232026).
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
- Targeted lint passed. Repository-wide lint reproduced the baseline 77
  errors and 43 warnings with no diagnostic changes. The production
  build passed with the same three reported warning groups as baseline.
  The project has no configured npm test script.
