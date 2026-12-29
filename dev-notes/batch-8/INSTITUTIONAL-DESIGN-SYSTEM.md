# Fiscal Insights — approved institutional identity (D1–D7)

Status: owner-approved visual direction. D1 design-system implementation for review. Supersedes the earlier blue/white Batch 8A concept. The attached owner homepage image is the authoritative visual reference. The reference image is not a production asset.

## Positioning and reference

Independent civic-tech platform with the visual credibility of a public policy institute.

Brand positioning: **Public finance. Civic education. Interactive technology.**

Permanent campaign: **The Invisible Infrastructure of Everyday Life.**

Do not imply government affiliation, charitable registration, existing university endorsements, or policy advocacy. Preserve the existing approved logo/wordmark on production pages until production artwork is approved. The reference bronze bar mark and editorial wordmark guide the design system and the development showcase only.

Follow the reference closely: ivory canvas, midnight editorial text, bronze italic emphasis, architectural documentary photography, generous whitespace, thin stone rules, monochromatic line icons, small rectangular buttons, quiet navy closing section. Avoid dashboard-style homepage cards, gradients, rounded pills (except the language selector), glossy fintech branding, glassmorphism, and colourful decorative icons.

## Official colours

| Token | Value | Use |
|---|---|---|
| Ivory | `#F5F2EB` | Page canvas |
| Midnight | `#102331` | Primary text, primary buttons, dark sections |
| Bronze | `#927545` | Large editorial accent, rules, marks |
| Stone | `#E5E0D7` | Decorative rules and quiet borders |
| Slate | `#64717C` | Control borders, secondary chart series |

Accessible darker variants:

| Token | Value | Use |
|---|---|---|
| Dark bronze | `#765B31` | Small bronze text on ivory |
| Dark slate | `#505D68` | Small muted text on ivory |

Bronze on ivory is about 3.87:1 and slate on ivory about 4.48:1, so small text uses the darker variants. Midnight on ivory is about 14.37:1. Stone rules are decorative; inputs use the stronger slate control border.

Shared colour, radius, type, and chart tokens live in `src/assets/institutional-tokens.css`. The development showcase still scopes additional semantic tokens under `.fi-design` in `src/assets/institutional-design.css`.

## Typography

- Editorial headings: Libre Baskerville
- Interface and body: Inter
- Financial figures: Inter with tabular lining numerals
- Icon glyphs: Material Icons until approved SVG replacements land

Central type tokens for families, sizes, weights, line heights, and spacing live in `src/assets/institutional-tokens.css`. Live pages apply them through `src/assets/institutional-typography.css`.

Fonts are locally hosted SIL OFL WOFF2 files:

- `src/design-system/fonts/libre-baskerville/`
- `src/design-system/fonts/inter/`
- Static-page copies: `public/fonts/`
- Licence notes: `src/design-system/fonts/FONT-LICENSES.md`

No remote text-font requests and no new font packages. Material Icons remains a remote icon font. Both text families include the French characters required for bilingual labels.

Defined roles: editorial headlines, section headings, dashboard headings, body text, financial metrics, table headers, research descriptions, source captions, and footnotes.

## Layout and spacing

Spacing tokens run from 4px to 96px. Containers use a 1280px maximum width and `clamp(16px, 4vw, 64px)` gutters, with 16px mobile gutters. Editorial columns use a 68ch measure. Corner radius is 4px. Analytical tools keep a denser dashboard rhythm than public editorial pages.

## Component library

Opt-in Vue components and scoped CSS primitives live in `src/design-system/` and `src/assets/institutional-design.css`. Styles apply only inside `.fi-design`. Existing application CSS is not overridden.

Structural: containers, section headings, editorial blocks, toolbars, grids, panels, dividers.

Navigation: `FiHeader`, desktop nav, mobile nav, `FiDropdown`, `FiLanguageSelector`, `FiFooter`.

Interactive: primary/secondary buttons, text links, numeric inputs, selects, sliders, checkboxes, radios, `FiTabs`, native `details` disclosures, `FiDialog`, `FiTooltip`.

Financial and research: `FiMetric`, `FiAmount`, data tables, chart legends, `FiChart`, `FiNotice`, research status indicators, `FiState` for missing, loading, and error.

