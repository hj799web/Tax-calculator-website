# Phase 1A — Results

Local Chromium, `acc3a82`. Start each case in a fresh context at `http://127.0.0.1:3001/#/simulator`, then choose **Skip for now**. For the healthcare edit, open **Spending**, focus **Healthcare (CHT)** and press PageDown once (100% → 80%). Wait for Total Spending to fall from $492.9B to $482.8B.

R1–R4: `src/domains/budget/components/BudgetResults.vue` emits actions, but `PanelHost.vue` only listens for `open-plan`. The handlers in `src/views/FinanceMinisterSimulator.vue` are bound in the inactive layout.

| ID | Severity | Steps | Expected | Actual | Related code |
| --- | --- | --- | --- | --- | --- |
| R1 | High | Edit healthcare → Results → Reset Budget | Total Spending returns to $492.9B. | Still $482.8B. | `resetBudget` |
| R2 | Medium | Edit healthcare → Results → Save Budget | “Budget saved successfully!” alert. | No confirmation. Autosave alone does not demonstrate manual Save. | `saveBudget` |
| R3 | Medium | Results → Share Budget | Share Your Budget preview opens. | No dialog. | `openSocialShareModal`, `src/domains/social/components/SocialShareModal.vue` |
| R4 | High | Results → check Auto-Balance Budget | Default deficit closes to $0.0B. | Checkbox ticks; deficit stays $59.0B. | `toggleSimpleAutoBalance`, `src/domains/budget/store/budgetSimulator.js` |
| R5 | High | Edit healthcare → verify `data.spendingCategories.healthcare.adjustmentFactor` is 0.8 in local storage key `budget-simulator-state` → reload → Spending | Total Spending stays $482.8B. | Reverts to $492.9B; stored factor returns to 1. | `src/main.js`, `src/domains/budget/store/budgetSimulator.js` (`initializeStore` reads `budgetSimulator`), `src/utils/statePersistence.js` |

Passing control: the 80% cut autosaves and survives Spending → Results → Spending without a reload.

Run `STRICT_SIMULATOR=1 npx playwright test results.spec.js --workers=1` to surface the failures.
