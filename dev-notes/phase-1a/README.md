# Phase 1A — Budget Simulator functional findings

Tested the app at `b25ef70` (the `fix/budget-simulator-dec2026` tip), with the
Playwright setup from `241360c`. No app or data changes. Desktop Chromium
161 (1280 × 720) and a Chromium touch viewport (390 × 844), English Canada
with an in-app switch to French. This is not a physical-device or cross-browser
audit. All edits were in fresh local browser contexts; nothing was shared externally.

**Baseline: 45 cases, 15 passed, 30 reproduced failures.** The failures cover
28 issue IDs: B3 and B4 each run against both a main category and a grouped
child. U5 and D2–D5 are additional observations, not separate failing tests.
The normal run had no unexpected failures or unexpected passes.

**Batch 1 update:** The findings below describe the original baseline. B1–B5
now run as seven required regressions without expected-failure markers. Run
`npm run test:e2e:strict -- budget.spec.js` to check these repairs alongside
the existing totals, slider, and reset tests.

## Reproduce

1. With Node 22, run `npm ci` and `npx playwright install chromium`.
2. `npm run test:e2e:strict` runs against `npm run serve` on port 3001.
   It returns a nonzero status for outstanding defects. Use `npm run test:e2e:report`
   to inspect the latest run. Each regression includes deduplicated browser
   diagnostics; strict failures include a screenshot and trace.
3. `npm run test:e2e` runs the same assertions but expects documented failures.
   Playwright counts those as expected outcomes, **not evidence the feature works**.
   A setup failure before the marker or an unexpected pass fails the run.
4. For manual checks, open `http://127.0.0.1:3001/#/simulator` in a new private
   window per case and skip the tour. Keep the default year. Unless specified,
   commit a number by clicking its heading, not by tabbing into another input.

**High** = wrong fiscal result, lost edit or unusable core action; **Medium** =
misleading feedback or impaired access; **Low** = non-blocking diagnostics or
presentation. Amounts are CAD billions. Tests check internal arithmetic and UI
consistency, not the accuracy of underlying government figures.

- [Results actions and reload persistence](results.md) · `results.spec.js`
- [Budget goals and multi-year projections](planning.md) · `planning.spec.js`
- [Political presets and public sentiment](presets.md) · `presets.spec.js`

## Adjustments and totals — `budget.spec.js`

The initial Overview shows $433.9 revenue, $492.9 spending and a $59.0 deficit.
Spending reconciles to $255.9 main + $189.7 other + $47.3 debt service.
Government Operations is already in Other. Tests allow for individually rounded
figures, check deficit = spending − revenue, and check Results' surplus label
after a tax increase. They also exercise rate, amount, slider and category reset.

Files below are relative to `src/domains/budget/`.

| ID / severity | Steps | Expected | Actual | Relevant files |
|---|---|---|---|---|
| B1 Medium | Revenue → Personal Income Tax → change 21% to 30%. | Current $300.0, original base $210.0. | Base also becomes $300.0; no gain relative to baseline is shown. | `components/RevenueSliders.vue`, `store/budgetSimulator.js` (`setRevenueRate` writes `rateByYear`) |
| B2 High | Spending → Healthcare → type 125%, Tab into the dollar field, wait for $63.0 current, Tab out without typing. | Keep 125% and $505.5 total. | Dollar field retains $50.4; leaving it restores 100% and $492.9 total. | `components/PercentageInput.vue` (`watch`, `commitAmount`), `components/BudgetSpendingControls.vue` (debounce) |
| B3 High | Spending → Healthcare or Student Loans → commit 125%, then 0%. Visit Overview and return. | Slider, percentage and dollars all stay zero. | Controls show 100% and $50.4 or $24.0 respectively. Subtotals and Overview **do** deduct the cut: total $442.5 or $468.9. | `components/SpendingPanel.vue` (`adjustmentFactor \|\| 1`), `components/BudgetSpendingControls.vue` |
| B4 High | Note Projections → first row spending, then repeat B3 and reopen Projections. | $486.7 minus the cut: $436.3 for Healthcare or $462.7 for Student Loans. | Both show the unchanged $486.7. | `utils/projectionAdapters.js` (`makeBaseSnapshotFromStore`, both main and child branches), `components/MultiYearProjectionsPanel.vue` |
| B5 High | Revenue → Personal Income Tax → commit $220, immediately enter 30% before the pending 50 ms refresh, then leave the field after it fires. Use `npm run test:e2e:strict -- -g B5` for deterministic browser timing. | Latest edit wins: 30% and $300.0. | Refresh overwrites 30% with 22% while the field is focused. Revenue stays $220.0. | `components/RevenueSliders.vue` (`lastUpdate` and `lastRevenueSourceUpdate` watchers, `initializeLocalValues`) |

