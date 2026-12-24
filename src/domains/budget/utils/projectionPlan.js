import {
  ADJUSTABLE_PROGRAM_LINES,
  ADJUSTABLE_REVENUE_LINES,
  DIRECT_PROGRAM_CARRY,
  DIRECT_REVENUE_CARRY,
  FORECAST_VINTAGE,
  FORECAST_YEARS,
  INTEREST_MODE_PROXY,
  INTEREST_MODE_REFERENCE,
  PROJECTION_MODEL_REVISION,
  PROJECTION_SCHEMA_VERSION,
  PORTFOLIO_DETAIL_REVISION,
  UNSUPPORTED_CARRY_LEAVES,
} from '../data/projectionModel.js';
import { emptyProjectionPlan, projectReference } from './referenceProjection.js';

const ALLOWED_INTEREST_MODES = [INTEREST_MODE_REFERENCE, INTEREST_MODE_PROXY];
const PAYLOAD_KEYS = [
  'projectionSchemaVersion',
  'forecastVintage',
  'modelRevision',
  'fiscalVintage',
  'portfolioDetailRevision',
  'interestMode',
  'plan',
];
const PLAN_KEYS = ['recurring', 'annual', 'interestMode'];

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasOnlyKeys(object, allowed) {
  return isObject(object) && Object.keys(object).every(key => allowed.includes(key));
}

function normalizedInterestMode(mode) {
  return ALLOWED_INTEREST_MODES.includes(mode) ? mode : null;
}

function clonePlan(plan) {
  const interestMode = normalizedInterestMode(plan?.interestMode) || INTEREST_MODE_REFERENCE;
  return {
    recurring: {
      revenue: { ...(plan.recurring?.revenue || {}) },
      program: { ...(plan.recurring?.program || {}) },
    },
    annual: Object.fromEntries(
      Object.entries(plan.annual || {}).map(([year, edits]) => [year, {
        revenue: { ...(edits.revenue || {}) },
        program: { ...(edits.program || {}) },
      }]),
    ),
    interestMode,
  };
}

export function isEmptyPlan(plan) {
  if ((normalizedInterestMode(plan?.interestMode) || INTEREST_MODE_REFERENCE) !== INTEREST_MODE_REFERENCE) {
    return false;
  }
  const recurring = plan?.recurring || {};
  const annual = plan?.annual || {};
  const hasKeys = object => Object.keys(object || {}).length > 0;
  if (hasKeys(recurring.revenue) || hasKeys(recurring.program)) return false;
  return !Object.values(annual).some(edits => hasKeys(edits.revenue) || hasKeys(edits.program));
}

export function validateProjectionPayload(saved, data) {
  if (!hasOnlyKeys(saved, PAYLOAD_KEYS)) return null;
  if (
    saved.projectionSchemaVersion !== PROJECTION_SCHEMA_VERSION
    || saved.forecastVintage !== FORECAST_VINTAGE
    || saved.modelRevision !== PROJECTION_MODEL_REVISION
    || saved.fiscalVintage !== '2026-11-06'
    || saved.portfolioDetailRevision !== PORTFOLIO_DETAIL_REVISION
    || !normalizedInterestMode(saved.interestMode)
  ) {
    return null;
  }
  if (!hasOnlyKeys(saved.plan, PLAN_KEYS)) return null;
  if (saved.plan.interestMode !== undefined && saved.plan.interestMode !== saved.interestMode) return null;
  if (saved.plan.recurring !== undefined && !hasOnlyKeys(saved.plan.recurring, ['revenue', 'program'])) return null;
  if (saved.plan.annual !== undefined && !isObject(saved.plan.annual)) return null;
  try {
    const plan = clonePlan({ ...saved.plan, interestMode: saved.interestMode });
    projectReference(data, plan);
    return plan;
  } catch (error) {
    return null;
  }
}

export function projectionPayload(plan) {
  const cloned = clonePlan(plan || emptyProjectionPlan());
  return {
    projectionSchemaVersion: PROJECTION_SCHEMA_VERSION,
    forecastVintage: FORECAST_VINTAGE,
    modelRevision: PROJECTION_MODEL_REVISION,
    fiscalVintage: '2026-11-06',
    portfolioDetailRevision: PORTFOLIO_DETAIL_REVISION,
    interestMode: cloned.interestMode,
    plan: cloned,
  };
}

export function setInterestMode(plan, interestMode, data) {
  const nextMode = normalizedInterestMode(interestMode);
  if (!nextMode) throw new Error('Invalid interest mode');
  const next = clonePlan(plan || emptyProjectionPlan());
  next.interestMode = nextMode;
  projectReference(data, next);
  return next;
}

