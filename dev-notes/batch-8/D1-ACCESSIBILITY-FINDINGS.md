# D1 accessibility findings

Target: WCAG 2.2 AA for the opt-in design system and development showcase. Production pages were not restyled.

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

- Skip link is the first tab stop on the showcase.
- Focus rings are 2px midnight, ivory on dark sections.
- Dialog opens with Cancel focused; Escape closes it.
- Tabs support Left/Right arrows.
- Language buttons expose `aria-pressed`.
- Decorative icons are `aria-hidden`. Functional icons have accessible names.
- Controls meet a 44px minimum target, except the compact language pills, which remain inside a 44px-high group.

## Responsiveness and zoom

Checked at 320, 390, 768, 1024, and 1440 in English and French. No page-level horizontal overflow. Wide tables scroll inside `.fi-table-wrap`.

200% text resize wraps the header instead of overlapping controls. A 640px viewport, used as a 200% zoom stand-in, also stayed within the page width.

## Motion, language, and remaining notes

`prefers-reduced-motion: reduce` sets showcase transitions to `0s`.

French labels wrap rather than clip, including “Calculateur d’impôt” and “Explorateur de données probantes”.

The existing production Clicky badge can overlap lower-right content. That badge is part of the current site chrome and was left unchanged.

Screen-reader output was checked through accessible names, roles, and labels in Playwright. A full NVDA/VoiceOver pass was not available in this environment.
