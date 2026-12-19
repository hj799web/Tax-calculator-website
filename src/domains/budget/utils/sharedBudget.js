import { createPinia, disposePinia, getActivePinia, setActivePinia } from 'pinia';
import { useBudgetSimulatorStore } from '../store/budgetSimulator.js';

// Keep full precision for the recipient; only the UI rounds CAD billions.
export function sharedBudgetQuery(store) {
  const query = {
    year: store.currentYear,
    // Retain summary fields for older readers. Never use them as inputs.
    revenue: store.totalRevenue,
    spending: store.totalSpending,
    surplus: store.surplus,
    debt: store.debtToGdpRatio,
  };
  for (const [id, source] of Object.entries(store.revenueSources)) {
    query[`r_${id}`] = source.rate;
  }
  for (const category of Object.values(store.spendingCategories)) {
    const items = category.isGroup ? Object.values(category.children) : [category];
    for (const item of items) query[`s_${item.id}`] = item.adjustmentFactor;
  }
  for (const [id, expenditure] of Object.entries(store.taxExpenditures)) {
    query[`t_${id}`] = expenditure.adjustmentFactor;
  }
  return query;
}

// Missing controls use the selected year's defaults, never the recipient's edits.
// A present but malformed value is invalid, not a request to set a control to zero.
function readInputs(get, model) {
  const year = get('year');
  if (year !== undefined && (typeof year !== 'string' || !/^\d{4}$/.test(year))) return null;
  const inputs = model.budgetInputs();
  if (year !== undefined) inputs.currentYear = Number(year);
  let supplied = false;
  function read(key) {
    const value = get(key);
    if (value === undefined) return undefined;
    supplied = true;
    if (typeof value !== 'string' || !/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(value)) return NaN;
    return Number(value);
  }
  for (const [id, source] of Object.entries(inputs.revenueSources)) {
    source.rate = read(`r_${id}`);
  }
  for (const [id, category] of Object.entries(inputs.spendingCategories)) {
    if (category.children) {
      for (const [key, child] of Object.entries(category.children)) {
        child.adjustmentFactor = read(`s_${key}`);
      }
    } else {
      category.adjustmentFactor = read(`s_${id}`);
    }
  }
  for (const [id, expenditure] of Object.entries(inputs.taxExpenditures)) {
    expenditure.adjustmentFactor = read(`t_${id}`);
  }
  return supplied ? inputs : null;
}

export function parseSharedBudgetParams(query) {
  const get = key => {
    if (!(query instanceof URLSearchParams)) return query[key];
    const values = query.getAll(key);
    return values.length > 1 ? values : values[0];
  };
  const text = key => typeof get(key) === 'string' ? get(key) : '';
  const segments = prefix => {
    const result = [];
    for (let i = 0; text(`${prefix}${i}_name`); i++) {
      const score = Number(text(`${prefix}${i}_score`));
      if (Number.isFinite(score)) result.push({ name: text(`${prefix}${i}_name`), score });
    }
    return result;
  };

  // Run the real getters against an isolated model. Do not initialize it from
  // storage or run autosave, preset, or auto-balance actions during preview.
  const previous = getActivePinia();
  const sandbox = createPinia();
  try {
    const model = useBudgetSimulatorStore(sandbox);
    const inputs = readInputs(get, model);
    if (!inputs || !model.restoreBudgetInputs(inputs)) return null;
    return {
      inputs: model.budgetInputs(),
      fiscalYear: model.formattedFiscalYear,
      revenue: model.totalRevenue,
      spending: model.totalSpending,
      surplus: model.surplus,
      debt: model.debtToGdpRatio,
      badges: text('badges').split(',').filter(Boolean),
      positiveSegments: segments('pos'),
      negativeSegments: segments('neg'),
      title: text('title'),
      description: text('description'),
      partyId: text('partyId') || null,
      partyColor: text('partyColor'),
      highlights: text('highlights').split('|').filter(Boolean),
    };
  } finally {
    disposePinia(sandbox);
    setActivePinia(previous);
  }
}

export function applySharedBudgetToStore(sharedData, budgetStore) {
  // Only the fully resolved preview snapshot crosses into the recipient's store.
  budgetStore.autoBalanceActive = false;
  budgetStore.simpleAutoBalanceActive = false;
  budgetStore.activePreset = null;
  budgetStore.restoreBudgetInputs(sharedData.inputs);
  budgetStore.updateBadges();
  budgetStore.recalculateTotals();
}
