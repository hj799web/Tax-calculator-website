# Batch 5B.1–5B.4 — additional economic evidence, December 22, 2026

Research only. Do not substitute these data into the historical actuals or turn on advanced controls without a reviewed implementation plan. The three new files in this directory are advanced-economic-evidence-2026.json, advanced-prototype.mjs and advanced-examples.json.

## GDP: a usable alternate vintage, not yet the FRT denominator

Table 36-10-0104-01 vector v62305783 (current-price GDP at market prices, seasonally adjusted annual rates, CAD millions) is reproduced by https://durationdesk.com/ca/growth/nominal-gdp/. The five annual averages of its four quarterly observations exactly match the IMF annual series NGDPXDCCAA at https://fred.stlouisfed.org/data/NGDPXDCCAA (updated Dec 14). This is an independently accessible cross-check of the values, not evidence of independent estimation: underlying national accounts can be shared. Statistics Canada's income vintage table 36-10-0430-01 confirms the November 30 release's Q3 and Q4 2025 figures and the earlier August 28 values, which differ. The third-party quarterly series agrees with the later release on these observations.

| Calendar year | Candidate GDP (CAD millions) | FRT fiscal ending year | Recomputed debt ratio rounded | FRT published ratio |
|---|---:|---:|---:|---:|
| 2021 | 2535818 | 2022 | 45.0 | 45.0 |
| 2022 | 2864159 | 2023 | 41.0 | 41.0 |
| 2023 | 2960570 | 2024 | 41.8 | 41.7 |
| 2024 | 3109092 | 2025 | 40.7 | 40.7 |
| 2025 | 3247208 | 2026 | 40.2 | 40.2 |

Statistics Canada's 2025 revision article reports 2023 GDP at 2965.20 billion, which gives 41.7% rounded. This provides concrete evidence of the vintage issue. It does not establish the exact November 2026 FRT denominator or justify choosing different GDP vintages per year. The original national vintage table/CSV and vector API could not be retrieved in full in this session. The source table numbers and vector are now documented. Do not derive exact GDP from rounded debt ratios. Do not silently replace the 2023 number with an older number just to make the ratio match.

Next retrieval: obtain Table 36-10-0430-01 (income) or 36-10-0431-01 (expenditure), select current dollars, Canada, GDP at market prices, SAAR, the August 28 2026 release (and any more recent release available before November 6), all quarters 2021–25. Export raw CSV, preserve release labels, vector and units, average each four quarters; compare against all FRT ratios and seek Finance confirmation of denominator vintage. If needed ask Finance Canada: "Could you confirm the unrounded annual nominal GDP values (CAD millions), calendar years 2021–2025, and Statistics Canada release/vector used to calculate the federal accumulated deficit-to-GDP ratios in Table 2 of the November 2026 Fiscal Reference Tables?" No email sent. Until verified, keep exact FRT GDP fields null. Optionally introduce a separately versioned latest-vintage GDP series and clearly label the recalculated historical ratios, but that is an owner decision and needs a primary source extract. Basic prospective projections do not depend on this problem.

## Elasticities: distinguish four different mechanisms

1. Static accounting: existing simulator relative revenue factors are amounts, not statutory tax changes. No elasticity applied.
2. Tax-base sensitivity: Budget 2026 Annex A1.16–18 gives specified macro-shock effects on PIT, CIT, GST, other revenues and expenses. Source endpoints 1,2,4 rechecked for budget balance against the annex. Read-only discrete lookup now works; year 3/5 return unavailable. This can be published as a sourced stress-test explorer after rechecking the full table. No causal coefficient for a general GDP slider has been validated.
3. Statutory tax policy: PBO PIT taxable-income elasticity concerns combined marginal net-of-tax rates and differs by income group; 0.1 is typical in its model, 0.2 fourth bracket. PBO CCPC evidence ranges 0.26–1.43 around the small-business deduction threshold across provinces. Neither applies to all tax receipts or a relative revenue slider. A future tax reform module needs the federal/provincial rates, affected taxable base, brackets and exemptions; use policy-specific PBO Ready Reckoner results or microsimulation, not an aggregate guess.
4. Fiscal multipliers: PBO September 2020 model results published in 2021 describe output responses to specific types of stimulus. Store all six five-year paths as research only. These cannot be applied to 21 portfolio operating categories or to current-price GDP without a policy and price model. They are not estimates of revenue-to-GDP elasticity.

