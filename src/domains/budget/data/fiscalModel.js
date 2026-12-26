import federalActuals from './federalActuals2026.json';
import portfolioExpenses from './portfolioExpenses2026.json';

export const FISCAL_SCHEMA_VERSION = 3;
export const FISCAL_DATA_VINTAGE = federalActuals.sourceVintage;
export const PORTFOLIO_DETAIL_REVISION = portfolioExpenses.detailRevision;
export const DEFAULT_FISCAL_YEAR = 2026;

export function isCompatibleFiscalPayload(saved) {
  return Boolean(
    saved
    && saved.schemaVersion === FISCAL_SCHEMA_VERSION
    && saved.dataVintage === FISCAL_DATA_VINTAGE
    && saved.portfolioDetailRevision === PORTFOLIO_DETAIL_REVISION
  );
}
export const RELATIVE_FACTOR_MIN = 0;
export const RELATIVE_FACTOR_MAX = 2;
export const RELATIVE_FACTOR_NEUTRAL = 1;

const MILLIONS_PER_BILLION = 1000;

export const REVENUE_LEAVES = [
  { id: 'personalIncomeTax', group: 'incomeTaxes', adjustable: true, color: '#4299E1' },
  { id: 'corporateIncomeTax', group: 'incomeTaxes', adjustable: true, color: '#48BB78' },
  { id: 'nonResidentIncomeTax', group: 'incomeTaxes', adjustable: true, color: '#2B6CB0' },
  { id: 'gst', group: 'consumptionTaxes', adjustable: true, color: '#ED8936' },
  { id: 'energyTaxes', group: 'consumptionTaxes', adjustable: true, color: '#9F7AEA' },
  { id: 'otherExciseTaxes', group: 'consumptionTaxes', adjustable: true, color: '#805AD5' },
  { id: 'customsDuties', group: 'consumptionTaxes', adjustable: true, color: '#F56565' },
  { id: 'eiPremiums', group: 'otherRevenues', adjustable: true, color: '#667EEA' },
  { id: 'pollutionPricingProceeds', group: 'otherRevenues', adjustable: false, color: '#38B2AC' },
  { id: 'otherRevenue', group: 'otherRevenues', adjustable: false, color: '#FC8181' },
];

export const SPENDING_GROUPS = [
  {
    id: 'majorTransfersToPersons',
    color: '#4299E1',
    children: [
      { id: 'oldAgeSecurity', adjustable: true, color: '#4299E1' },
      { id: 'childrensBenefits', adjustable: true, color: '#48BB78' },
      { id: 'employmentInsurance', adjustable: true, color: '#9F7AEA' },
      { id: 'covidWorkerSupport', adjustable: false, color: '#ED8936', optional: true },
    ],
  },
  {
    id: 'majorTransfersToGovernments',
    color: '#F56565',
    children: [
      { id: 'canadaHealthTransfer', adjustable: true, color: '#F56565' },
      { id: 'canadaSocialTransfer', adjustable: true, color: '#E53E3E' },
      { id: 'fiscalArrangements', adjustable: true, color: '#E53E3E' },
      { id: 'earlyLearningChildCareTransfers', adjustable: true, color: '#DD6B20' },
      { id: 'otherIntergovernmentalTransfers', adjustable: true, color: '#C05621' },
      { id: 'quebecAbatement', adjustable: false, color: '#9B2C2C' },
    ],
  },
  {
    id: 'otherTransferPaymentsGroup',
    color: '#38B2AC',
    children: [
      { id: 'pollutionPricingReturned', adjustable: false, color: '#319795' },
      { id: 'emergencyWageSubsidy', adjustable: false, color: '#2C7A7B', optional: true },
      { id: 'otherTransferPayments', adjustable: true, color: '#38B2AC' },
    ],
  },
  {
    id: 'directProgramExpensesGroup',
    color: '#ED64A6',
    children: [],
  },
];

export const FIXED_EXPENSE_LEAVES = [
  { id: 'publicDebtCharges', color: '#667EEA' },
  { id: 'netActuarialLosses', color: '#4C51BF' },
];

export function millionsToBillions(value) {
  if (value === null || value === undefined) return null;
  return value / MILLIONS_PER_BILLION;
}

