# Budget simulator — batch 01: functional stabilization

Work only on branch `fix/budget-simulator-dec2026`. Read AGENTS.md and .cursor/rules/fiscal-insights.mdc. The previous branch fix/simulator-stabilization-01 has two unmerged commits and diverged from main; inspect its diff for useful ideas, but do not merge it wholesale, overwrite it, or cherry-pick blindly. Current main is the baseline.

## Scope

- SIM-001 — Results actions: on the active PANEL_NAV route, connect Reset, Save, Share and both auto-balance events to the existing handlers/store; pass current auto-balance state. Trace FinanceMinisterSimulator.vue → BudgetPanelHost.vue → PanelHost.vue → BudgetResults.vue. Verify the actions actually invoke the intended behavior exactly once. Persistence/share calculation defects beyond event wiring are a later batch; report them separately.
- SIM-002 — Goals: GoalsPanel currently mounts GoalTracker without required currentRevenue/currentSpending props. Supply reactive store values and initial goals; connect goal updates/status/auto-balance to existing parent handlers as appropriate. Verify goal progress updates after edits, including a zero deficit target. Avoid duplicate state mutations and event loops.
- SIM-003 — Zero spending: preserve a legitimate adjustmentFactor of 0 in SpendingPanel.vue, projectionAdapters.js, FinanceMinisterSimulator.vue, and any active code paths that substitute a default for zero; check store setters, grouped children and applyMultiYearPlan.js (reject negative/non-finite factors, not zero). Review the prior branch for related fixes. Do not blindly replace every || in the repository. Confirm zero survives the UI, panel changes, projection snapshot and group totals. Report any export/sentiment mappings that need separate work.

## Acceptance criteria
1. Reproduce or demonstrate each defect on current code before editing; note if a prior fix already exists.
2. Make small targeted changes only. No fiscal data, tax engine, redesign, dependencies, hosting, deployment, or CI changes.
3. Add focused regression tests using an existing configured runner if available. If none exists, run feasible isolated checks and manual browser smoke tests; document exact steps and observed results. Do not falsely claim automated tests ran.
4. Run npm run lint -- --no-fix and npm run build; report pre-existing failures separately. If a local browser is available, test the active simulator route at desktop and mobile widths.
5. Review git diff; exclude generated output and unrelated changes. Commit and push only this topic branch. Do not merge or deploy. Return commit SHA, files changed, repro results, checks and any remaining blockers. Request independent review before a pull request is merged.

Later batches: projection arithmetic and overrides; persistence/sharing; sentiment; sourced fiscal baseline; then UI/accessibility. Do not implement these in this batch.