export function factorDelta(actualBillions, factor) {
  return actualBillions * (factor - 1);
}

function leafFactor(store, collection, id) {
  if (collection === 'revenue') return store.revenueSources?.[id]?.rate;
  for (const category of Object.values(store.spendingCategories || {})) {
    const item = category.isGroup ? category.children?.[id] : (category.id === id ? category : null);
    if (item) return item.adjustmentFactor;
  }
  return undefined;
}

function leafActual(store, collection, id) {
  if (collection === 'revenue') return store.revenueSources?.[id]?.actualAmount;
  for (const category of Object.values(store.spendingCategories || {})) {
    const item = category.isGroup ? category.children?.[id] : (category.id === id ? category : null);
    if (item) return item.actualAmount;
  }
  return undefined;
}

export function previewHistoricalCarryForward(store, data, interestMode = INTEREST_MODE_REFERENCE) {
  if (Number(store.currentYear) !== 2026) {
    return {
      allowed: false,
      reason: 'historicalYear',
      mapped: { revenue: {}, program: {} },
      lines: [],
      years: [],
      unsupported: [],
    };
  }

  const mapped = { revenue: {}, program: {} };
  const unsupported = [];

  for (const id of DIRECT_REVENUE_CARRY) {
    const factor = leafFactor(store, 'revenue', id);
    const actual = leafActual(store, 'revenue', id);
    if (!Number.isFinite(factor) || !Number.isFinite(actual) || factor === 1) continue;
    mapped.revenue[id] = factorDelta(actual, factor);
  }

  const energyFactor = leafFactor(store, 'revenue', 'energyTaxes');
  const exciseFactor = leafFactor(store, 'revenue', 'otherExciseTaxes');
  const energyActual = leafActual(store, 'revenue', 'energyTaxes');
  const exciseActual = leafActual(store, 'revenue', 'otherExciseTaxes');
  const exciseDelta = (
    (Number.isFinite(energyFactor) && energyFactor !== 1 ? factorDelta(energyActual, energyFactor) : 0)
    + (Number.isFinite(exciseFactor) && exciseFactor !== 1 ? factorDelta(exciseActual, exciseFactor) : 0)
  );
  if (exciseDelta !== 0) mapped.revenue.combinedOtherExciseTaxesDuties = exciseDelta;

  for (const id of DIRECT_PROGRAM_CARRY) {
    const factor = leafFactor(store, 'program', id);
    const actual = leafActual(store, 'program', id);
    if (!Number.isFinite(factor) || !Number.isFinite(actual) || factor === 1) continue;
    mapped.program[id] = factorDelta(actual, factor);
  }

  let portfolioDelta = 0;
  const operating = store.spendingCategories?.directProgramExpensesGroup?.children || {};
  for (const [id, item] of Object.entries(operating)) {
    if (!id.startsWith('ops_') || item.adjustable === false) continue;
    if (!Number.isFinite(item.adjustmentFactor) || item.adjustmentFactor === 1) continue;
    portfolioDelta += factorDelta(item.actualAmount, item.adjustmentFactor);
  }
  if (portfolioDelta !== 0) mapped.program.otherDirectProgramExpenses = portfolioDelta;

  for (const id of UNSUPPORTED_CARRY_LEAVES) {
    const factor = leafFactor(store, id.includes('Tax') ? 'revenue' : 'program', id)
      ?? leafFactor(store, 'program', id);
    if (Number.isFinite(factor) && factor !== 1) unsupported.push(id);
  }

  const plan = {
    recurring: mapped,
    annual: {},
    interestMode: interestMode === INTEREST_MODE_PROXY ? INTEREST_MODE_PROXY : INTEREST_MODE_REFERENCE,
  };

  let valid = true;
  let error = null;
  let years = [];
  try {
    years = projectReference(data, plan);
  } catch (caught) {
    valid = false;
    error = caught.message;
  }

  const lines = [
    ...Object.entries(mapped.revenue).map(([id, delta]) => ({ type: 'revenue', id, delta })),
    ...Object.entries(mapped.program).map(([id, delta]) => ({ type: 'program', id, delta })),
  ];

  return {
    allowed: true,
    mapped,
    lines,
    unsupported,
    valid,
    error,
    plan,
    years,
    openingDebtUnchanged: data.historical.find(year => year.fiscalYearEnd === 2026).closingFederalDebtMillions / 1000,
  };
}

