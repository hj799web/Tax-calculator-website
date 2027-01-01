/**
 * Shared Data & Methodology copy for the Vue guide and the static HTML entry.
 * Keep /#/how-it-works and how-it-works.html aligned with this module.
 */

export const METHODOLOGY_UPDATED = '2026-12-31';

const sources = {
  en: [
    {
      id: 'cra-rates',
      label: 'CRA income tax rates and brackets',
      detail: 'Annual income-year rates. Rolling pages require a year check.',
      links: [
        { href: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/last-year.html', text: 'CRA rates for the previous year' },
        { href: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html', text: 'CRA rates for the current year' },
      ],
    },
    {
      id: 'revenu-quebec',
      label: 'Revenu Québec income tax rates',
      detail: 'Regional income tax for Québec residents. Detailed D5 retrieval of the rates page was blocked; earlier repository review remains the documented source.',
      links: [
        { href: 'https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/income-tax-rates/', text: 'Revenu Québec income tax rates' },
      ],
    },
    {
      id: 'contributions',
      label: 'CPP, EI and related contribution rates',
      detail: 'Contribution rules for income years 2023–2026. D5 did not reopen every annual form.',
      links: [
        { href: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html', text: 'CRA CPP contribution rates' },
        { href: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html', text: 'CRA EI premium rates' },
      ],
    },
    {
      id: 'frt',
      label: 'Finance Canada Fiscal Reference Tables, November 2026',
      detail: 'Public Accounts accrual figures for fiscal years 2021–22 through 2025–26. D5 compared 40 headline cells for those five years.',
      links: [
        { href: 'https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026.html', text: 'Fiscal Reference Tables, November 2026' },
        { href: 'https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-1.html', text: 'Fiscal Reference Tables, Part 1' },
        { href: 'https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-2.html', text: 'Fiscal Reference Tables, Part 2' },
      ],
    },
    {
      id: 'public-accounts',
      label: 'Public Accounts of Canada 2026, Volume I, section 3',
      detail: 'Portfolio expenses and comparative columns. Earlier repository notes report selected row checks; the D5 expenses page retrieval failed, so no new independent row audit is claimed.',
      links: [
        { href: 'https://www.tpsgc-pwgsc.gc.ca/recgen/cpc-pac/2026/vol1/s3/index-eng.html', text: 'Public Accounts 2026, Volume I, section 3' },
        { href: 'https://www.tpsgc-pwgsc.gc.ca/recgen/cpc-pac/2026/vol1/s3/charges-expenses-eng.html', text: 'Public Accounts 2026 expenses table' },
      ],
    },
    {
      id: 'budget-2026',
      label: 'Budget 2026, Annex 1',
      detail: 'Published outlook for 2026–27 through 2030–31, November 2026. Headline inspection is not a full component audit.',
      links: [
        { href: 'https://www.budget.canada.ca/2026/report-rapport/anx1-en.html', text: 'Budget 2026 Annex 1' },
      ],
    },
    {
      id: 'statcan-gdp',
      label: 'Statistics Canada table 36-10-0699-01',
      detail: 'Annual nominal GDP, release 2026-11-30. Table identity was checked; individual vector values were not independently extracted in D5.',
      links: [
        { href: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610069901', text: 'Statistics Canada nominal GDP table' },
      ],
    },
  ],
  fr: [
    {
      id: 'cra-rates',
      label: 'Taux d’imposition et tranches de revenu de l’ARC',
      detail: 'Taux annuels de l’année de revenus. Les pages évolutives exigent une vérification de l’année.',
      links: [
        { href: 'https://www.canada.ca/fr/agence-revenu/services/impot/particuliers/taux-imposition-tranches-revenu/annee-precedente.html', text: 'Taux de l’ARC pour l’année précédente' },
        { href: 'https://www.canada.ca/fr/agence-revenu/services/impot/particuliers/taux-imposition-tranches-revenu/annee-en-cours.html', text: 'Taux de l’ARC pour l’année en cours' },
      ],
    },
    {
      id: 'revenu-quebec',
      label: 'Taux d’imposition de Revenu Québec',
      detail: 'Impôt régional des résidents du Québec. La consultation détaillée de la page des taux a été bloquée pendant D5; l’examen antérieur du dépôt demeure la source documentée.',
      links: [
        { href: 'https://www.revenuquebec.ca/fr/citoyens/declaration-de-revenus/produire-votre-declaration-de-revenus/taux-dimposition/', text: 'Taux d’imposition de Revenu Québec' },
      ],
    },
    {
      id: 'contributions',
      label: 'Taux de cotisation au RPC, à l’AE et régimes connexes',
      detail: 'Règles de cotisation pour les années de revenus 2023 à 2026. D5 n’a pas rouvert chaque formulaire annuel.',
      links: [
        { href: 'https://www.canada.ca/fr/agence-revenu/services/impot/entreprises/sujets/retenues-paie/retenues-paie-cotisations/regime-pensions-canada-rpc/taux-cotisations-rpc-maximums-exemptions.html', text: 'Taux de cotisation au RPC' },
        { href: 'https://www.canada.ca/fr/agence-revenu/services/impot/entreprises/sujets/retenues-paie/retenues-paie-cotisations/assurance-emploi-ae/taux-cotisation-a-ae-maximums.html', text: 'Taux de cotisation à l’AE' },
      ],
    },
    {
      id: 'frt',
      label: 'Finances Canada, Tableaux de référence financiers, novembre 2026',
      detail: 'Chiffres des Comptes publics selon la comptabilité d’exercice pour les exercices 2021-2022 à 2025-2026. D5 a comparé 40 cellules principales pour ces cinq exercices.',
      links: [
        { href: 'https://www.canada.ca/fr/ministere-finances/services/publications/tableaux-reference-financiers/2026.html', text: 'Tableaux de référence financiers, novembre 2026' },
      ],
    },
    {
      id: 'public-accounts',
      label: 'Comptes publics du Canada 2026, volume I, section 3',
      detail: 'Charges par portefeuille et colonnes comparatives. Des notes antérieures du dépôt font état de vérifications de lignes sélectionnées; la page des charges n’a pas pu être consultée pendant D5, et aucun nouvel audit indépendant des lignes n’est revendiqué.',
      links: [
        { href: 'https://www.tpsgc-pwgsc.gc.ca/recgen/cpc-pac/2026/vol1/s3/index-fra.html', text: 'Comptes publics 2026, volume I, section 3' },
      ],
    },
    {
      id: 'budget-2026',
      label: 'Budget de 2026, annexe 1',
      detail: 'Trajectoire publiée de 2026-2027 à 2030-2031, novembre 2026. L’examen des totaux publiés ne constitue pas un audit complet des composantes.',
      links: [
        { href: 'https://www.budget.canada.ca/2026/report-rapport/anx1-fr.html', text: 'Annexe 1 du budget de 2026' },
      ],
    },
    {
      id: 'statcan-gdp',
      label: 'Statistique Canada, tableau 36-10-0699-01',
      detail: 'PIB nominal annuel, diffusion du 2026-11-30. L’identité du tableau a été vérifiée; les valeurs individuelles du vecteur n’ont pas été extraites de façon indépendante pendant D5.',
      links: [
        { href: 'https://www150.statcan.gc.ca/t1/tbl1/fr/tv.action?pid=3610069901', text: 'Tableau du PIB nominal de Statistique Canada' },
      ],
    },
  ],
};

export const methodologyPage = {
  en: {
    htmlLang: 'en',
    title: 'Data & Methodology',
    documentTitle: 'Data & Methodology | Fiscal Insights',
    description: 'How Fiscal Insights uses published Canadian tax rules and federal fiscal records, including supported years, assumptions, limitations and verification scope.',
    navLabel: 'On this page',
    skip: 'Skip to methodology',
    intro: 'Fiscal Insights uses published Canadian tax rules and federal fiscal records to help people explore public finance. Its estimates and simulations are educational. The platform is independent of government.',
    tocTitle: 'Table of Contents',
    toc: [
      { id: 'supported-years', label: 'Supported years' },
      { id: 'calculator-methodology', label: 'Personal income tax' },
      { id: 'tax-calculation-process', label: 'Tax calculation process' },
      { id: 'income-types-and-deductions', label: 'Income types and deductions' },
      { id: 'quebec-specific-features', label: 'Québec-specific tax features' },
      { id: 'budget-simulator', label: 'Federal budget simulation' },
      { id: 'debt-and-projections', label: 'Debt and projections' },
      { id: 'government-spending-visualization', label: 'Where your taxes go' },
      { id: 'limitations', label: 'Assumptions and limitations' },
      { id: 'data-sources-and-accuracy', label: 'Sources and verification' },
      { id: 'revision-history', label: 'Revision history' },
      { id: 'faq', label: 'FAQ' },
    ],
    sections: {
      years: {
        id: 'supported-years',
        title: 'Supported years',
        paragraphs: [
          'The personal income tax calculator supports income years 2023, 2024, 2025 and 2026. The filing year is generally the following year: 2026 income is generally reported in 2027.',
          'The federal budget simulator supports historical fiscal years 2021–22 through 2025–26. A fiscal year ends March 31 and is different from an income year.',
          'Budget 2026 Annex 1 provides the published reference outlook through 2030–31. User changes form an illustrative plan rather than a new government forecast.',
        ],
      },
      tax: {
        id: 'calculator-methodology',
        title: 'Personal income tax',
        paragraphs: [
          'Select an income year (2023–2026), province or territory and salary frequency. The calculator annualizes employment income and uses supported annual income, deduction and credit rules. It estimates annual federal and regional income tax and mandatory contributions; it does not calculate actual payroll withholding or prepare a tax return.',
          'The filing year is generally the following year: 2026 income is generally reported in 2027. The 2026 calculation uses published annual rules; final return worksheets require review. The modeled individual is a full-year resident with regular employment in the home jurisdiction.',
        ],
      },
      process: {
        id: 'tax-calculation-process',
        title: 'Tax calculation process',
        paragraphs: [
          'Select the year you earned the income and where you lived for the full year. The 2026 estimate uses published annual rules; some return details are not yet final.',
        ],
        steps: [
          'Annualize employment pay. Enter salary for the selected pay period. Enter other income, RRSP deductions and eligible medical expenses as annual amounts.',
          'Determine contributions and taxable income. The estimate applies the year’s CPP or QPP rules, including the second additional tier where applicable, EI, and Québec parental insurance where applicable.',
          'Calculate federal and regional tax. Apply annual rates and supported deductions, credits, reductions, surtaxes and premiums, including the Ontario Health Premium and Québec’s federal abatement where applicable.',
          'Estimate take-home cash. Subtract estimated tax and mandatory contributions from gross cash income. Dividend gross-ups and the taxable portion of capital gains affect the tax calculation, not the underlying cash amounts.',
        ],
        after: 'Amounts shown for shorter pay periods are annual estimates divided by the number of periods. They are not predictions of individual paycheques.',
      },
      income: {
        id: 'income-types-and-deductions',
        title: 'Income types and deductions',
        items: [
          'Employment income: enter gross pay for the selected frequency. The estimate assumes ordinary employment with one employer and standard contribution eligibility.',
          'Self-employment: enter annual net business income after expenses. The calculator accounts for both shares of applicable CPP or QPP. It does not model voluntary self-employed EI.',
          'Capital gains: enter annual realized gains before applying the inclusion rate. The calculator includes half of the entered gains for each supported year.',
          'Dividends: enter annual cash amounts for eligible and other-than-eligible Canadian dividends. The calculator applies the applicable gross-ups and dividend credits.',
          'RRSP: enter eligible RRSP deductions rather than assuming that the annual maximum equals personal contribution room.',
          'Medical expenses: enter eligible unreimbursed expenses before subtracting any income threshold. The calculator applies the supported non-refundable credits. It does not calculate claims for dependants or refundable medical supplements.',
        ],
      },
      quebec: {
        id: 'quebec-specific-features',
        title: 'Québec-specific tax features',
        paragraphs: [
          'Québec residents file a separate provincial return. The calculator uses Québec’s own brackets and basic personal amount, accounts for the worker deduction, and subtracts the abatement of 16.5% of basic federal tax for eligible residents.',
          'The estimate uses QPP rather than CPP, the Québec EI rate, and applicable QPIP premiums. It also estimates the individual Health Services Fund contribution for eligible non-employment income. It does not estimate the Québec public prescription drug insurance premium.',
          'The Québec medical expense credit uses combined net income when a spouse applies. Enter the spouse’s annual Québec net income, not their gross salary. Enter zero only if their net income was zero. If the required spouse information is missing, the calculator omits the Québec credit and explains why. This does not change the federal medical credit.',
        ],
        links: [
          { href: 'https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/line-by-line-help/350-to-398-1-non-refundable-tax-credits/line-381/', text: 'Revenu Québec medical expense credit guidance' },
        ],
      },
      simulator: {
        id: 'budget-simulator',
        title: 'Federal budget simulation',
        paragraphs: [
          'Select a historical fiscal year from 2021–22 through 2025–26. Published consolidated federal accrual accounts form the reference. Adjustable revenue and spending controls scale existing reference amounts; a revenue adjustment to 110% represents 10% more receipts, not a ten-percentage-point increase in the statutory tax rate.',
          'Budgetary balance equals revenue less total expenses. Public debt charges and net actuarial amounts are included in total expenses. Some lines are fixed or unavailable for adjustment. Portfolio amounts are classified to avoid counting the same transfer or expense twice.',
          'Automatic balancing adjusts available revenue settings toward the selected budget target and may fall short if the controls reach their limits. The published baseline values stay intact.',
        ],
      },
      debt: {
        id: 'debt-and-projections',
        title: 'Debt and projections',
        paragraphs: [
          'Federal debt here means the accumulated deficit, not gross liabilities or interest-bearing debt. The illustrative historical closing debt uses the published closing accumulated deficit, adjusted for the change in the signed balance.',
          'Published historical debt-to-GDP ratios are shown separately; an exact simulated historical ratio is unavailable. The revised calendar-year GDP series is kept separate from those published fiscal ratios.',
          'The model does not automatically estimate behavior, growth, inflation, distributional effects or the cost of implementing specific laws. Optional incremental-interest sensitivity is simplified, excludes same-year feedback and maturity structure, and is not a refinancing forecast.',
        ],
      },
      spending: {
        id: 'government-spending-visualization',
        title: 'Where your taxes go',
        paragraphs: [
          'The allocation charts illustrate spending shares using federal fiscal records. They do not trace a person’s particular tax payment or represent all levels of government.',
          'The spending illustration applies federal spending shares to estimated federal income tax. The fiscal year in the spending chart is separate from the selected income year.',
        ],
      },
      limitations: {
        id: 'limitations',
        title: 'Assumptions and limitations',
        items: [
          'The tax estimate does not cover every personal circumstance, family benefit, refundable credit, multiple-employer reconciliation or optional contribution.',
          'The calculator does not model part-year or multi-jurisdiction returns, age-related contribution exceptions, or the separate payroll taxes in the Northwest Territories and Nunavut.',
          'Simulator scenarios are static arithmetic. They do not estimate how taxpayers, the economy or Parliament would respond to a change.',
          'A smaller annual deficit does not by itself mean the accumulated deficit falls.',
          'Missing values are identified as unavailable. A reported zero is distinct from an unavailable value.',
          'Figures may be rounded for display. A displayed balanced result can mean the balance rounds to zero.',
        ],
      },
      sources: {
        id: 'data-sources-and-accuracy',
        title: 'Sources and verification',
        paragraphs: [
          'The source register identifies the publication, table and vintage. Automated regression and reference tests check calculations and software behavior; selected published figures have also been checked directly. These checks are not comprehensive independent assurance of every figure.',
          'Historical and electoral research datasets remain unpublished pending review. Do not treat a green software check as a substitute for direct source review.',
        ],
        scopeTitle: 'Verification scope',
        scope: [
          'Income years 2023–2026 use published annual tax and contribution rules. The 2026 estimate remains provisional until final return forms are reviewed.',
          'Forty Fiscal Reference Tables cells for revenue, expenses, signed balance, closing accumulated deficit, debt charges, published debt-to-GDP, personal income tax and OAS benefits matched the stored 2021–22 through 2025–26 actuals on 2026-12-31.',
          'Budget 2026 Annex 1 headline balances, closing debt, revenue, debt charges and ratios were inspected against the stored outlook. A full component and assumption audit is still pending.',
          'These checks are educational quality controls. They are not external certification.',
        ],
      },
      revisions: {
        id: 'revision-history',
        title: 'Revision history',
        items: [
          '2026-12-31: Replaced the How It Works guide with this Data & Methodology page. Revenue controls are described as scaled reference receipts. Simulated historical debt-to-GDP is identified as unavailable. Saving, export and share behaviour is described from the current browser storage model.',
          '2026-12-31: Published the initial source register, supported years, verification scope and remaining review items.',
        ],
      },
    },
    faqTitle: 'FAQ',
    faq: [
      { q: 'How accurate is the calculator?', a: 'It estimates annual tax and contributions from your inputs and the rules for the selected income year. It does not prepare a tax return, calculate payroll withholding, or cover every tax situation.' },
      { q: 'Does the calculator store my data?', a: 'Your tax amounts are calculated in your browser and are not saved for your next visit. The browser remembers preferences such as your selected income year and language.' },
      { q: 'Which income years does the calculator support?', a: 'Choose an income year from 2023 to 2026. Returns are generally filed the following year, so 2026 income is reported in 2027. The 2026 estimate uses published annual rules; some return details are not yet final.' },
      { q: 'Can I use the calculator for business taxes?', a: 'It estimates personal income tax, including on net self-employment income. It does not calculate corporate taxes or prepare business filings.' },
      { q: 'How are the government spending allocations determined?', a: 'The charts illustrate federal spending shares using separate fiscal-year data, including the Public Accounts and federal budget plans. They do not track where your individual tax payment went.' },
      { q: 'Does the calculator account for all possible tax credits?', a: 'No. It applies supported credits such as basic personal amounts, dividend credits, and eligible medical expenses. It does not estimate child or dependant credits, family benefits, or refundable medical supplements.' },
      { q: 'How does the Budget Simulator work?', a: 'It starts from published federal actuals for the selected fiscal year. Adjustable controls scale those reference amounts. Published historical debt-to-GDP ratios remain available; an exact simulated historical ratio is unavailable.' },
      { q: 'What is the auto-balance feature?', a: 'It adjusts available revenue settings to try to reach the selected budget target. It may fall short if the sliders reach their limits.' },
      { q: 'Can I save my budget simulations?', a: 'The simulator stores the current plan in this browser as you work, unless a preserved earlier save is waiting for replacement consent. You can also export a report and create a share link. A preserved earlier save stays in place until you confirm replacement.' },
      { q: 'How accurate are the budget impact calculations?', a: 'They are static estimates from published reference amounts. They do not capture every economic interaction, and they are not a government forecast.' },
      { q: 'What do the tooltips show?', a: 'They explain the simulator controls and give context about the categories they affect.' },
      { q: 'How are tax rates and revenue calculated in the Budget Simulator?', a: 'Revenue sliders multiply reported reference receipts. A setting of 110% means 10% more receipts than the selected year’s reference amount, not a change in the statutory tax rate. The simulator does not recalculate individual tax returns.' },
    ],
    sources,
    contact: 'For questions or feedback, please contact:',
    back: 'Back to Calculator',
    updated: 'Methodology revised 31 December 2026.',
    aliases: [
      { id: 'benefits-of-using-the-calculator', target: 'limitations' },
      { id: 'technical-implementation', target: 'data-sources-and-accuracy' },
    ],
  },
  fr: {
    htmlLang: 'fr',
    title: 'Données et méthodologie',
    documentTitle: 'Données et méthodologie | Fiscal Insights',
    description: 'Comment Fiscal Insights utilise les règles fiscales canadiennes publiées et les comptes fédéraux, y compris les années prises en charge, les hypothèses, les limites et la portée des vérifications.',
    navLabel: 'Sur cette page',
    skip: 'Aller à la méthodologie',
    intro: 'Fiscal Insights s’appuie sur les règles fiscales canadiennes publiées et les comptes publics fédéraux pour faciliter la compréhension des finances publiques. Ses estimations et simulations sont éducatives. La plateforme est indépendante des gouvernements.',
    tocTitle: 'Table des matières',
    toc: [
      { id: 'supported-years', label: 'Années prises en charge' },
      { id: 'calculator-methodology', label: 'Impôt sur le revenu des particuliers' },
      { id: 'tax-calculation-process', label: 'Processus de calcul de l’impôt' },
      { id: 'income-types-and-deductions', label: 'Types de revenus et déductions' },
      { id: 'quebec-specific-features', label: 'Particularités fiscales du Québec' },
      { id: 'budget-simulator', label: 'Simulation budgétaire fédérale' },
      { id: 'debt-and-projections', label: 'Dette et projections' },
      { id: 'government-spending-visualization', label: 'Utilisation des impôts' },
      { id: 'limitations', label: 'Hypothèses et limites' },
      { id: 'data-sources-and-accuracy', label: 'Sources et vérification' },
      { id: 'revision-history', label: 'Historique des révisions' },
      { id: 'faq', label: 'FAQ' },
    ],
    sections: {
      years: {
        id: 'supported-years',
        title: 'Années prises en charge',
        paragraphs: [
          'Le calculateur d’impôt des particuliers prend en charge les années de revenus 2023, 2024, 2025 et 2026. L’année de déclaration est généralement l’année suivante : les revenus de 2026 sont généralement déclarés en 2027.',
          'Le simulateur budgétaire fédéral prend en charge les exercices historiques de 2021-2022 à 2025-2026. L’exercice se termine le 31 mars et diffère de l’année de revenus.',
          'L’annexe 1 du budget de 2026 fournit la trajectoire de référence publiée jusqu’en 2030-2031. Les modifications de l’utilisateur forment un plan illustratif et ne constituent pas une nouvelle prévision gouvernementale.',
        ],
      },
      tax: {
        id: 'calculator-methodology',
        title: 'Impôt sur le revenu des particuliers',
        paragraphs: [
          'Choisissez une année de revenus (2023 à 2026), une province ou un territoire et une fréquence de rémunération. Le calculateur annualise le revenu d’emploi et applique les règles prises en charge concernant les revenus, déductions et crédits. Il estime l’impôt annuel fédéral et régional ainsi que les cotisations obligatoires; il ne calcule pas les retenues réelles sur la paie et ne prépare pas de déclaration.',
          'Le calcul de 2026 utilise les règles annuelles publiées; les formulaires définitifs restent à examiner. Le modèle suppose une résidence pendant toute l’année et un emploi régulier dans le territoire de résidence.',
        ],
      },
      process: {
        id: 'tax-calculation-process',
        title: 'Processus de calcul de l’impôt',
        paragraphs: [
          'Choisissez l’année où le revenu a été gagné et le lieu de résidence pour toute l’année. L’estimation de 2026 utilise les règles annuelles publiées; certains détails de la déclaration ne sont pas encore définitifs.',
        ],
        steps: [
          'Annualiser la rémunération d’emploi. Saisissez le salaire de la période choisie. Saisissez les autres revenus, les déductions REER et les frais médicaux admissibles comme montants annuels.',
          'Déterminer les cotisations et le revenu imposable. L’estimation applique les règles du RPC ou du RRQ de l’année, y compris le deuxième volet supplémentaire le cas échéant, l’AE et, au Québec, le RQAP le cas échéant.',
          'Calculer l’impôt fédéral et régional. Appliquer les taux annuels et les déductions, crédits, réductions, surtaxes et cotisations pris en charge, y compris la contribution santé de l’Ontario et l’abattement fédéral du Québec le cas échéant.',
          'Estimer le revenu disponible. Soustraire l’impôt et les cotisations obligatoires estimés du revenu brut encaissé. La majoration des dividendes et la portion imposable des gains en capital influent sur le calcul de l’impôt, et non sur les montants encaissés.',
        ],
        after: 'Les montants affichés pour des périodes plus courtes sont des estimations annuelles divisées par le nombre de périodes. Ils ne prédisent pas un chèque de paie individuel.',
      },
      income: {
        id: 'income-types-and-deductions',
        title: 'Types de revenus et déductions',
        items: [
          'Revenu d’emploi : saisissez la rémunération brute de la fréquence choisie. L’estimation suppose un emploi ordinaire auprès d’un seul employeur et l’admissibilité habituelle aux cotisations.',
          'Travail autonome : saisissez le revenu net annuel après dépenses. Le calculateur tient compte des deux parts du RPC ou du RRQ applicables. Il ne modélise pas l’AE volontaire des travailleurs autonomes.',
          'Gains en capital : saisissez les gains réalisés dans l’année avant l’application du taux d’inclusion. Le calculateur inclut la moitié des gains saisis pour chaque année prise en charge.',
          'Dividendes : saisissez les montants annuels encaissés de dividendes déterminés et ordinaires de sociétés canadiennes. Le calculateur applique les majorations et crédits applicables.',
          'REER : saisissez les déductions admissibles au titre des REER, sans assimiler le plafond annuel aux droits personnels.',
          'Frais médicaux : saisissez les frais admissibles non remboursés avant de soustraire tout seuil de revenu. Le calculateur applique les crédits non remboursables pris en charge. Il ne calcule pas les demandes pour personnes à charge ni les suppléments médicaux remboursables.',
        ],
      },
      quebec: {
        id: 'quebec-specific-features',
        title: 'Particularités fiscales du Québec',
        paragraphs: [
          'Les résidents du Québec produisent une déclaration provinciale distincte. Le calculateur utilise les paliers et le montant personnel de base du Québec, tient compte de la déduction pour travailleur et soustrait l’abattement de 16,5 % de l’impôt fédéral de base pour les résidents admissibles.',
          'L’estimation utilise le RRQ plutôt que le RPC, le taux d’AE du Québec et les cotisations au RQAP applicables. Elle estime aussi la cotisation individuelle au Fonds des services de santé pour les revenus non tirés d’un emploi admissibles. Elle n’estime pas la prime du régime public d’assurance médicaments du Québec.',
          'Le crédit québécois pour frais médicaux utilise le revenu net combiné lorsqu’un conjoint est pris en compte. Saisissez le revenu net annuel québécois du conjoint, et non son salaire brut. Saisissez zéro seulement si ce revenu net était nul. Si les renseignements requis sur le conjoint manquent, le calculateur omet le crédit québécois et en explique la raison. Le crédit médical fédéral demeure inchangé.',
        ],
        links: [
          { href: 'https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/line-by-line-help/350-to-398-1-non-refundable-tax-credits/line-381/', text: 'Aide de Revenu Québec pour le crédit pour frais médicaux' },
        ],
      },
      simulator: {
        id: 'budget-simulator',
        title: 'Simulation budgétaire fédérale',
        paragraphs: [
          'Choisissez un exercice historique de 2021-2022 à 2025-2026. Les comptes fédéraux consolidés publiés selon la comptabilité d’exercice constituent la référence. Les commandes modifient les montants de référence; des recettes à 110 % correspondent à une hausse de 10 % des recettes, et non de dix points du taux légal d’imposition.',
          'Le solde budgétaire correspond aux recettes moins les charges totales. Les frais de la dette publique et les montants actuariels nets sont compris dans les charges totales. Certains postes sont fixes ou non modifiables. Les dépenses par portefeuille sont classées de manière à éviter le double comptage.',
          'L’équilibrage automatique ajuste les paramètres de recettes disponibles vers la cible budgétaire choisie et peut ne pas l’atteindre si les commandes arrivent à leurs limites. Les valeurs de référence publiées demeurent inchangées.',
        ],
      },
      debt: {
        id: 'debt-and-projections',
        title: 'Dette et projections',
        paragraphs: [
          'La dette fédérale désigne ici le déficit accumulé, et non le passif brut ni la dette portant intérêt. Le déficit accumulé de clôture simulé repose sur le montant publié, ajusté selon la variation du solde signé.',
          'Les ratios historiques dette/PIB publiés sont présentés séparément; le ratio historique simulé exact est indisponible. La série révisée du PIB en année civile demeure distincte de ces ratios fiscaux publiés.',
          'Le modèle n’estime pas automatiquement les comportements, la croissance, l’inflation, les effets distributifs ou le coût de l’application de lois précises. L’analyse facultative de sensibilité aux intérêts supplémentaires est simplifiée; elle exclut les rétroactions dans l’année et la structure des échéances.',
        ],
      },
      spending: {
        id: 'government-spending-visualization',
        title: 'Utilisation des impôts',
        paragraphs: [
          'Les graphiques illustrent les parts des dépenses à partir des comptes fédéraux. Ils ne retracent pas un paiement d’impôt individuel et ne représentent pas tous les ordres de gouvernement.',
          'L’illustration des dépenses applique les parts des dépenses fédérales à l’impôt fédéral estimé. L’exercice utilisé dans le graphique est distinct de l’année de revenus choisie.',
        ],
      },
      limitations: {
        id: 'limitations',
        title: 'Hypothèses et limites',
        items: [
          'L’estimation fiscale ne couvre pas toutes les situations personnelles, prestations familiales, crédits remboursables, régularisations entre employeurs ou cotisations facultatives.',
          'Le calculateur ne modélise pas les déclarations pour une partie de l’année ou pour plusieurs territoires, les exceptions de cotisation liées à l’âge, ni les impôts sur la masse salariale distincts des Territoires du Nord-Ouest et du Nunavut.',
          'Les scénarios du simulateur reposent sur des calculs statiques. Ils n’estiment pas la réaction des contribuables, de l’économie ou du Parlement à un changement.',
          'Un déficit annuel plus faible ne signifie pas à lui seul que le déficit accumulé diminue.',
          'Une valeur manquante est indiquée comme indisponible. Un zéro déclaré se distingue d’une valeur indisponible.',
          'Les montants peuvent être arrondis à l’affichage. Un solde affiché comme équilibré peut être un solde qui s’arrondit à zéro.',
        ],
      },
      sources: {
        id: 'data-sources-and-accuracy',
        title: 'Sources et vérification',
        paragraphs: [
          'Le registre indique les publications, tableaux et versions. Les tests de référence et de régression vérifient les calculs et le fonctionnement du logiciel; certains chiffres ont aussi été comparés directement aux sources. Ces vérifications ne constituent pas une assurance indépendante exhaustive.',
          'Les données historiques et électorales de recherche demeurent non publiées en attendant leur examen. Un contrôle logiciel réussi ne remplace pas l’examen direct des sources.',
        ],
        scopeTitle: 'Portée des vérifications',
        scope: [
          'Les années de revenus 2023 à 2026 utilisent les règles fiscales et de cotisation annuelles publiées. L’estimation de 2026 demeure provisoire jusqu’à l’examen des formulaires définitifs.',
          'Quarante cellules des Tableaux de référence financiers portant sur les recettes, les charges, le solde signé, le déficit accumulé de clôture, les frais de la dette, le ratio dette/PIB publié, l’impôt des particuliers et les prestations de la SV ont correspondu aux montants réels enregistrés de 2021-2022 à 2025-2026 le 2026-12-31.',
          'Les soldes, la dette de clôture, les recettes, les frais de la dette et les ratios principaux de l’annexe 1 du budget de 2026 ont été comparés à la trajectoire enregistrée. Un audit complet des composantes et des hypothèses reste à faire.',
          'Ces contrôles servent à la qualité éducative. Ils ne constituent pas une certification externe.',
        ],
      },
      revisions: {
        id: 'revision-history',
        title: 'Historique des révisions',
        items: [
          '2026-12-31 : remplacement du guide Comment ça fonctionne par cette page Données et méthodologie. Les commandes de recettes sont décrites comme des montants de référence mis à l’échelle. Le ratio dette/PIB historique simulé est indiqué comme indisponible. La sauvegarde, l’exportation et le partage sont décrits selon le stockage actuel du navigateur.',
          '2026-12-31 : publication du registre initial des sources, des années prises en charge, de la portée des vérifications et des examens encore requis.',
        ],
      },
    },
    faqTitle: 'FAQ',
    faq: [
      { q: 'Quelle est la précision du calculateur ?', a: 'Il estime l’impôt et les cotisations annuels à partir de vos données et des règles de l’année de revenus choisie. Il ne prépare pas de déclaration, ne calcule pas les retenues sur la paie et ne couvre pas toutes les situations fiscales.' },
      { q: 'Mes données sont-elles enregistrées ?', a: 'Les montants sont calculés dans votre navigateur et ne sont pas conservés pour votre prochaine visite. Le navigateur mémorise des préférences comme l’année d’imposition choisie et la langue.' },
      { q: 'Quelles années d’imposition le calculateur prend-il en charge ?', a: 'Choisissez une année de revenus de 2023 à 2026. Les déclarations sont généralement produites l’année suivante, de sorte que les revenus de 2026 sont déclarés en 2027. L’estimation de 2026 utilise les règles annuelles publiées; certains détails de la déclaration ne sont pas encore définitifs.' },
      { q: 'Puis-je utiliser ce calculateur pour les impôts des entreprises ?', a: 'Il estime l’impôt des particuliers, y compris sur le revenu net de travail autonome. Il ne calcule pas l’impôt des sociétés et ne prépare pas de déclarations d’entreprise.' },
      { q: 'Comment les allocations de dépenses sont-elles déterminées ?', a: 'Les graphiques illustrent les parts des dépenses fédérales à partir de données d’exercices distincts, notamment les Comptes publics et les plans budgétaires fédéraux. Ils ne retracent pas l’utilisation de votre paiement d’impôt.' },
      { q: 'Tous les crédits d’impôt sont-ils inclus ?', a: 'Non. Il applique les crédits pris en charge, comme les montants personnels de base, les crédits pour dividendes et les frais médicaux admissibles. Il n’estime pas les crédits pour enfants ou personnes à charge, les prestations familiales ni les suppléments médicaux remboursables.' },
      { q: 'Comment fonctionne le simulateur budgétaire ?', a: 'Il part des montants fédéraux réels publiés pour l’exercice choisi. Les commandes ajustables mettent ces montants de référence à l’échelle. Les ratios historiques dette/PIB publiés demeurent disponibles; le ratio historique simulé exact est indisponible.' },
      { q: 'Qu’est-ce que la fonction d’équilibrage automatique ?', a: 'Elle ajuste les paramètres de recettes disponibles pour tenter d’atteindre la cible budgétaire choisie. Les limites des curseurs peuvent empêcher d’atteindre cette cible.' },
      { q: 'Puis-je sauvegarder mes simulations ?', a: 'Le simulateur enregistre le plan en cours dans ce navigateur pendant que vous travaillez, sauf si une sauvegarde antérieure conservée attend un consentement de remplacement. Vous pouvez aussi exporter un rapport et créer un lien de partage. Une sauvegarde antérieure conservée demeure en place jusqu’à ce que vous confirmiez le remplacement.' },
      { q: 'Quelle est la précision des projections budgétaires ?', a: 'Ce sont des estimations statiques à partir des montants de référence publiés. Elles ne saisissent pas toutes les interactions économiques et ne constituent pas une prévision gouvernementale.' },
      { q: 'Que montrent les info-bulles ?', a: 'Elles expliquent les commandes du simulateur et donnent un contexte sur les catégories visées.' },
      { q: 'Comment les taux et recettes sont-ils calculés dans le simulateur ?', a: 'Les curseurs de recettes multiplient les recettes de référence déclarées. Un réglage à 110 % signifie 10 % de recettes de plus que le montant de référence de l’exercice choisi, et non un changement du taux légal d’imposition. Le simulateur ne recalcule pas les déclarations individuelles.' },
    ],
    sources,
    contact: 'Questions ou commentaires :',
    back: 'Retour au calculateur',
    updated: 'Méthodologie révisée le 31 décembre 2026.',
    aliases: [
      { id: 'benefits-of-using-the-calculator', target: 'limitations' },
      { id: 'technical-implementation', target: 'data-sources-and-accuracy' },
    ],
  },
};

export function getMethodologyPage(locale) {
  return methodologyPage[locale === 'fr' ? 'fr' : 'en'];
}