Native HTML is preferred. Decorative icons are hidden from assistive technology. Functional icons carry accessible names.

## Icon library

`src/design-system/icons.js` and `FiIcon.vue` provide 24px monochromatic icons with a 1.6px stroke.

Educational: food safety, water quality, cybersecurity, diplomacy, immigration, weather alerts, scientific research, aviation safety, emergency response, disease surveillance, legal rights, national statistics.

Functional: calculation, navigation, search, comparison, download, filter, information, expansion, plus close and arrow-right for controls.

## Photography, charts, and showcase

- Photography: `dev-notes/batch-8/PHOTOGRAPHY-GUIDELINES.md`. Final homepage photography remains a D2 decision.
- Charts: `dev-notes/batch-8/CHART-DESIGN-STANDARDS.md`.
- Development showcase: `/#/design-system`, registered only when `NODE_ENV !== 'production'`.

The showcase demonstrates the palette, type, navigation, controls, icons, metrics, charts, tables, notices, dialogs, and states, plus illustrative compositions for the homepage, Tax Calculator, Budget Simulator, and Evidence Explorer, in English and French. Illustrative figures are labelled and are not official data. The unverified mockup statistics `$428B`, `24%`, and `100+` are not used.

D1.1 corrections keep dialog focus trapped and restored, move tab and dropdown focus from the keyboard, keep in-page links on the Vue hash route, add tooltip Escape and tap support, translate remaining showcase labels, and reject non-finite amounts while preserving zero.

Production pages are not redesigned in D1.

## D1.2A live controls

D1.2A applies the approved button, link, and form-control language to live pages through opt-in classes in `src/assets/institutional-controls.css`. Live pages are not wrapped in `.fi-design`. Inventory and coverage: `D1.2A-COMPONENT-INVENTORY.md`, `D1.2A-COVERAGE.md`.

## D1.2B live chrome

D1.2B applies the same institutional language to live navigation, tabs, language selectors, dialogs, tooltips, and popovers through `src/assets/institutional-chrome.css`. Shared tokens live in `src/assets/institutional-tokens.css`. Inventory and coverage: `D1.2B-COMPONENT-INVENTORY.md`, `D1.2B-COVERAGE.md`.

## D1.2C live financial displays

D1.2C applies the same institutional language to live metrics, panels, tables, and charts through `src/assets/institutional-displays.css`. Live pages are not wrapped in `.fi-design`. Chart datasets, signs, scales, and missing-value labels stay unchanged. The homepage remains a later batch. Inventory, coverage, and accessibility notes: `D1.2C-COMPONENT-INVENTORY.md`, `D1.2C-COVERAGE.md`, `D1.2C-ACCESSIBILITY-FINDINGS.md`.

## Page standards

- Homepage: editorial, faithful to reference. D2.
- Tax calculator: restrained financial analysis interface. Preserve every input, deduction, tax year, province, frequency conversion, result, allocation illustration, and export. D3.
- Budget simulator: public-policy dashboard. Distinguish published actuals, scenario, and projections. Preserve controls, consent, and state. D4.
- Analysis and Evidence Explorers: research-grade charts and tables. Keep access flags. D4–D5.
- Learning Centre, About, Methodology, navigation, and footer: D5.
- Preserve `/`, `/welcome`, `welcome.html`, hash routes, deep links, share, and onboarding. No route repurposing.

## Implementation roadmap

D1: design tokens, typography, and reusable components.
D2: homepage and permanent educational campaign.
D3: tax calculator presentation.
D4: budget simulator and Analysis Explorer presentation.
D5: remaining pages, shared navigation/footer; research and riding map access gated on readiness.
D6: mobile, bilingual, and accessibility testing.
D7: full regression testing and owner-approved release.

Keep PR #17 and functional development separate. No changes to tax formulas, fiscal datasets, state management, calculation engines, storage schemas, dependency versions, share links, or existing feature flags. Do not activate unfinished research features.

## Acceptance gates

Before each merge: changed-file lint, fiscal and tax tests, normal and strict Playwright, Pages production build, independent CI green. Review 320/390/768/1024/1440px, EN/FR long labels, keyboard, focus, reduced motion, 200% zoom, contrast, accessible tables, and chart labels. Keep PR #22 in draft until visual approval. No merge or deploy without approval. Do not begin D2 without explicit approval.
