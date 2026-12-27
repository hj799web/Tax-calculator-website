# Batch 8A — Institutional visual identity

Status: design direction and implementation contract; not a production release.
Base for design review: 512d825c0e4466f5d692d397da74fc5302f68fdc. Coordinate with the active electoral PR #17; do not merge visual work into it.

## Positioning

Fiscal Insights is an independent civic education project for understanding Canadian public finances. The aesthetic should resemble a public-interest research institute: minimalist, restrained, editorial, credible. Do not imply charitable status, official government affiliation, institutional endorsement, existing university partnerships, or source verification not yet completed.

Homepage headline proposal: **Understand what taxes make possible.** Supporting copy: Explore how public money is raised, where it goes, and the choices that shape the services we rely on every day. Primary CTA Explore your taxes; secondary Simulate a federal budget. Keep space for costs, limitations, and fiscal trade-offs; do not prescribe political choices.

## Visual system

- Brand navy #0B1F3A; action blue #2563A6; page #F8FAFC; panel #FFFFFF; text #13263C; secondary text #4C5F73; rule #D9E2EA; tinted surface #EAF1F7. Semantic deficit/surplus use explicit labels and signs; never rely on color alone.
- Inter with system sans fallback; tabular numerals. Editorial heading scale 68/36/24/18 px maximum desktop, 42/28/20/16 mobile; 16 px body, 14 px secondary, 12 px source captions where readable. Comfortable line height; avoid all-caps for paragraphs.
- Layout max 1220px, desktop gutters 44px, tablet 24px, mobile 16px; 4/8/12/16/24/32/48/64 spacing; 8px panel radius; borders over shadows. Use white space, restrained motion, no glossy gradients, glassmorphism, floating decorative cards or commercial-fintech visuals.
- Consistent 24px Lucide-style monoline icons, 1.5–1.75 stroke, navy; decorative icons aria-hidden. Use existing assets or vetted local SVGs; no new package or remote font dependency without approval. Existing brand logo stays until a separate logo decision; the standalone mockup's FI mark is provisional.
- Conceptual public-funds graphic connecting public services, digital security, food safety, water/air, consular support and immigration. Lines are conceptual, not money flows or proportions. Add transport safety, public statistics, standards and other functions only with accurate explanatory context. Use verified source links before public release.

## Information architecture

Six coherent areas: Home / Tax calculator / Budget simulator / Evidence / Learning / Methodology. Preserve existing hash routes and external welcome.html entry, share links, onboarding behavior, SEO and deep links. Current '/' is calculator, '/welcome' is landing; do not repurpose '/' or change hash URLs in a cosmetic PR. Use existing router links and gate research destinations with existing evidence access helpers.

- Home: editorial hero, two live tool CTAs, evidence section only when flags permit (otherwise non-interactive research description), six understated civic-function examples, proposed Youth Civic Budget Lab, transparent footer and contact.
- Tax calculator: left inputs, right results on desktop, stack on mobile; show income, deductions and taxes distinctly; preserve all existing supported inputs, tax years, provinces, frequency conversions, tax garden and PDF exports. Do not replace calculation logic with mock figures. Allocation is proportional illustration, not personal earmarking.
- Budget simulator: persistent fiscal context, clearly labeled actuals versus scenario, consistent KPI and category controls, preserve full existing panel navigation, keyboard order, detail toggles, educational presets, reset and legacy-replace consent, stale fingerprint guards, autosave, independent projections and shares. Do not delete controls to match a reduced mockup.
- Evidence: shared research shell for historical finances, electoral commitment documents, public opinion. Common year/topic/measure/source controls, accessible charts plus tables; exact source/year/units/basis, missing states, published/derived distinctions, provenance and research status. No inferred party scores, automated political judgements, mechanical platform sums or research mutation of simulator state.
- Learning: proposed Youth Civic Budget Lab (undergraduate/youth audience). Frame question, test scenario, inspect sources, produce short policy brief with trade-offs and limitations. Educator contact, pilot outline, feedback plan and accessibility. No claim of existing partnerships or accredited certificates.
- Methodology: per-dataset source register, vintage, coverage, calculation method, accounting basis, original documents, verification status, limitations, revision history; only public-ready figures in public pages. No raw CES data or restricted aggregates without permission.

## Implementation sequence

8A: design contract and standalone review prototype (no application changes). 8B: shared scoped tokens/components, common shell and homepage; preserve all existing routes and flags. 8C: calculator presentation only. 8D: simulator presentation only. 8E: shared evidence UI, learning and methodology pages after evidence integration. 8F: final responsive/accessibility verification and visual release review. Use small separate PRs, latest development base each time, no deployment until owner approval.

## Acceptance gates

- Existing fiscal/tax assertions and normal/strict Playwright remain passing; no weakening assertions to accommodate styling. Capture exact before/after outputs and persistence snapshots. No change to dependencies, formulas, data, source vintages, storage schemas, access flags or build/deploy workflow in presentation PRs.
- Preserve bilingual EN/FR copy in existing i18n architecture, correct French numeric/currency formatting where existing behavior supports it, accessible names and keyboard focus. Test French longer labels, 320/390/768/1024/1440px widths, reduced motion, contrast, 200% zoom, tables/charts, screen-reader semantics. Add regression tests for new UI behavior.
- Preserve all disabled features and access restrictions, especially production evidence flags. No new research claim promoted to verified by styling.
- Compare mobile and desktop screenshots, record changed-file lint plus existing repo lint debt, fiscal and tax tests, both browser suites, production build; independent CI green. Do not merge/deploy without review.

The companion standalone HTML prototype is an English-only design demonstration provided separately for review. It does not execute the live tax engine, mutate budgets, store plans or expose gated evidence. Its small set of historical numbers is drawn from the stored research snapshot and remains provisional. Use it as a visual reference, not replacement application code.
