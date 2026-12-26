# Phase 1A — Results

**Batch 2:** R1–R5 were reproduced on `6e988ed` and are now required regressions.
The table below preserves the original findings. Run `npm run test:e2e:strict -- results.spec.js`
for the full local Results suite. It also checks:

- Failed browser storage writes do not show a successful Save. Healthcare and Student Loans
  at 0%, edited tax rates and tax credits survive a save and reload.
- The share preview matches Results for revenue, spending, balance and debt/GDP. The test
  intercepts Copy Link locally and applies the budget in a fresh browser context.
- A 2025–2026 link with altered summary figures is recalculated from its controls.
  Opening or dismissing it leaves the recipient's 2021–2022 save byte-for-byte unchanged.
  Apply restores the sender's year and edits, including after reload.
- Invalid years, duplicate or out-of-range controls and totals-only links cannot be applied.
  Partial links use the selected year's defaults for omitted inputs. Legacy links without
  a year use the original 2023–2024 default, independent of the recipient's budget.
- With all seven main categories at 200%, spending is $748.8B. Personal income tax reaches
  its 50% cap and other eligible sources cover the remaining deficit without changing spending.
  Turning Auto-Balance off stops further automatic increases.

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
