import {
  DEFAULT_FISCAL_YEAR,
  FISCAL_DATA_VINTAGE,
  FISCAL_SCHEMA_VERSION,
  PORTFOLIO_DETAIL_REVISION,
  RELATIVE_FACTOR_MAX,
  RELATIVE_FACTOR_MIN,
  RELATIVE_FACTOR_NEUTRAL,
  availableFiscalYears,
  createFiscalState,
  isCompatibleFiscalPayload,
  revenueLeafAmount,
  spendingLeafAmount,
} from '../data/fiscalModel.js';

const SUPPORTED_YEARS = availableFiscalYears().map(option => option.value);
const BALANCE_KEYS = ['kind', 'targetBalanceBillions', 'revenueShare'];
const SINGLE_LINE_KEYS = ['kind', 'side', 'id', 'deltaBillions'];
const ACTUAL_KEYS = ['kind'];

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function parseScenarioNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? { ok: true, value } : { ok: false, reason: 'invalidNumber' };
  }
  if (typeof value !== 'string') return { ok: false, reason: 'invalidNumber' };
  const trimmed = value.trim();
  if (!trimmed) return { ok: false, reason: 'blankInput' };
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed)) {
    return { ok: false, reason: 'invalidNumber' };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return { ok: false, reason: 'invalidNumber' };
  return { ok: true, value: parsed };
}

export function parseEducationalScenarioRequest(scenarioId, fields = {}) {
  if (scenarioId === 'actual') return { ok: true, request: { kind: 'actual' } };
  if (scenarioId === 'revenueBalance') {
    return { ok: true, request: { kind: 'balance', targetBalanceBillions: 0, revenueShare: 1 } };
  }
  if (scenarioId === 'spendingBalance') {
    return { ok: true, request: { kind: 'balance', targetBalanceBillions: 0, revenueShare: 0 } };
  }
  if (scenarioId === 'mixedBalance' || scenarioId === 'surplusTarget') {
    const share = parseScenarioNumber(fields.revenueSharePercent);
    if (!share.ok) return { ok: false, reason: share.reason === 'blankInput' ? 'blankShare' : 'invalidShare' };
    if (share.value < 0 || share.value > 100) return { ok: false, reason: 'invalidShare' };
    let targetBalanceBillions = 0;
    if (scenarioId === 'surplusTarget') {
      const target = parseScenarioNumber(fields.surplusTarget);
      if (!target.ok) return { ok: false, reason: target.reason === 'blankInput' ? 'blankTarget' : 'invalidTarget' };
      if (target.value < 0) return { ok: false, reason: 'negativeTarget' };
      targetBalanceBillions = target.value;
    }
    return {
      ok: true,
      request: {
        kind: 'balance',
        targetBalanceBillions,
        revenueShare: share.value / 100,
      },
    };
  }
  if (scenarioId === 'pitReduction') {
    const reduction = parseScenarioNumber(fields.pitReduction);
    if (!reduction.ok) {
      return { ok: false, reason: reduction.reason === 'blankInput' ? 'blankSingleLine' : 'invalidSingleLine' };
    }
    if (reduction.value < 0) return { ok: false, reason: 'receiptIncrease' };
    return {
      ok: true,
      request: {
        kind: 'singleLine',
        side: 'revenue',
        id: 'personalIncomeTax',
        deltaBillions: -reduction.value,
      },
    };
  }
  if (scenarioId === 'chtExpansion') {
    const expansion = parseScenarioNumber(fields.chtExpansion);
    if (!expansion.ok) {
      return { ok: false, reason: expansion.reason === 'blankInput' ? 'blankSingleLine' : 'invalidSingleLine' };
    }
    if (expansion.value < 0) return { ok: false, reason: 'transferCut' };
    return {
      ok: true,
      request: {
        kind: 'singleLine',
        side: 'spending',
        id: 'canadaHealthTransfer',
        deltaBillions: expansion.value,
      },
    };
  }
  return { ok: false, reason: 'unknownPreset' };
}

function hasOnlyKeys(object, allowed) {
  return isObject(object) && Object.keys(object).every(key => allowed.includes(key));
}

function fail(reason) {
  return { ok: false, reason };
}

