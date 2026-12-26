import { createPinia, disposePinia, getActivePinia, setActivePinia } from 'pinia';
import { useBudgetSimulatorStore } from '../store/budgetSimulator.js';
import { FISCAL_DATA_VINTAGE, FISCAL_SCHEMA_VERSION, PORTFOLIO_DETAIL_REVISION } from '../data/fiscalModel.js';
import { parseProjectionShare, projectionShareQuery } from './projectionPlan.js';
import { FEATURES } from '@/features.js';
import economicReference from '../data/economicReference2026.json';

// Keep full precision for the recipient; only the UI rounds CAD billions.
export function sharedBudgetQuery(store, projectionStore = null) {
  const query = {
    v: FISCAL_SCHEMA_VERSION,
    vintage: FISCAL_DATA_VINTAGE,
    detail: PORTFOLIO_DETAIL_REVISION,
    year: store.currentYear,
    // Retain summary fields for older readers. Never use them as inputs.
    revenue: store.totalRevenue,
    spending: store.totalSpending,
    surplus: store.surplus,
    debt: store.currentDebt,
  };
  if (projectionStore) Object.assign(query, projectionShareQuery(projectionStore.plan));
  for (const [id, source] of Object.entries(store.revenueSources)) {
    if (source.adjustable) query[`r_${id}`] = source.rate;
  }
  for (const category of Object.values(store.spendingCategories)) {
    const items = category.isGroup ? Object.values(category.children) : [category];
    for (const item of items) {
      if (item.adjustable) query[`s_${item.id}`] = item.adjustmentFactor;
    }
  }
  return query;
}

// Missing controls use the selected year's defaults, never the recipient's edits.
// A present but malformed value is invalid, not a request to set a control to zero.
function readInputs(get, model) {
  const version = get('v');
  const vintage = get('vintage');
  const detail = get('detail');
  if (
    version !== String(FISCAL_SCHEMA_VERSION)
    || vintage !== FISCAL_DATA_VINTAGE
    || detail !== PORTFOLIO_DETAIL_REVISION
  ) return null;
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
    if (!model.revenueSources[id]?.adjustable) continue;
    source.rate = read(`r_${id}`);
  }
  for (const [id, category] of Object.entries(inputs.spendingCategories)) {
    if (category.children) {
      for (const [key, child] of Object.entries(category.children)) {
        const live = model.spendingCategories[id]?.children?.[key];
        if (live && live.adjustable === false) continue;
        child.adjustmentFactor = read(`s_${key}`);
      }
    } else {
      category.adjustmentFactor = read(`s_${id}`);
    }
  }
  // Legacy tax-expenditure keys are incompatible with schema 2.
  if ([...Object.keys(model.taxExpenditures || {})].some(id => get(`t_${id}`) !== undefined)) return null;
  if (typeof get === 'function') {
    // URLSearchParams path: reject any t_ key even if the expenditure map is empty.
  }
  return supplied || year !== undefined ? inputs : null;
}

function hasLegacyTaxKey(query) {
  if (query instanceof URLSearchParams) {
    return [...query.keys()].some(key => key.startsWith('t_'));
  }
  return Object.keys(query || {}).some(key => key.startsWith('t_'));
}

function hasLegacyControlKey(query, model) {
  const keys = query instanceof URLSearchParams ? [...query.keys()] : Object.keys(query || {});
  const allowedRevenue = new Set(
    Object.values(model.revenueSources).filter(source => source.adjustable).map(source => `r_${source.id}`),
  );
  const allowedSpending = new Set();
  for (const category of Object.values(model.spendingCategories)) {
    const items = category.isGroup ? Object.values(category.children) : [category];
    for (const item of items) {
      if (item.adjustable !== false) allowedSpending.add(`s_${item.id}`);
    }
  }
  return keys.some(key => {
    if (key.startsWith('r_')) return !allowedRevenue.has(key);
    if (key.startsWith('s_')) return !allowedSpending.has(key);
    return false;
  });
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
    model._suspendPersistence = true;
    const yearText = typeof get('year') === 'string' ? get('year') : '';
    if (yearText && /^\d{4}$/.test(yearText)) model.applyFiscalYear(Number(yearText), { resetControls: true });
    if (hasLegacyTaxKey(query) || hasLegacyControlKey(query, model)) return null;
    const inputs = readInputs(get, model);
    if (!inputs || !model.restoreBudgetInputs(inputs)) return null;
    const projection = parseProjectionShare(query, economicReference);
    if (projection === null) return null;
    return {
      inputs: model.budgetInputs(),
      fiscalYear: model.formattedFiscalYear,
      revenue: model.totalRevenue,
      spending: model.totalSpending,
      surplus: model.surplus,
      debt: model.currentDebt,
      projection,
      badges: FEATURES.BADGES ? text('badges').split(',').filter(Boolean) : [],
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

export function applySharedBudgetToStore(sharedData, budgetStore, projectionStore = null) {
  // Only the fully resolved preview snapshot crosses into the recipient's store.
  budgetStore.autoBalanceActive = false;
  budgetStore.simpleAutoBalanceActive = false;
  budgetStore.activePreset = null;
  budgetStore.replaceLegacySave();
  budgetStore.restoreBudgetInputs(sharedData.inputs);
  budgetStore.updateBadges();
  budgetStore.recalculateTotals();
  if (projectionStore && sharedData.projection?.present) {
    projectionStore.applySharedPlan(sharedData.projection);
  }
}
