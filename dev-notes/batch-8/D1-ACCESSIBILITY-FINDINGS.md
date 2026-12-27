# D1 accessibility findings

Target: WCAG 2.2 AA for the opt-in design system and development showcase. D1.2A extends the same control contrast, 44px targets, and focus rings to live buttons, links, and form controls that opt in with `fi-*` classes. Page chrome, navigation, tabs, cards, and charts remain later batches.

## Contrast

Measured ratios:

| Pair | Ratio | Result |
|---|---|---|
| Midnight `#102331` on ivory `#F5F2EB` | 14.37:1 | Pass |
| Ivory on midnight | 14.37:1 | Pass |
| Dark bronze `#765B31` on ivory | 5.67:1 | Pass for small text |
| Dark slate `#505D68` on ivory | 6.05:1 | Pass for small text |
| Bronze `#927545` on ivory | 3.87:1 | Large editorial accent only |
| Slate `#64717C` on ivory | 4.48:1 | Control borders and large text; small text uses dark slate |
| Error `#7A2E2E` on ivory | 8.32:1 | Pass |
| Slate control border on white | 5.01:1 | Pass for UI boundaries |
| Stone `#E5E0D7` on ivory | 1.18:1 | Decorative rules only |

Fiscal signs use `+` / `−` and surplus/deficit labels. Status uses text plus a mark, not colour alone.

## Keyboard and names

- Skip link is the first tab stop on the showcase. Internal showcase links keep the Vue hash route `#/design-system` and move focus to the target section.
- Focus rings are 2px midnight, ivory on dark sections.
- Dialog opens with Cancel focused, traps Tab and Shift+Tab, closes on Escape, and restores focus to the opener.
- Tabs support Left/Right, Home, and End, and move focus to the newly selected tab.
- Dropdowns open with ArrowDown/ArrowUp, move with arrows, Home, and End, and restore focus to the trigger on Escape.
- Tooltips open on hover, focus, or tap, and dismiss with Escape.
- Language buttons expose `aria-pressed`.
- Decorative icons are `aria-hidden`. Functional icons have accessible names.
- Controls meet a 44px minimum target, except the compact language pills, which remain inside a 44px-high group.
- Non-finite financial values render as Unavailable. Zero remains a valid amount.

## Responsiveness and zoom

Checked at 320, 390, 768, 1024, and 1440 in English and French. Page-level overflow is measured from `document.documentElement.scrollWidth` against the viewport. The showcase root does not use `overflow-x: clip` or `hidden` to conceal overflow. Wide tables scroll inside `.fi-table-wrap`.

Local Libre Baskerville and Inter files load in the browser. Editorial headings compute to Libre Baskerville and body text computes to Inter. No remote font requests are made.

200% text resize wraps the header instead of overlapping controls. A 640px viewport, used as a 200% zoom stand-in, also stayed within the page width.

## Motion, language, and remaining notes

`prefers-reduced-motion: reduce` sets showcase transitions to `0s`.

French labels wrap rather than clip, including “Calculateur d’impôt” and “Explorateur de données probantes”.

The existing production Clicky badge can overlap lower-right content. That badge is part of the current site chrome and was left unchanged.

Screen-reader output was checked through accessible names, roles, and labels in Playwright. A full NVDA/VoiceOver pass was not available in this environment.