export function setPlanDelta(plan, change, data) {
  const { scope, year, type, id, value } = change;
  const next = clonePlan(plan || emptyProjectionPlan());
  const allowed = type === 'revenue' ? ADJUSTABLE_REVENUE_LINES : ADJUSTABLE_PROGRAM_LINES;
  if (!allowed.includes(id)) throw new Error(`Unknown ${type} key: ${id}`);
  if (value === null || value === undefined || value === '') {
    if (scope === 'recurring') delete next.recurring[type][id];
    else if (next.annual[String(year)]?.[type]) delete next.annual[String(year)][type][id];
  } else {
    const amount = Number(value);
    if (!Number.isFinite(amount)) throw new Error('Nonfinite adjustment');
    if (scope === 'recurring') next.recurring[type][id] = amount;
    else {
      if (!FORECAST_YEARS.includes(Number(year))) throw new Error(`Unknown annual key: ${year}`);
      next.annual[String(year)] = next.annual[String(year)] || { revenue: {}, program: {} };
      next.annual[String(year)][type][id] = amount;
    }
  }
  projectReference(data, next);
  return next;
}

const SHARE_PREFIXES = ['pv', 'fv', 'mr', 'pi'];

export function projectionShareQuery(plan) {
  if (isEmptyPlan(plan)) return {};
  const query = {
    pv: PROJECTION_SCHEMA_VERSION,
    fv: FORECAST_VINTAGE,
    mr: PROJECTION_MODEL_REVISION,
    pi: clonePlan(plan).interestMode,
  };
  for (const [id, value] of Object.entries(plan.recurring?.revenue || {})) query[`pr_r_${id}`] = value;
  for (const [id, value] of Object.entries(plan.recurring?.program || {})) query[`pr_p_${id}`] = value;
  for (const [year, edits] of Object.entries(plan.annual || {})) {
    for (const [id, value] of Object.entries(edits.revenue || {})) query[`pa_${year}_r_${id}`] = value;
    for (const [id, value] of Object.entries(edits.program || {})) query[`pa_${year}_p_${id}`] = value;
  }
  return query;
}

function readShareValue(get, key) {
  const value = get(key);
  if (value === undefined) return undefined;
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  if (Array.isArray(value) || typeof value !== 'string' || !/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(value)) {
    return NaN;
  }
  return Number(value);
}

export function parseProjectionShare(query, data) {
  const get = key => {
    if (!(query instanceof URLSearchParams)) return query?.[key];
    const values = query.getAll(key);
    return values.length > 1 ? values : values[0];
  };
  const keys = query instanceof URLSearchParams ? [...query.keys()] : Object.keys(query || {});
  const projectionKeys = keys.filter(key => (
    SHARE_PREFIXES.includes(key) || key.startsWith('pr_') || key.startsWith('pa_')
  ));
  if (!projectionKeys.length) return { present: false, plan: emptyProjectionPlan() };

  if (
    String(get('pv')) !== String(PROJECTION_SCHEMA_VERSION)
    || String(get('fv')) !== FORECAST_VINTAGE
    || String(get('mr')) !== PROJECTION_MODEL_REVISION
    || !normalizedInterestMode(String(get('pi')))
  ) {
    return null;
  }

  const plan = emptyProjectionPlan();
  plan.interestMode = String(get('pi'));
  plan.recurring = { revenue: {}, program: {} };
  for (const key of projectionKeys) {
    if (SHARE_PREFIXES.includes(key)) continue;
    const recurring = key.match(/^pr_([rp])_(.+)$/);
    const annual = key.match(/^pa_(\d{4})_([rp])_(.+)$/);
    const amount = readShareValue(get, key);
    if (!Number.isFinite(amount)) return null;
    if (recurring) {
      const type = recurring[1] === 'r' ? 'revenue' : 'program';
      const allowed = type === 'revenue' ? ADJUSTABLE_REVENUE_LINES : ADJUSTABLE_PROGRAM_LINES;
      if (!allowed.includes(recurring[2])) return null;
      plan.recurring[type][recurring[2]] = amount;
      continue;
    }
    if (annual) {
      const type = annual[2] === 'r' ? 'revenue' : 'program';
      const allowed = type === 'revenue' ? ADJUSTABLE_REVENUE_LINES : ADJUSTABLE_PROGRAM_LINES;
      if (!FORECAST_YEARS.includes(Number(annual[1])) || !allowed.includes(annual[3])) return null;
      plan.annual[annual[1]] = plan.annual[annual[1]] || { revenue: {}, program: {} };
      plan.annual[annual[1]][type][annual[3]] = amount;
      continue;
    }
    return null;
  }

  try {
    projectReference(data, plan);
    return { present: true, plan };
  } catch (error) {
    return null;
  }
}