export function getYearRecord(year, dataset = federalActuals) {
  return dataset.years.find(entry => entry.year === Number(year)) || null;
}

export function getPortfolioYear(year, dataset = portfolioExpenses) {
  return dataset.years.find(entry => entry.year === Number(year)) || null;
}

export function operatingLeafId(portfolioId) {
  return `ops_${portfolioId}`;
}

const OPERATING_COLORS = [
  '#DB2777', '#BE185D', '#9D174D', '#C026D3', '#A21CAF', '#7E22CE',
  '#6D28D9', '#4F46E5', '#4338CA', '#2563EB', '#1D4ED8', '#0369A1',
  '#0F766E', '#0F766E', '#B45309', '#C2410C', '#9A3412', '#7C2D12',
  '#334155', '#475569', '#1E293B',
];

export function availableFiscalYears(dataset = federalActuals) {
  return dataset.years
    .map(entry => entry.year)
    .sort((a, b) => a - b)
    .map(year => ({
      value: year,
      label: `${year - 1}-${year}`,
    }));
}

function sumReported(values) {
  return Object.values(values).reduce((total, value) => (
    value === null || value === undefined ? total : total + value
  ), 0);
}

export function validateFederalActuals(dataset = federalActuals) {
  const errors = [];
  if (dataset.schemaVersion !== 1) errors.push('Unexpected research schema version');
  if (dataset.sourceVintage !== '2026-11-06') errors.push('Unexpected source vintage');
  if (!Array.isArray(dataset.years) || dataset.years.length !== 5) {
    errors.push('Expected five fiscal years');
  }

  let previousClose = null;
  for (const year of dataset.years || []) {
    const revenueSum = sumReported(year.revenue);
    const expenseSum = sumReported(year.expense);
    if (revenueSum !== year.totalRevenue) {
      errors.push(`${year.fiscalYear} revenue leaves ${revenueSum} != ${year.totalRevenue}`);
    }
    if (expenseSum !== year.totalExpense) {
      errors.push(`${year.fiscalYear} expense leaves ${expenseSum} != ${year.totalExpense}`);
    }
    if (year.totalRevenue - year.totalExpense !== year.budgetBalance) {
      errors.push(`${year.fiscalYear} signed balance mismatch`);
    }
    const reconciliation = year.closingFederalDebt - year.openingFederalDebt + year.budgetBalance;
    if (reconciliation !== year.otherDebtReconciliation) {
      errors.push(`${year.fiscalYear} debt reconciliation mismatch`);
    }
    if (previousClose !== null && previousClose !== year.openingFederalDebt) {
      errors.push(`${year.fiscalYear} opening debt does not match prior close`);
    }
    if (year.nominalFiscalYearGdp !== null) {
      errors.push(`${year.fiscalYear} GDP must remain null until independently extracted`);
    }
    previousClose = year.closingFederalDebt;
  }
  errors.push(...validatePortfolioExpenses(dataset));
  return errors;
}

