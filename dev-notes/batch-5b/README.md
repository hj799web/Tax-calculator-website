# Batch 5B — mathematical specification and tested research prototype

Date: 2026-12-21. Base application: merged Batch 4C commit 6d3fb173f502d1231b16e0966cafe95f542af052. Research branch only; no production integration or deployment.

## 1. Proposed scope

Re-enable a useful, conservative five-year educational planning model before attempting a full macroeconometric model. Use Budget 2026 Annex 1 as the dated reference (https://www.budget.canada.ca/2026/report-rapport/anx1-en.html, Tables A1.2, A1.8–10 and A1.12). The starting debt is the exact 2025–26 actual from FRT; first projected year 2026–27, final 2030–31. In this session the headline forecasts and expense/revenue tables were reopened and cross-checked with Batch 5A. Full macro and scenario source re-transcription remains an implementation gate.

Three distinct outputs: actual historical snapshot; published reference/alternative forecasts; illustrative counterfactual policy plan. Show official higher-investment and supply-disruption deficit/ratio paths separately, read-only. They have no published complete component schedules; don't mix with reference fiscal components. Custom policy plans use the reference economic path only. User-edited growth/inflation/rate controls should not drive invented tax elasticities. Retain disabled controls or present read-only economic assumptions and the published sensitivity explorer until separately approved and validated.

Older fiscal years continue to work as historical single-year exercises. Do not launch a forecast from an edited historical 2021–22 through 2024–25 or rewrite already-realized actuals. Even edits to 2025–26 do not retrospectively change the official opening debt for 2026–27. This is a deliberate change from the tentative historical-counterfactual opening assumption in 5A. When starting a forward plan, ask whether to begin from published reference or carry selected historical policy edits into future years as illustrative annual changes. Do not automatically carry them or silently lose unsupported edits.

## 2. Data and units

Use economic-reference-2026.json and independent source fixture, versioned with fiscal vintage and portfolio revision. Money is CAD billions in prototype; convert actual CAD millions only once. No intermediate rounding. Forecast tables are published to 0.1B; GDP to 1B. Calculations use published precision, not fictitious more-precise official numbers. Display amounts to 0.1B and ratios to 0.1 percentage point; exact historical small signed amounts retain necessary precision. Reject non-finite input, unknown keys, mismatched revision, missing source data, duplicate keys in share parsing, invalid year, out-of-range changes. Validate snapshots at the ingestion boundary (unique year/component keys; all numeric fields finite, mandatory line coverage, signs, matching source vintages, independently transcribed totals, rounding tolerance consistent with number of separately rounded items). Prototype validates the inputs relevant to tested equations but is not a complete production ingestion validator.

For each year t denote published reference amounts with superscript ref. R=total revenue; P=program expenses excluding net actuarial gains/losses and debt charges; I=public debt charges; A=net actuarial losses or gains (can be negative); E=total expenses; B=signed budget balance (surplus positive); D=closing accumulated deficit; Y=calendar-year nominal GDP for the starting calendar year. t uses fiscal ending year 2027 for 2026–27, macro calendar year 2026. The authoritative historical GDP series remains missing. Table 36-10-0699-01 viewer returned metadata; latest release is November 30, 2026, after the FRT vintage. Do not use the provincial table as an interchangeable national series. Continue to show published historical ratios only on neutral historical actuals; simulated historical ratio unavailable. The forward model uses published forecast GDP independently of this missing historical denominator.

## 3. Forecast controls and carry-forward semantics

Canonical forward input: plan.recurring.{revenue,program} maps of signed annual CAD-billion changes to reference forecast lines, plan.annual[endingYear].{revenue,program} maps of year-specific signed changes, interestMode = referenceOnly (default) or incrementalProxy. Annual key explicitly replaces recurring change for that same line in that year, including zero. Missing annual key inherits recurring value; absent recurring key defaults to zero. No repeated multiplication/compounding of the policy change itself. A one-off is an annual-only change. A recurring change is constant **nominal dollars per year**, not inflation-indexed, not a claim about the spending's real value. Future UI may offer an explicit indexation choice after approval. If user enters a factor f (0–2) on a given projected line, convert to that year's delta = refLine * (f - 1). Show its nominal annual amount and that it is relative to the projected line, not a tax rate. If using a recurring factor control, require a separate explicit annual conversion for each forecast year; never treat a factor as recurring dollars. This prototype accepts deltas only. Reference line + delta must remain between zero and twice its published baseline in every affected year. An invalid whole plan is rejected; do not clamp or partially apply it.

Historical carry-forward: at user request, compute actual * (factor - 1) per adjustable historical leaf from 2025–26; transform it into a prospective recurring dollar plan, with original official closing debt unchanged. Present mapping and resulting annual deltas for confirmation. The base year's historical edit is not an additional future year. Multiple contributions to the same future line are summed once; retain audit attribution outside totals. For selected unsupported mappings, show explicit unavailable/review-required and do not proceed until user chooses to omit them or use a clearly labeled manual supported aggregate change. Do not quietly transfer an ambiguous factor to an unrelated category.

| Historical leaf(s) | Forward line | Decision |
| --- | --- | --- |
| personalIncomeTax, corporateIncomeTax, nonResidentIncomeTax, gst, customsDuties, eiPremiums | Same | Direct mapping; relative adjustments, no tax-rate claim |
| energyTaxes + otherExciseTaxes | combinedOtherExciseTaxesDuties | Sum dollar deltas; forecast does not separately report energy/excise |
| oldAgeSecurity, childrensBenefits, employmentInsurance | Same | Direct mapping |
| canadaHealthTransfer, canadaSocialTransfer | Same | Direct mapping |
| earlyLearningChildCareTransfers | earlyLearningChildCare | Verify scope in FRT vs Annex A1.10 footnote 3 before carry; prototype allows explicit forecast-line edits |
| positive ops_* leaves | otherDirectProgramExpenses | Sum selected historical nominal dollar deltas once; user explicitly accepts aggregate future mapping; no future portfolio amounts shown |
| fiscalArrangements, otherIntergovernmentalTransfers, otherTransferPayments | None until disjoint crosswalk | Explicit unsupported mapping; forecast classifications differ |
| pollutionPricingProceeds, otherRevenue, historical offsets, residual, debt charges, actuarial losses | Fixed | No carry-forward adjustment |

Forward-only positive adjustable forecast lines are the seven revenue and seven program lines enumerated in prototype. Fixed otherTaxes, otherRevenueTotal, equalization, territorial financing, health agreements, net other fiscal arrangements, community stream, other transfers including pollution returns are displayed but not adjustable initially. This conservative scope can be expanded after validating crosswalks. Fixed residual and negative 4C historical expenses never become independent adjustable future lines. The 21 historical portfolio figures are still useful to explain the user's change; a prospective allocation within other direct program expenses is unavailable, and bounds apply to that aggregate only. Do not claim a historical portfolio cut is feasible at an individual portfolio's unknown future allocation.

## 4. Annual formulas

Let r_t be summed annual revenue changes and p_t summed annual program expense changes. Starting incremental debt d_2026=0. For each forecast year:

i_t = 0 in referenceOnly mode.
i_t = d_(t-1) * q_t / 100 in incrementalProxy mode, where q_t is the published reference 10-year bond rate in percent.

R_t = Rref_t + r_t
P_t = Pref_t + p_t
I_t = Iref_t + i_t
A_t = Aref_t (signed, fixed)
E_t = Eref_t + p_t + i_t
B_t = Bref_t + r_t - p_t - i_t
deficit_t = -B_t (negative when in surplus; UI label Surplus and positive magnitude)
d_t = d_(t-1) - (B_t - Bref_t)
D_t = Dref_t + d_t
ratio_t = 100 * D_t / Yref_t

The signed budget balance is an independently published row. Due to published rounding, B_ref is not always exactly R_ref - E_ref. Keep balanceRoundingResidual = Bref - (Rref - Eref) in the model, and retain published revenue/expense/component residuals, so the simulator never changes a published baseline to force rounded figures to match. Show a short rounding note; no rounding residual is adjustable. Use component totals + reference residuals in breakdowns. Do not show excess decimals as official data.

Check debt accounting independently: Jref_t = Dref_t - Dref_(t-1) + Bref_t; D_t = D_(t-1) - B_t + Jref_t. First-year Jref = -1.914B (other comprehensive income/remeasurement plus source precision, not a precise forecast of those adjustments). Subsequent small nonzero Jref reflect published precision. This formula preserves neutral published debt and both deficit/surplus signs. Avoid adding accumulated deficits twice. Do not reset debt delta each year when a one-off ends.

Interest proxy is optional illustrative sensitivity, not a debt issuance/refinancing model. Existing interest is already in I_ref. Only the opening cumulative incremental financing requirement is assumed to bear the reference 10-year rate; incremental accrual deficits are assumed to equal additional financing, all other transactions fixed. Positive debt delta increases next year's cost; negative delta reduces it. No same-year feedback in the first year. No multiplying the whole accumulated deficit by a policy or market rate. This proxy assumes the marginal stock reprices at annual proxy rate and omits maturity structure/intra-year borrowing; state prominently. Default is referenceOnly: "Additional borrowing interest not included". Enable proxy by opt-in; reject if it would generate a negative total public debt charge or non-finite output. A true refinancing model requires market/interest-bearing debt and maturity schedules, not available here.

## 5. Macro and published sensitivities

For official reference/alternative paths use published nominal GDP levels directly. For a future separate custom GDP sandbox, nominal growth decimal = (1+realGrowthDecimal)*(1+GDPDeflatorGrowthDecimal)-1. CPI is distinct; never multiply a nominal-GDP-linked amount by CPI again. If starting from a custom path with complete data, GDP_t = GDP_(t-1)*(1+g_nominal_t). No claim that changing GDP mechanically changes revenue by any particular elasticity. Keep official alternate paths read-only for first release; do not overlay them on the custom policy engine. Revalidate exact source path and chart definitions.

Add read-only stress-test cards from Annex A1.16–A1.18 for one-year 1pp lower real GDP growth, one-year 1pp lower GDP inflation (CPI follows), sustained 100bp higher all rates. Report years 1,2,4 only; 3/5 unavailable, not zero. Budget balance changes vs official reference are published for each shock; no unsupported interpolation, stacking, arbitrary tax-rate sensitivity, or additional interest calculation on top of the shock. These cards show fiscal trade-offs until a properly calibrated macro-response model is approved. Source: https://www.budget.canada.ca/2026/report-rapport/anx1-en.html#toc45 (use actual table heading if anchor changes).

## 6. Prototype and validation

projection-prototype.mjs implements the pure reference-based delta equations and basic input validation. It does not change the live Vue/Pinia application, calculate historical GDP, or generate a macroeconomic forecast. projection-examples.json contains the output of the tested prototype. Independent manually specified headline expectations were taken from Annex 1; tests use the staged Batch 5A source fixture. 14 checks passed in JavaScript execution, not a browser or application test run. No independent verification of all 5A numbers is implied by those results.

Worked examples, CAD billions (interest proxy off except last):
- Reference final debt 1593.0; one-off 10B spending increase in 2026–27 increases first-year deficit 62.3 -> 72.3, final debt 1603.0.
- Recurring 10B per year increases final debt to 1643.0.
- Recurring 10B reduction reduces final debt to 1543.0.
- One-off 10B with incremental proxy adds 0.38B interest in 2027–28, and final debt 1604.564174... (~1604.6).
- 10% first-year PIT revenue increase adds 25.87B, deficit 36.43B, closing debt 1340.63B.
- Setting CHT 2026–27 to zero subtracts 57.4B from the expense and leaves deficit 4.9B, illustrating arithmetic only, not legal feasibility.
- Neutral 2027–28 preserves -62.5B published balance despite rounded subtraction yielding -62.6B; 2030–31 likewise preserves -52.9B. 2026–27 actuarial gain -0.4B remains negative.
- With 100B added PIT in first year, signed surplus 37.7B reduces reference close by 100B.

## 7. Cursor next assignment (design review, then owner approval)

1. Read Batch 5A/B files; re-extract independent official data. Try StatCan national annual GDP current-price source and record release vintage and vector; if inaccessible keep null; distinguish provincial estimates. Verify source URLs and actual-to-forecast classification mappings.
2. Audit current projection-related files and call sites, including assumptions store, projection adapters, multi-year plan persistence, YearSimulatorModal, Overview strip, Results, share/export, disabled feature flags. Propose a safe integration plan based on pure function, not reuse old hardcoded GDP or coefficients.
3. Propose UI with separate reference, custom policy plan, and read-only published alternate paths. Distinct actual vs published vs simulated; one-off/recurring controls, annual override and clearing, copy of historical edits only by consent, unsupported mappings surfaced, optional proxy, source notes and accessible EN/FR.
4. Propose versioned projection-specific plan storage/share with fiscal schema 3 identity, fiscal vintage, portfolio detail revision, forecast vintage, model revision, explicit plan semantics. Do not overwrite protected legacy budgets; no import without validated preview and consent; do not use trusted URL totals. Invalidate/confirm when switching years or changing starting reference; keep historical budget edits separate from future plan; do not send projection changes through one-year budget getters. Test all prior repairs.
5. Add repeatable automated tests for every formula and invalid input, source fixture and all-year neutral, first-year and later debt, both interest modes, per-year overrides/clear, zero and surplus, nonmutating preview and version validation. Test ratio rounding using actual unrounded numbers and old P1 issue; avoid expected failures simply disappearing because features remain disabled. Update only affected tests with justified expectations. Run full fiscal, tax, Playwright normal/strict, changed-file lint, repo lint, build; document actual failures. No tax calculator changes or merge/deploy.
6. Present plan and unresolved issues before production coding. No live reactivation without review and owner approval. Keep Batch 6/7/8 scope distinct.

Decisions for owner: approve five prospective years; reference-only macro baseline + read-only official scenarios/shocks; constant nominal dollar one-off/recurring policy deltas; actual opening debt rather than retrospective edits; optional opening incremental-interest proxy off by default; conservative crosswalk. Historical exact GDP, causal macro coefficients, future portfolio allocations and maturity-based interest model remain unresolved. The simplified first-release approach avoids inventing them. 
