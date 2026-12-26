# Phase 1A — planning

**Batch 3:** G1–G5 were reproduced on `6e988ed` and are now required regressions.
The table below preserves the original findings. Run `npm run test:e2e:strict -- planning.spec.js`
for the local Goals and Projections suite. It also checks positive, negative and zero
deficit targets, simultaneous revenue and deficit goals, compatible and
incompatible simultaneous Auto-Balance, unattainable targets, reload persistence
of goals and spending, French labels, spending cuts, Reset restoring original
totals while keeping active goals, shared-budget preview until Apply, Results and
Goals Auto-Balance turning each other off, and goal Auto-Balance after visiting
Results. Goal achievement uses a $0.05B tolerance.

Local Chromium, `acc3a82`. Start each case at `http://127.0.0.1:3001/#/simulator`, choose **Skip for now**, keep defaults and tab out after each edit. Amounts are CAD billions. Run `STRICT_SIMULATOR=1 npx playwright test planning.spec.js --workers=1` to surface known failures.

## Goals

Open **Goals → Enable Budget Goals**. The second numeric field is the deficit target. Relevant files under `src/domains/budget/components/`: `panels/GoalsPanel.vue` mounts `GoalTracker.vue` without current totals or an Auto-Balance handler.

| ID / severity | Steps | Expected | Actual |
| --- | --- | --- | --- |
| G1 High | Enter deficit `0`. | Show a status for the balanced-budget target against the $59.0B deficit. | URL retains `deficitGoal=0`, but “Deficit Goal:” is blank. `GoalTracker.vue` treats zero as missing. |
| G2 High | Set revenue to `400`, then `500`. | At $433.9B revenue, Over Target changes to Under Target. | Both show Over Target. |
| G3 High | Set deficit to `0`; check **Auto-balance budget to match goal**. | Absolute spending minus revenue gap ≤ $0.5B (`store/budgetSimulator.js`, `autoBalanceBudgetForGoal`). | Inputs lock, but revenue stays $433.9B and spending $492.9B: still a $59.0B deficit. |
| G4 High | Set deficit to `20`. | $59.0B deficit is too large by $39.0B. | Reports a surplus and says the deficit is lower than target. |
| G5 Medium | Set deficit to `20`; inspect the field label. | Target Deficit ($B). | Literal `Target {{ type }} ($B)`; messages also show `{{ amount }}`. See `src/i18n/en.json` and `src/i18n/index.js`. |

## Projections

Open **Projections** and read the 2024 row in `src/domains/budget/components/MultiYearProjectionsPanel.vue`.

| ID / severity | Steps | Expected | Actual |
| --- | --- | --- | --- |
| P1 Medium | Divide 2024 debt by GDP and multiply by 100. | 1173.0 / 2500.0 × 100 = 46.92%, displayed as 46.9%. | 47.0%. `safeRatio` in `src/domains/budget/utils/projections.js` rounds before percentage conversion. |
