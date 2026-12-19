# Phase 1A — presets and sentiment

**Batch 2:** S6 now passes without an expected-failure marker. Results and Presets
use the same reset action, which restores neutral tax credits and recalculates revenue
from the original rates and bases. The table records the original Phase 1A findings.

Each case starts in a fresh Chromium context at `http://127.0.0.1:3001/#/simulator` → Skip for now, default 2023–2024 budget. Amounts in CAD billions. Run `STRICT_SIMULATOR=1 npx playwright test presets.spec.js --workers=1` to surface known failures.

| ID / severity | Steps | Expected | Actual | Relevant files (under `src/`) |
|---|---|---|---|---|
| S1 High | Presets → Balanced Budget → Revenue → Current Budget Totals | Revenue equals spending. | $456.0 vs $471.8; $15.8 deficit. | `presets.js`, `domains/budget/store/budgetSimulator.js` |
| S2 Medium | Presets → Green Growth Stimulus → Sentiment → Scenario Impact | Green Growth Stimulus | Progressive Expansion | `presets.js`, `i18n/en.json`, `domains/budget/config/budgetScenarioModifiers.js` |
| S3 Medium | Presets → Progressive Expansion → Sentiment → Scenario Impact | Progressive Expansion | Green Growth Stimulus | `presets.js`, `i18n/en.json`, `domains/budget/config/budgetScenarioModifiers.js` |
| S4 High | Sentiment → focus Provinces and Territories Multiplier → Home (0.50) → All regions → Ontario | Ontario moves closer to neutral (3.0). | Multiplier readout stays 1.00; Ontario stays 4.4. Console: `Expected object, got string`. | `domains/sentiment/store/sentimentSettings.js`, `utils/storeActionWrapper.js`, `utils/storeValidation.js` |
| S5 Medium | Sentiment → select **Demographics** in the lower tab row below the chart → compare both lists | Both show demographic groups including Youth. | Lower list changes; radar still shows provinces. | `domains/sentiment/components/SentimentPanel.vue`, `domains/sentiment/components/RadarSentiment.vue` |
| S6 High | Presets → note revenue → Austerity Plan → Reset active preset → Revenue → Spending → Current Budget Totals | Initial $433.9 revenue restored. | Income tax and healthcare return to 21% and 100%, but revenue settles at $467.6. | `domains/calculator/components/PresetSelector.vue`, `domains/budget/store/budgetSimulator.js` |
| S7 Medium | Presets → Green Growth Stimulus → compare description to Current Budget Totals | Deficit below $50 as advertised. | $56.0 deficit. | `presets.js`, `i18n/en.json`, `domains/budget/store/budgetSimulator.js` |
