# D5A — Data & Methodology implementation

Date: 2026-12-31. Branch: `docs/d5-methodology-pilot-2026-12-31`.

The existing How It Works route and static guide now publish the approved bilingual methodology. Calculations, datasets, storage keys and feature flags are unchanged.

## What changed

- `/#/how-it-works` is titled Data & Methodology / Données et méthodologie.
- `src/content/methodologyPage.mjs` is the maintained bilingual content source.
- `public/how-it-works.html` is generated from the English content and keeps the previous section anchors.
- Section navigation uses in-page controls that preserve the hash route.
- Official source links come from the D5 source register, with French official URLs where those pages were confirmed.

## Remaining-claim audit

Corrected live English and French claims that still described simplified effective rates, PDF-only saving, simulated historical debt-to-GDP, Budget 2024 as the current resource, or individual tax-payment tracing.

Also corrected remaining live calculator FAQ, tax-popup and tour copy that still implied tax-payment tracing, PDF-only saving, adjustable tax-expenditure controls, or a simulated historical debt-to-GDP display. Unused leftover How It Works locale strings that still named Budget 2024, May 2025, adjustable credits, or 2024 Québec examples as general guidance were relabelled or replaced.

Historical calculator FAQ figures that were not part of the D5 40-cell check are no longer presented as current simulator baselines.

## Out of scope

No course platform, student registration, research explorer, merge or deployment.
