import {
  ADJUSTABLE_PROGRAM_LINES,
  ADJUSTABLE_REVENUE_LINES,
  FORECAST_YEARS,
  INTEREST_MODE_PROXY,
  INTEREST_MODE_REFERENCE,
  validateEconomicReference,
} from '../data/projectionModel.js';

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function own(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function assertKeys(object, allowed, label) {
  requireCondition(isObject(object), `${label} must be an object`);
  for (const key of Object.keys(object)) {
    requireCondition(allowed.includes(key), `Unknown ${label} key: ${key}`);
  }
}

function validateEdits(edits) {
  assertKeys(edits, ['revenue', 'program'], 'edits');
  for (const [type, allowed] of [
    ['revenue', ADJUSTABLE_REVENUE_LINES],
    ['program', ADJUSTABLE_PROGRAM_LINES],
  ]) {
    if (!own(edits, type)) continue;
    assertKeys(edits[type], allowed, type);
    for (const value of Object.values(edits[type])) {
      requireCondition(Number.isFinite(value), 'Nonfinite adjustment');
    }
  }
}

function adjustedComponents(source, deltas) {
  const amounts = { ...source };
  for (const [id, delta] of Object.entries(deltas)) {
    const base = source[id];
    requireCondition(Number.isFinite(base) && base > 0, `Missing positive forecast line: ${id}`);
    const next = base + delta;
    requireCondition(next >= -1e-9 && next <= (2 * base) + 1e-9, `Adjustment outside 0–200% for ${id}`);
    amounts[id] = next;
  }
  return amounts;
}

function sumValues(values) {
  return values.reduce((total, value) => total + value, 0);
}

export function emptyProjectionPlan() {
  return {
    recurring: {},
    annual: {},
    interestMode: INTEREST_MODE_REFERENCE,
  };
}

export function projectReference(data, plan = emptyProjectionPlan()) {
  const sourceErrors = validateEconomicReference(data);
  requireCondition(sourceErrors.length === 0, sourceErrors.join('; '));

  assertKeys(plan, ['recurring', 'annual', 'interestMode'], 'plan');
  const recurring = plan.recurring === undefined ? {} : plan.recurring;
  const annual = plan.annual === undefined ? {} : plan.annual;
  const interestMode = plan.interestMode === undefined ? INTEREST_MODE_REFERENCE : plan.interestMode;
  requireCondition(
    [INTEREST_MODE_REFERENCE, INTEREST_MODE_PROXY].includes(interestMode),
    'Invalid interest mode',
  );
  assertKeys(annual, FORECAST_YEARS.map(String), 'annual');
  validateEdits(recurring);
  for (const edits of Object.values(annual)) validateEdits(edits);

  requireCondition(Array.isArray(data.baseline) && data.baseline.length === 5, 'Invalid baseline');
  requireCondition(Array.isArray(data.scenarios?.reference) && data.scenarios.reference.length === 5, 'Invalid reference macro path');

  const starting = data.historical.find(year => year.fiscalYearEnd === 2026);
  requireCondition(starting && Number.isFinite(starting.closingFederalDebtMillions), 'Missing actual debt');

  let priorDebtDelta = 0;
  let priorReferenceDebt = starting.closingFederalDebtMillions / 1000;

  return FORECAST_YEARS.map((year, index) => {
    const ref = data.baseline[index];
    const macro = data.scenarios.reference[index];
    requireCondition(
      ref.fiscalYearEnd === year && macro.fiscalYearEnd === year && macro.calendarYear === year - 1,
      'Invalid year alignment',
    );
    for (const key of [
      'revenue',
      'totalExpense',
      'signedBalance',
      'closingFederalDebt',
      'publicDebtCharges',
      'netActuarialLossesGains',
      'programExpenseExcludingActuarial',
      'publishedDebtToGdpPercent',
    ]) {
      requireCondition(Number.isFinite(ref[key]), `Missing reference ${key}`);
    }
    requireCondition(Number.isFinite(macro.nominalGdp) && macro.nominalGdp > 0, 'Invalid nominal GDP');
    requireCondition(Number.isFinite(macro.governmentBond10Year) && macro.governmentBond10Year >= 0, 'Invalid reference rate');
    requireCondition(
      Math.abs((ref.closingFederalDebt / macro.nominalGdp) * 100 - ref.publishedDebtToGdpPercent) < 0.0500001,
      'Reference debt ratio mismatch',
    );

    const changes = annual[String(year)] || {};
    const revenueDeltas = { ...(recurring.revenue || {}), ...(changes.revenue || {}) };
    const programDeltas = { ...(recurring.program || {}), ...(changes.program || {}) };
    const revenueComponents = adjustedComponents(ref.revenueComponents, revenueDeltas);
    const programExpenseComponents = adjustedComponents(ref.programExpenseComponents, programDeltas);
    const deltaRevenue = sumValues(Object.values(revenueDeltas));
    const deltaProgram = sumValues(Object.values(programDeltas));
    const incrementalInterest = interestMode === INTEREST_MODE_PROXY
      ? priorDebtDelta * macro.governmentBond10Year / 100
      : 0;
    const publicDebtCharges = ref.publicDebtCharges + incrementalInterest;
    requireCondition(Number.isFinite(publicDebtCharges) && publicDebtCharges >= 0, 'Invalid debt charges; scenario outside proxy scope');

    const totalExpense = ref.totalExpense + deltaProgram + incrementalInterest;
    const revenue = ref.revenue + deltaRevenue;
    const signedBalance = ref.signedBalance + deltaRevenue - deltaProgram - incrementalInterest;
    const debtDelta = priorDebtDelta - (signedBalance - ref.signedBalance);
    const closingFederalDebt = ref.closingFederalDebt + debtDelta;
    const openingFederalDebt = priorReferenceDebt + priorDebtDelta;
    requireCondition(
      [totalExpense, revenue, signedBalance, debtDelta, closingFederalDebt, openingFederalDebt].every(Number.isFinite),
      'Nonfinite output',
    );

    const otherDebtAdjustment = ref.closingFederalDebt - priorReferenceDebt + ref.signedBalance;
    requireCondition(
      Math.abs(closingFederalDebt - (openingFederalDebt - signedBalance + otherDebtAdjustment)) < 1e-8,
      'Debt identity failed',
    );

    const result = {
      fiscalYearEnd: year,
      calendarYear: year - 1,
      kind: (
        deltaRevenue === 0
        && deltaProgram === 0
        && incrementalInterest === 0
        && Math.abs(debtDelta) < 1e-12
      )
        ? 'publishedForecast'
        : 'illustrativePlan',
      revenue,
      programExpenseExcludingActuarial: ref.programExpenseExcludingActuarial + deltaProgram,
      publicDebtCharges,
      netActuarialLossesGains: ref.netActuarialLossesGains,
      totalExpense,
      signedBalance,
      deficit: -signedBalance,
      openingFederalDebt,
      closingFederalDebt,
      nominalGdp: macro.nominalGdp,
      debtToGdpPercent: (closingFederalDebt / macro.nominalGdp) * 100,
      publishedDebtToGdpPercent: ref.publishedDebtToGdpPercent,
      deltaRevenue,
      deltaProgram,
      incrementalInterest,
      debtDelta,
      otherDebtAdjustment,
      balanceRoundingResidual: ref.signedBalance - (ref.revenue - ref.totalExpense),
      revenueComponents,
      programExpenseComponents,
      interestMode,
    };
    priorDebtDelta = debtDelta;
    priorReferenceDebt = ref.closingFederalDebt;
    return result;
  });
}

export function publishedShockValue(series, horizon) {
  const index = { 1: 0, 2: 1, 4: 2 }[horizon];
  if (index === undefined) return null;
  const value = series?.[index];
  return Number.isFinite(value) ? value : null;
}
