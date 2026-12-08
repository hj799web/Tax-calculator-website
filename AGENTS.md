# Fiscal Insights agent instructions

## Scope and active code

- Work on the assigned topic branch and keep the diff within the assignment. Reserve pushes to `main`, merges, deployments, and changes to hosting or workflows for explicit maintainer approval. Preserve existing user changes.
- This is a Vue 3, Pinia, and Vue CLI project managed with npm. Trace simulator changes from `src/router/index.js` through `src/views/FinanceMinisterSimulator.vue` and the feature flags in `src/features.js`. Use the active components and `src/domains/budget/store/budgetSimulator.js` as the simulator's source of state.
- Reuse store actions and existing component contracts. Preserve English and French localization when changing user-visible text.

## Fiscal data and calculations

- Keep existing tax rates, fiscal baselines, and calculation assumptions unless the assignment specifically calls for a change. For authorized changes, cite the relevant official source, tax or fiscal year, units, and whether the figures are actuals or forecasts. Use the CRA, Finance Canada, the Public Accounts of Canada, or the responsible provincial authority as appropriate. Flag any missing figures for maintainer review.
- Preserve Canadian-dollar units. The simulator models fiscal amounts in CAD billions. Keep explicit conversions where calculator amounts, raw dollars, percentages, or ratios cross into the simulator. A spending factor of `1` is 100% and `0` is 0%.
- Preserve `surplus = revenue - spending` and `deficit = spending - revenue` where those quantities are used. Treat numeric zero as valid, including for spending factors and balanced-budget targets. Use nullish defaults for missing values and explicit validation for invalid input.

## Verification

- Reproduce reported bugs on the current branch before editing. Add focused regression coverage when the existing tooling supports it. If there is no configured runner, record reproducible local checks and outcomes and report the gap before changing tooling.
- Run `npm run lint -- --no-fix` and `npm run build` for code changes, plus any applicable configured tests. Check the diff after validation. Keep generated output and unrelated autofixes out of commits.
- In the handoff, report what you reproduced, what changed, and the actual verification results, including any checks you could not run.