export function canonicalPresetLeaves(year = DEFAULT_FISCAL_YEAR) {
  const state = createFiscalState(year);
  const leaves = [];
  for (const source of Object.values(state.revenueSources)) {
    leaves.push({
      side: 'revenue',
      id: source.id,
      actualAmount: source.actualAmount,
      actualMillions: source.actualMillions,
      adjustable: source.adjustable === true,
      displayNameEn: source.name,
      displayNameFr: null,
    });
  }
  for (const group of Object.values(state.spendingCategories)) {
    for (const child of Object.values(group.children || {})) {
      leaves.push({
        side: 'spending',
        id: child.id,
        actualAmount: child.actualAmount,
        actualMillions: child.actualMillions,
        adjustable: child.adjustable === true,
        displayNameEn: child.displayNameEn || child.name,
        displayNameFr: child.displayNameFr || null,
      });
    }
  }
  for (const id of ['publicDebtCharges', 'netActuarialLosses']) {
    const cost = state.fixedCosts[id];
    leaves.push({
      side: 'spending',
      id,
      actualAmount: cost.actualAmount,
      actualMillions: cost.actualMillions,
      adjustable: false,
      displayNameEn: id,
      displayNameFr: null,
      fixedCost: true,
    });
  }
  return {
    year: Number(year),
    leaves,
    fiscalIndicators: state.fiscalIndicators,
  };
}

function leafKey(leaf) {
  return `${leaf.side}:${leaf.id}`;
}

function eligibleLeaves(leaves, side) {
  return leaves.filter(leaf => leaf.side === side && leaf.adjustable && leaf.actualAmount > 0);
}

function applyDelta(factors, leaves, delta) {
  if (!isFiniteNumber(delta)) return 'invalidDelta';
  if (delta === 0) return null;
  const base = leaves.reduce((total, leaf) => total + leaf.actualAmount, 0);
  if (!(base > 0)) return 'infeasible';
  const factor = 1 + (delta / base);
  if (factor < RELATIVE_FACTOR_MIN || factor > RELATIVE_FACTOR_MAX) return 'infeasible';
  for (const leaf of leaves) factors[leafKey(leaf)] = factor;
  return null;
}

function cloneState(year) {
  return createFiscalState(year);
}

function applyFactorsToState(state, factors) {
  for (const [id, source] of Object.entries(state.revenueSources)) {
    const factor = factors[`revenue:${id}`];
    source.rate = source.adjustable ? factor : RELATIVE_FACTOR_NEUTRAL;
    source.adjustmentFactor = source.rate;
    source.amount = revenueLeafAmount(source);
    source.adjustedAmount = source.amount;
  }
  for (const group of Object.values(state.spendingCategories)) {
    for (const child of Object.values(group.children || {})) {
      child.adjustmentFactor = child.adjustable
        ? factors[`spending:${child.id}`]
        : RELATIVE_FACTOR_NEUTRAL;
    }
  }
  return state;
}

export function totalsFromFiscalState(state) {
  const revenue = Object.values(state.revenueSources).reduce(
    (total, source) => total + revenueLeafAmount(source),
    0,
  );
  let spending = 0;
  for (const group of Object.values(state.spendingCategories)) {
    for (const child of Object.values(group.children || {})) {
      spending += spendingLeafAmount(child);
    }
  }
  spending += Number(state.fixedCosts.publicDebtCharges?.amount) || 0;
  spending += Number(state.fixedCosts.netActuarialLosses?.amount) || 0;
  const balance = revenue - spending;
  const closingDebt = Number(state.fiscalIndicators.closingDebt)
    + Number(state.fiscalIndicators.actualSignedBalance)
    - balance;
  return { revenue, spending, balance, closingDebt };
}