export function validatePortfolioExpenses(frtDataset = federalActuals, detail = portfolioExpenses) {
  const errors = [];
  if (detail.sourceVintage !== frtDataset.sourceVintage) {
    errors.push('Portfolio detail vintage does not match the fiscal snapshot');
  }
  if (!Array.isArray(detail.years) || detail.years.length !== 5) {
    errors.push('Expected five portfolio-detail years');
  }
  if (!Array.isArray(detail.selectedIds) || detail.selectedIds.length !== 21) {
    errors.push('Expected 21 selected portfolios');
  }
  for (const year of detail.years || []) {
    const frt = getYearRecord(year.year, frtDataset);
    if (!frt) {
      errors.push(`Missing fiscal snapshot for ${year.fiscalYear}`);
      continue;
    }
    if (year.canadaHealthTransfer + year.canadaSocialTransfer !== year.healthAndSocialTransfersParent) {
      errors.push(`${year.fiscalYear} CHT + CST does not equal the health-and-social parent`);
    }
    if (year.healthAndSocialTransfersParent !== frt.expense.healthAndSocialTransfers) {
      errors.push(`${year.fiscalYear} health-and-social parent does not match the fiscal snapshot`);
    }
    const ids = year.ministries.map(row => row.id);
    if (ids.join() !== detail.selectedIds.join()) {
      errors.push(`${year.fiscalYear} portfolio order does not match the selected IDs`);
    }
    let selected = 0;
    for (const row of year.ministries) {
      const sum = row.majorTransfers + row.otherTransfersAsPublished + row.otherExpenses + row.publicDebtCharges;
      if (sum !== row.totalExpenses) {
        errors.push(`${year.fiscalYear} ${row.id} components ${sum} != ${row.totalExpenses}`);
      }
      selected += row.otherExpenses;
    }
    if (selected !== year.selectedOtherExpenses) {
      errors.push(`${year.fiscalYear} selected other expenses mismatch`);
    }
    if (selected + year.remainingOtherExpenses !== year.otherDirectProgramExpensesParent) {
      errors.push(`${year.fiscalYear} selected other expenses + residual does not equal the parent`);
    }
    if (year.otherDirectProgramExpensesParent !== frt.expense.otherDirectProgramExpenses) {
      errors.push(`${year.fiscalYear} other-direct-program parent does not match the fiscal snapshot`);
    }
    if (year.officialTotalExpenses !== frt.totalExpense) {
      errors.push(`${year.fiscalYear} official total expenses do not match the fiscal snapshot`);
    }
  }
  return errors;
}

function leafAmount(record, collection, id) {
  const value = record[collection][id];
  return value === undefined ? null : value;
}

export function createRevenueSources(year, dataset = federalActuals) {
  const record = getYearRecord(year, dataset);
  if (!record) throw new Error(`Unknown fiscal year ${year}`);
  const sources = {};
  for (const leaf of REVENUE_LEAVES) {
    const millions = leafAmount(record, 'revenue', leaf.id);
    if (millions === null) continue;
    const actual = millionsToBillions(millions);
    sources[leaf.id] = {
      id: leaf.id,
      name: leaf.id,
      group: leaf.group,
      adjustable: leaf.adjustable,
      actualAmount: actual,
      actualMillions: millions,
      base: actual,
      rate: RELATIVE_FACTOR_NEUTRAL,
      adjustmentFactor: RELATIVE_FACTOR_NEUTRAL,
      amount: actual,
      adjustedAmount: actual,
      minRate: leaf.adjustable ? RELATIVE_FACTOR_MIN : RELATIVE_FACTOR_NEUTRAL,
      maxRate: leaf.adjustable ? RELATIVE_FACTOR_MAX : RELATIVE_FACTOR_NEUTRAL,
      reported: true,
      color: leaf.color,
      expenditureImpact: 0,
    };
  }
  return sources;
}

function createSpendingLeaf(meta, millions) {
  const actual = millionsToBillions(millions);
  return {
    id: meta.id,
    name: meta.displayNameEn || meta.id,
    adjustable: meta.adjustable,
    actualAmount: actual,
    actualMillions: millions,
    baseAmount: actual,
    adjustmentFactor: RELATIVE_FACTOR_NEUTRAL,
    reported: true,
    color: meta.color,
    displayNameEn: meta.displayNameEn || null,
    displayNameFr: meta.displayNameFr || null,
    exampleKey: meta.exampleKey || null,
    // Reserved for later verified, mutually exclusive subcategories.
    children: {},
    subcategoriesVerified: false,
  };
}

function governmentTransferMillions(record, detail, id) {
  if (id === 'canadaHealthTransfer') return detail.canadaHealthTransfer;
  if (id === 'canadaSocialTransfer') return detail.canadaSocialTransfer;
  return leafAmount(record, 'expense', id);
}

function createOperatingLeaves(detail) {
  const children = {};
  detail.ministries.forEach((row, index) => {
    const id = operatingLeafId(row.id);
    children[id] = createSpendingLeaf({
      id,
      adjustable: row.otherExpenses > 0,
      color: OPERATING_COLORS[index % OPERATING_COLORS.length],
      displayNameEn: `${row.name} — other program expenses`,
      displayNameFr: `${row.nameFr} — autres charges de programmes`,
      exampleKey: row.id,
    }, row.otherExpenses);
  });
  children.ops_remainingNet = createSpendingLeaf({
    id: 'ops_remainingNet',
    adjustable: false,
    color: '#9D174D',
    displayNameEn: 'Remaining other program expenses',
    displayNameFr: 'Autres charges de programmes restantes',
  }, detail.remainingOtherExpenses);
  return children;
}

