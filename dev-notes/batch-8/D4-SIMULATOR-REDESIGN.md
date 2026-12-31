# D4 institutional budget simulator

The Budget Simulator now uses the compact institutional header and a clearer fiscal overview. Panel keys, deep links, reset consent, saved scenarios, and shared links are unchanged.

## Presentation

- Overview leads with the simulated budgetary balance, then revenue, expenses, accumulated deficit, public debt charges, and published debt-to-GDP.
- The official reference uses existing store values: baseline revenue, published signed balance, published closing debt, and published debt-to-GDP.
- Displayed changes are differences between those existing values. No fiscal formula, dataset, or store getter was added.
- Simulated debt-to-GDP stays unavailable because the store does not publish a simulated ratio.
- Reset, save, share, auto-balance, and goals are available from the scenario toolbar. Existing confirmation dialogs still apply.
- The mobile dock shows the current surplus or deficit beside the changes control.
- Comparison changes that round to zero display as `$0.0B`.
- Revenue and spending numeric inputs are wide enough to show the full percentage and CAD-billion amounts, including on 320px and 390px screens.
- Revenue sliders stay full width on their own row above the percentage and amount inputs, so the range control remains visible on desktop and mobile.
- Desktop budget totals stay visible in a compact three-column row.
- The panel workspace sits above the budget-changes history so the fiscal overview is the first analysis surface after the scenario toolbar.

## Unchanged

Fiscal datasets, calculation engines, projection logic, tax formulas, state management, storage schemas, feature flags, and dependencies were not modified. Evidence features remain off.

## Verification

Neutral 2025-26 totals remain revenue `$526.4B`, spending `$565.7B`, deficit `$39.3B`, and closing accumulated deficit `$1306.1B`. Raising Personal Income Tax to 110% produces revenue `$551.2B`. Setting Old Age Security to zero produces spending `$483.0B`. Auto-balance and the revenue-only educational preset both reach a balanced `$0.0B` result. Published 2026-27 projections remain a `$62.3B` deficit.

English and French layouts at 320, 390, 768, 1024, and 1440px showed no horizontal overflow. A 640px viewport at 200% text size also showed no horizontal overflow on the calculator or simulator.
