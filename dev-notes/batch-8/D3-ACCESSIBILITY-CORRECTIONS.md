# D3 accessibility corrections

These corrections address the owner review of the merged tax-calculator redesign. They do not change tax formulas, annual parameters, or calculator routes.

## Skip-link focus

The calculator skip link now moves keyboard focus to `#calculator-workspace` when that workspace is visible. The previous handler focused the outer `#calculator-main` landmark and left focus above the calculator content.

## Disclosure indicators

Additional income and deductions summaries now show a visible chevron and a Show or Hide label in English and French. The sections still open automatically when a related amount is non-zero or a validation error is present.

## Lint warnings

Full `npm run lint -- --no-fix` reports 41 warnings on both the pre-D3 commit `c58377f` and the D3 merge `ac152ae`. The production build reports a smaller warning count because it lints a narrower file set. The two-warning difference is therefore a difference between the full lint command and the build lint, not a D3 regression. The 41 warnings are existing formatting and prop warnings in files D3 did not change.

## 200% zoom reflow

The earlier calculator check allowed 24px of horizontal overflow after CSS `zoom: 2`. That allowance is not treated as an accessibility pass. D4 verification measures reflow at 200% text size and at a 640px viewport, which is the layout width of a 1280px window at 200% zoom, and requires no horizontal overflow beyond 1px.

## Keyboard and screen reader

Skip-link focus, disclosure labels, and simulator panel tabs remain keyboard reachable. Panel tabs keep `role="tab"` and `aria-selected`. The mobile dock announces the current surplus or deficit.