For a future calibrated macro engine, collect national tax-base series (compensation/taxable personal income, taxable corporate profits, taxable consumption, imports, insurable earnings), tax receipts and statutory/policy changes. Match fiscal/calendar periods, remove exceptional policy measures where defensible, estimate separately with out-of-sample tests and compare against PBO/Finance published shocks. Five annual observations are not enough. Document parameter uncertainty, time-varying effects and transmission assumptions. Keep GDP inflation distinct from CPI, and never add macro feedback twice. Do not turn on arbitrary combined shocks or a general elasticity multiplier now.

## Debt: actual March 31 maturity ladder

Department of Finance 2026 unaudited statements Note 9 gives total contractual maturity face value CAD 1,583.802344B and currency splits. All six rows and currency totals reconcile exactly in CAD thousands; 963.740782B falls due in the first five fiscal years, including 940.722010B domestic. The audited Public Accounts Note 11 maturity table is a primary cross-check to obtain; the HTML was inaccessible here, so the complete ladder is transcribed from the Finance department's separate statements. This is face value, not consolidated carrying value (which includes different accounting and consolidation adjustments), market debt under the Borrowing Authority Act, total interest-bearing debt, or accumulated deficit. Do not combine these as interchangeable stocks.

Budget Annex A2.2 2027–28 gross borrowing 611B = refinancing 442B + new financial requirements 169B. This illustrates why a maturity table at March 2026 does not equal future gross financing needs; bills roll over, and new debt issued since the start can mature again. PBO's October 2026 benchmark for a permanent 100bp shock is +5.1B first-year and +15.8B fourth-year public debt charges. The Budget 2026 Annex A1.18 row is total expense change, not necessarily an isolated debt-charge line; keep its definition.

Prototype existingDomesticRefinancingExposure estimates the annual incremental cost solely on opening domestic contractual maturities, assuming all original principal is rolled over and retained at the higher/lower rate, uniform midyear maturity timing, no new financing, no foreign debt, no coupons/premiums/discounts, no CPI indexation, no derivatives, no asset-interest changes, no new deficits or feedback. For permanent +100bp:
- 2026–27: 2.1834B
- 2027–28: 5.1990B
- 2028–29: 6.4237B
- 2029–30: 7.2707B
- 2030–31: 8.5662B

This is a limited illustrative exposure calculation and NOT total public debt charges. Its lower values than PBO's full sensitivity are expected; do not fit the gap with a made-up multiplier or claim full model validation. Never sum this with Budget's published rate-shock total, or with a separate overlapping marginal borrowing-cost proxy. Keep it separate/read-only pending review. At zero shock all incremental costs zero; principal is counted once even if bills roll repeatedly. A negative shock mirrors positive within the modest tested range.

Next full debt research: acquire Bank of Canada dated March 31 2026 outstanding ISIN-level balances, coupons, issue and maturity dates, inflation adjustments; distinguish BoC holdings from total amounts outstanding. Verify issuer scope and reconcile to Public Accounts Note 11 and Section 6; document known face/carrying differences. Add debt maturity cohorts by instrument, explicit bill reissuance schedule, bond tenor mix and actual rates at issuance, cash financial requirements (not just accrual deficits), annual new issuance, refinancing and interest cash flow/effective accrual costs; separately model indexed debt and foreign exposure or disclose exclusions. Baseline-anchored incremental charge deltas should be compared to published PBO stress tests. No claim of exact future issuance or full debt model until the reconciliation and validation are done.

## Validation and implementation decision

The advanced prototype passed 11 arithmetic and input tests (existing-stock exposure, sign/zero/bounds, published shock endpoints, unavailable horizons). The earlier Batch 5B prototype passed 14 separate mathematical checks. These are not independently run Vue/Playwright tests, nor validation of a full dynamic forecast. The example dataset and test descriptions are committed; production should include repeatable test code and independently transcribed fixtures. No application changes or merge/deployment.

Recommend proceeding with basic reference-anchored projection implementation planning plus the read-only published stress-test explorer. Keep the maturity-exposure prototype research-only initially. Leave historical simulated ratios unavailable pending source confirmation, and do not expose unsupported custom macro elasticities. Cursor should verify primary extracts and propose UI/engine integration before production edits. Owner can approve those decisions separately.
