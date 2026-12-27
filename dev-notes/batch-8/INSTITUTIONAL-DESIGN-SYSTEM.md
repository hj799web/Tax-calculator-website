# Fiscal Insights — approved institutional identity (D1–D7)

Status: owner-approved visual direction, D1 foundation draft. Supersedes the earlier blue/white Batch 8A concept. Reference: the owner-supplied 1199 × 1312 WebP homepage mockup (image(2).webp, provided in the design review conversation). The reference image is not yet a production asset.

## Positioning and reference
Independent civic-tech platform with the visual credibility of a public policy institute. Public finance. Civic education. Interactive technology. Do not imply government affiliation, charitable registration, existing university endorsements, or policy advocacy. Preserve the existing approved logo/wordmark until production artwork is approved; the reference's bronze bar mark and editorial wordmark guide the design.

Permanent campaign: **The Invisible Infrastructure of Everyday Life.** Follow the reference closely: ivory canvas, midnight editorial text, bronze italic emphasis, architectural documentary photography, generous whitespace, thin stone rules, monochromatic line icons, small rectangular buttons, quiet navy closing section. Avoid dashboard-style homepage cards, gradients, rounded pills (except the language selector where useful), glossy fintech branding, or changing the reference to a generic blue/white design.

## D1 visual system
| Token | Value |
|---|---|
| Ivory | #F5F2EB |
| Midnight | #102331 |
| Bronze | #927545 |
| Stone | #E5E0D7 |
| Slate | #64717C |

Editorial headings: Libre Baskerville; body/interface/financial figures: Inter, with tabular numerals for financial data. Local licensed font files with OFL notices are needed before the exact font design is activated; no remote font dependency or new package by default. Georgia/system sans fallbacks until then. Headings may use bronze for large accent text; bronze on ivory is 3.87:1 and slate on ivory 4.48:1, so small text must use accessible darker variants (#765B31 and #505D68 respectively). Stone rules are decorative, not the sole indicator of interactive boundaries; use a stronger stroke for inputs. Midnight/ivory contrast is 14.37:1. Focus rings, explicit labels, patterns and signs support accessibility; no red/green-only meaning. Use 1.5–1.75px monochromatic SVG strokes; 4px corners, restrained motion respecting reduced-motion preferences. Scope initial styles to .fi-design to avoid cascading changes to current tools. No runtime import until D1 implementation review.

## D2 homepage and campaign
Match the approved reference: compact wordmark/mission header with Home, Tax Calculator, Budget Simulator, Learn, About, EN/FR; split editorial hero with architectural photograph; headline with bronze italic final line; two live tool CTAs; sourced fiscal context strip; editorial ruled service grid; dark photographic closing CTA. Do not reproduce the reference's illustrative $428B, 24%, 100+ or any other unverified statistic. Use sourced actuals from the approved baseline after direct source validation, clearly labeling period, unit and denominator, or omit the figures. Use licensed documentary photographs or approved original imagery, with alt text and credits where required. Do not imply that taxes alone fund all listed functions or that federal government is solely responsible for shared jurisdiction services.

Campaign subjects: food safety, water quality, cybersecurity, diplomacy, immigration, weather alerts, scientific research, aviation safety, emergency response, disease surveillance, legal rights, national statistics. Each eventual educational panel should explain purpose, responsible institutions and jurisdiction, funding arrangements, available fiscal data (or explicitly unavailable), source/vintage and limitations. Neutral factual language. Consumer protection and other transport safety may supplement these subjects. No fabricated expenditure allocation.

## Page standards
- Homepage: editorial, faithful to reference.
- Tax calculator: restrained financial analysis interface, preserve every input, deduction, tax year, province, frequency conversion, result, allocation illustration and export.
- Budget simulator: public-policy dashboard, clearly distinguish published actuals, scenario and projections; preserve all controls, navigation, keyboard order, presets, state, reset/replace consent and stale fingerprint guards.
- Analysis and Evidence Explorers: research-grade charts/tables; clear data vintage, units, accounting basis, missing states and original source links. Preserve read-only isolation and access flags; no automated party scores, inferred platform sums or unsupported claims.
- Interactive riding map: future refined cartographic UI; no political inference from individual data. Do not imply the map already exists or expose unverified boundaries.
- Learning Centre: digital editorial publication and proposed youth/university pilot; short policy brief exercises, source inspection and trade-offs. No claim of existing partnership or accredited certification.
- About: mission, independence and transparent contact.
- Methodology: source register, calculation methods, vintage, verification status, limitations and revisions. No restricted CES data or unverified research publication.
- Navigation/footer: consistent bilingual identity; mobile responsive interpretation. Preserve existing '/' calculator, '/welcome', welcome.html, all hash routes, deep links, share and onboarding flows; no route repurposing in visual-only PRs.

## Implementation roadmap
D1: design tokens, typography and reusable components (scoped CSS foundation first; local font licensing, visual component review and CI before completion).
D2: homepage and permanent educational campaign.
D3: tax calculator presentation.
D4: budget simulator and Analysis Explorer presentation.
D5: remaining pages, shared navigation/footer; research and riding map access gated on readiness.
D6: mobile, bilingual and accessibility testing.
D7: full regression testing and owner-approved release.
Use separate reviewable PRs; coordinate with active functional PR #17, rebase on latest development before each phase. No changes to tax formulas, fiscal datasets, state management, calculation engines, storage schemas, dependency versions, share links or existing feature flags. Preserve all saved scenarios and bilingual functionality. No new production features activated in cosmetic PRs.

## Acceptance gates
Before each merge: changed-file lint, fiscal and tax tests, normal and strict Playwright, Pages production build, independent CI green. No weakening assertions; compare before/after outputs and persistence snapshots. Review desktop/mobile screenshots at 320/390/768/1024/1440px, EN/FR long labels, keyboard, focus, reduced motion, 200% zoom, contrast, accessible tables and chart labels. Include accessible names for all controls. Existing lint debt remains separate. No merge or deploy without approval.

D1 initial delivery is unimported scoped CSS primitives; not a complete redesign and not yet a visual or browser-tested implementation. The uploaded reference cannot be committed as binary through the current text-only repository file tool; retain it as the design review source. Do not use its mockup figures as data.