export function budgetInputsFromFactors(year, factors) {
  const state = createFiscalState(year);
  const revenueSources = {};
  const spendingCategories = {};
  for (const [id, source] of Object.entries(state.revenueSources)) {
    revenueSources[id] = {
      rate: source.adjustable ? factors[`revenue:${id}`] : RELATIVE_FACTOR_NEUTRAL,
    };
  }
  for (const [groupId, group] of Object.entries(state.spendingCategories)) {
    const children = {};
    for (const [id, child] of Object.entries(group.children || {})) {
      children[id] = {
        adjustmentFactor: child.adjustable ? factors[`spending:${id}`] : RELATIVE_FACTOR_NEUTRAL,
      };
    }
    spendingCategories[groupId] = { children };
  }
  return {
    schemaVersion: FISCAL_SCHEMA_VERSION,
    dataVintage: FISCAL_DATA_VINTAGE,
    portfolioDetailRevision: PORTFOLIO_DETAIL_REVISION,
    currentYear: Number(year),
    revenueSources,
    spendingCategories,
    taxExpenditures: {},
  };
}

function validFactor(value) {
  return isFiniteNumber(value) && value >= RELATIVE_FACTOR_MIN && value <= RELATIVE_FACTOR_MAX;
}

export function validateBudgetInputs(inputs, expectedYear) {
  if (!isCompatibleFiscalPayload(inputs) || !isObject(inputs)) return false;
  if (!SUPPORTED_YEARS.includes(Number(inputs.currentYear))) return false;
  if (expectedYear !== undefined && Number(inputs.currentYear) !== Number(expectedYear)) return false;
  if (!isObject(inputs.revenueSources) || !isObject(inputs.spendingCategories) || !isObject(inputs.taxExpenditures)) {
    return false;
  }
  if (Object.keys(inputs.taxExpenditures).length) return false;
  const state = createFiscalState(inputs.currentYear);
  const revenueIds = Object.keys(state.revenueSources);
  if (Object.keys(inputs.revenueSources).some(id => !revenueIds.includes(id))) return false;
  for (const [id, source] of Object.entries(state.revenueSources)) {
    const rate = inputs.revenueSources[id]?.rate;
    if (!validFactor(rate)) return false;
    if (!source.adjustable && rate !== RELATIVE_FACTOR_NEUTRAL) return false;
  }
  const groupIds = Object.keys(state.spendingCategories);
  if (Object.keys(inputs.spendingCategories).some(id => !groupIds.includes(id))) return false;
  for (const [groupId, group] of Object.entries(state.spendingCategories)) {
    const children = inputs.spendingCategories[groupId]?.children;
    if (!isObject(children)) return false;
    const childIds = Object.keys(group.children || {});
    if (Object.keys(children).some(id => !childIds.includes(id))) return false;
    for (const [id, child] of Object.entries(group.children || {})) {
      const factor = children[id]?.adjustmentFactor;
      if (!validFactor(factor)) return false;
      if (child.adjustable === false && factor !== RELATIVE_FACTOR_NEUTRAL) return false;
    }
  }
  return true;
}

export function simulateBudgetInputs(inputs) {
  if (!validateBudgetInputs(inputs)) return fail('invalidInputs');
  const state = applyFactorsToState(cloneState(inputs.currentYear), factorsFromInputs(inputs));
  const totals = totalsFromFiscalState(state);
  return { ok: true, ...totals, state };
}

function factorsFromInputs(inputs) {
  const factors = {};
  for (const [id, source] of Object.entries(inputs.revenueSources)) {
    factors[`revenue:${id}`] = source.rate;
  }
  for (const group of Object.values(inputs.spendingCategories)) {
    for (const [id, child] of Object.entries(group.children || {})) {
      factors[`spending:${id}`] = child.adjustmentFactor;
    }
  }
  return factors;
}

export function officialBudgetInputs(year = DEFAULT_FISCAL_YEAR) {
  const { leaves } = canonicalPresetLeaves(year);
  const factors = Object.fromEntries(leaves.map(leaf => [leafKey(leaf), RELATIVE_FACTOR_NEUTRAL]));
  return budgetInputsFromFactors(year, factors);
}