export function createSpendingCategories(year, dataset = federalActuals, detailDataset = portfolioExpenses) {
  const record = getYearRecord(year, dataset);
  const detail = getPortfolioYear(year, detailDataset);
  if (!record) throw new Error(`Unknown fiscal year ${year}`);
  if (!detail) throw new Error(`Missing portfolio detail for fiscal year ${year}`);
  const categories = {};
  for (const group of SPENDING_GROUPS) {
    const children = {};
    if (group.id === 'directProgramExpensesGroup') {
      Object.assign(children, createOperatingLeaves(detail));
    } else {
      for (const child of group.children) {
        const millions = group.id === 'majorTransfersToGovernments'
          ? governmentTransferMillions(record, detail, child.id)
          : leafAmount(record, 'expense', child.id);
        if (millions === null || millions === undefined) continue;
        children[child.id] = createSpendingLeaf(child, millions);
      }
    }
    categories[group.id] = {
      id: group.id,
      name: group.id,
      isGroup: true,
      isExpanded: group.id === 'majorTransfersToPersons',
      color: group.color,
      children,
    };
  }
  return categories;
}

export function createFixedCosts(year, dataset = federalActuals) {
  const record = getYearRecord(year, dataset);
  if (!record) throw new Error(`Unknown fiscal year ${year}`);
  const costs = {};
  for (const leaf of FIXED_EXPENSE_LEAVES) {
    const millions = leafAmount(record, 'expense', leaf.id);
    const actual = millionsToBillions(millions);
    costs[leaf.id] = {
      id: leaf.id,
      name: leaf.id,
      amount: actual,
      actualAmount: actual,
      actualMillions: millions,
      adjustable: false,
      color: leaf.color,
    };
  }
  // Keep the historical Overview/Results key while the amount comes from public debt charges.
  costs.debtServicing = {
    ...costs.publicDebtCharges,
    id: 'debtServicing',
  };
  return costs;
}

export function createFiscalIndicators(year, dataset = federalActuals) {
  const record = getYearRecord(year, dataset);
  if (!record) throw new Error(`Unknown fiscal year ${year}`);
  return {
    gdp: record.nominalFiscalYearGdp,
    debt: millionsToBillions(record.closingFederalDebt),
    openingDebt: millionsToBillions(record.openingFederalDebt),
    closingDebt: millionsToBillions(record.closingFederalDebt),
    actualSignedBalance: millionsToBillions(record.budgetBalance),
    otherDebtReconciliation: millionsToBillions(record.otherDebtReconciliation),
    closingInterestBearingDebt: millionsToBillions(record.closingInterestBearingDebt),
    publishedClosingDebtToGdpPercent: record.publishedClosingDebtToGdpPercent,
    fiscalYear: record.fiscalYear,
    sourceVintage: dataset.sourceVintage,
  };
}

export function createFiscalState(year = DEFAULT_FISCAL_YEAR, dataset = federalActuals) {
  const errors = validateFederalActuals(dataset);
  if (errors.length) {
    throw new Error(`Fiscal snapshot failed validation: ${errors.join('; ')}`);
  }
  return {
    revenueSources: createRevenueSources(year, dataset),
    spendingCategories: createSpendingCategories(year, dataset),
    fixedCosts: createFixedCosts(year, dataset),
    fiscalIndicators: createFiscalIndicators(year, dataset),
  };
}

export function spendingLeafAmount(category) {
  if (!category || category.reported === false) return 0;
  if (category.adjustable === false) return Number(category.baseAmount) || 0;
  return (Number(category.baseAmount) || 0) * (Number(category.adjustmentFactor) || 0);
}

export function revenueLeafAmount(source) {
  if (!source) return 0;
  if (source.adjustable === false) return Number(source.actualAmount) || 0;
  return (Number(source.base) || 0) * (Number(source.rate) || 0);
}

export function isNeutralFactor(value) {
  return Math.abs(Number(value) - RELATIVE_FACTOR_NEUTRAL) < 1e-9;
}

export { federalActuals, portfolioExpenses };