**Interpretation:** projection interest is calculated separately from fixed debt
service, so B4 compares changes, not absolute totals across the two screens.
Overview shows beginning debt/GDP (46.9%); Results adds the deficit (49.3%).
The UI does not distinguish those bases. At the initial revenue rounding boundary
Overview uses `toFixed` ($433.9) and Results uses `Intl.NumberFormat` ($434.0).
Neither difference by itself establishes incorrect underlying fiscal data.

## Language and usability — `usability.spec.js`

The French heading, localized tax and healthcare edits, language retention
after reload and switch back to English work. On mobile, tapping through the
expanded menu and switching Results subviews works. The defects below concern
language coverage and keyboard or assistive access, not disabled controls.

Files below are relative to `src/domains/budget/components/`.

| ID / severity | Steps | Expected | Actual | Relevant files |
|---|---|---|---|---|
| U1 Medium | Choose Français → Spending; read tabs, group buttons and slider labels. | All navigation and controls in French. | Revenue, Spending, Goals, Results, Collapse and Current remain English. | `PanelHost.vue`, `PanelBanner.vue`, `CategoryGroup.vue`, `PercentageInput.vue` |
| U2 Medium | Desktop → select Revenue → press ArrowRight. | Select adjacent Spending tab. | Selects Goals. The code mixes the pinned order with the original panel order. | `PanelBanner.vue` (`onKeydown`), `PanelHost.vue` |
| U3 Medium | Inspect the accessibility tree for Personal Income Tax and Healthcare sliders. | Both announce the category as well as the value. | Unnamed sliders with values 21 and 100. | `RevenueSliders.vue`, `PercentageInput.vue`, `BudgetSpendingControls.vue` |
| U4 Medium | At 390 × 844 inspect the collapsed panel menu button's accessible name. | Announce More or equivalent. | Unnamed button: the text is hidden and the icon is `aria-hidden`. | `PanelBanner.vue` (`.compact .label`) |
| U5 Low | Open Revenue, Spending and Results in English or French; inspect the information icons. | Readable information symbols. | Category info contains `�"~`; debt and Auto-Balance help show `â“˜`. | `BudgetCategoryInfo.vue`, `BudgetResults.vue` |

## Console and network — `diagnostics.spec.js` and browser attachments

Open DevTools before navigating. The panel traversal checks all eleven active
panels for rendered content, uncaught exceptions, Vue app errors and unexpected
local request failures. Third-party availability and dev-server configuration
are recorded separately; the observations below do not establish live-site failures.

| ID / severity | Steps | Expected | Actual | Relevant files |
|---|---|---|---|---|
| D1 Low | Load simulator; filter Network to JS. | Preloads resolve. | `/js/app.js` and `/js/vendors.js` return 404. Split bundles still load. | `src/utils/chunkLoader.js`, `vue.config.js` |
| D2 Low | Load simulator; inspect WS connections. | Development socket connects locally. | Hardcoded Codespaces host fails with `ERR_CERT_COMMON_NAME_INVALID` here. | `vue.config.js` (`devServer.client.webSocketURL`) |
| D3 Low | Load simulator; filter Console to CSP. | No disallowed debug traffic. | Debug fetches to loopback port 7242 are blocked by `connect-src`. | `src/domains/calculator/store/calculator.js`, `vue.config.js` |
| D4 Low | On local HTTP load, inspect blocked external requests. | Optional integrations do not produce policy violations. | HTTP Clicky script blocked; Google ad frames also trigger CSP and origin warnings when served. | `public/index.html`, `vue.config.js` |
| D5 Low | Load simulator → Revenue → Goals; filter Vue warnings. | Valid injection context and numeric props. | `inject()` outside setup, undefined `currentSetting` on revenue tiles, missing `currentRevenue` and `currentSpending` on Goals (see G1–G4). | `src/main.js`, `src/domains/budget/index.js`, `src/domains/budget/components/RevenueSliders.vue`, `src/domains/budget/components/panels/GoalsPanel.vue` |