export function buildEducationalPreset(year, request) {
  if (!SUPPORTED_YEARS.includes(Number(year))) return fail('unsupportedYear');
  if (!isObject(request) || typeof request.kind !== 'string') return fail('invalidRequest');

  const snapshot = canonicalPresetLeaves(year);
  const { leaves } = snapshot;
  const factors = Object.fromEntries(leaves.map(leaf => [leafKey(leaf), RELATIVE_FACTOR_NEUTRAL]));
  const baselineState = applyFactorsToState(cloneState(year), factors);
  const baseline = totalsFromFiscalState(baselineState);

  if (request.kind === 'actual') {
    if (!hasOnlyKeys(request, ACTUAL_KEYS)) return fail('unknownField');
  } else if (request.kind === 'balance') {
    if (!hasOnlyKeys(request, BALANCE_KEYS)) return fail('unknownField');
    if (!isFiniteNumber(request.targetBalanceBillions)) return fail('invalidTarget');
    if (request.targetBalanceBillions < 0) return fail('negativeTarget');
    if (!isFiniteNumber(request.revenueShare) || request.revenueShare < 0 || request.revenueShare > 1) {
      return fail('invalidShare');
    }
    const gap = request.targetBalanceBillions - baseline.balance;
    if (gap < 0) return fail('targetBelowActual');
    const revenueError = applyDelta(factors, eligibleLeaves(leaves, 'revenue'), gap * request.revenueShare);
    if (revenueError) return fail(revenueError);
    const spendingError = applyDelta(
      factors,
      eligibleLeaves(leaves, 'spending'),
      -(gap * (1 - request.revenueShare)),
    );
    if (spendingError) return fail(spendingError);
  } else if (request.kind === 'singleLine') {
    if (!hasOnlyKeys(request, SINGLE_LINE_KEYS)) return fail('unknownField');
    if (!['revenue', 'spending'].includes(request.side) || !isFiniteNumber(request.deltaBillions)) {
      return fail('invalidSingleLine');
    }
    const leaf = leaves.find(item => item.side === request.side && item.id === request.id);
    if (!leaf || !leaf.adjustable) return fail('fixedLeaf');
    if (request.side === 'revenue' && request.id === 'personalIncomeTax' && request.deltaBillions > 0) {
      return fail('receiptIncrease');
    }
    if (request.side === 'spending' && request.id === 'canadaHealthTransfer' && request.deltaBillions < 0) {
      return fail('transferCut');
    }
    const error = applyDelta(factors, [leaf], request.deltaBillions);
    if (error) return fail(error);
  } else {
    return fail('unknownPreset');
  }

  const inputs = budgetInputsFromFactors(year, factors);
  if (!validateBudgetInputs(inputs, year)) return fail('invalidInputs');
  const simulated = simulateBudgetInputs(inputs);
  if (!simulated.ok) return simulated;
  if (request.kind === 'balance' && Math.abs(simulated.balance - request.targetBalanceBillions) > 1e-9) {
    return fail('targetNotAttained');
  }

  const lines = leaves.map(leaf => {
    const factor = factors[leafKey(leaf)];
    return {
      ...leaf,
      factor,
      simulatedAmount: leaf.actualAmount * factor,
      changed: Math.abs(factor - RELATIVE_FACTOR_NEUTRAL) > 1e-12,
    };
  });

  return {
    ok: true,
    year: Number(year),
    kind: 'illustrativeHistoricalScenario',
    request: { ...request },
    inputs,
    lines,
    changedLines: lines.filter(line => line.changed),
    unchangedLines: lines.filter(line => !line.changed),
    baseline,
    revenue: simulated.revenue,
    spending: simulated.spending,
    balance: simulated.balance,
    closingDebt: simulated.closingDebt,
  };
}

export function educationalPresetFingerprint(store) {
  return JSON.stringify({
    currentYear: Number(store.currentYear),
    inputs: store.budgetInputs(),
    legacySavePreserved: Boolean(store.legacySavePreserved),
    autoBalanceActive: Boolean(store.autoBalanceActive),
    simpleAutoBalanceActive: Boolean(store.simpleAutoBalanceActive),
  });
}

export function educationalRequestFingerprint(request) {
  return JSON.stringify(request || null);
}

export function educationalPreviewIsCurrent(preview, store, request) {
  return Boolean(
    preview?.ok
    && preview.fingerprint
    && preview.fingerprint === educationalPresetFingerprint(store)
    && (request === undefined || preview.requestFingerprint === educationalRequestFingerprint(request)),
  );
}

export function historicalInputsNeedReplacement(store) {
  return Boolean(store.scenarioIsModified || store.legacySavePreserved);
}
