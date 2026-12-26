import { createPinia, disposePinia, getActivePinia, setActivePinia } from 'pinia';
import { useBudgetSimulatorStore } from '../store/budgetSimulator.js';
import {
  buildEducationalPreset,
  educationalPresetFingerprint,
  educationalPreviewIsCurrent,
  educationalRequestFingerprint,
  historicalInputsNeedReplacement,
  validateBudgetInputs,
} from './educationalPresets.js';

function resolveWithCanonicalStore(year, inputs) {
  const previous = getActivePinia();
  const sandbox = createPinia();
  try {
    const model = useBudgetSimulatorStore(sandbox);
    model._suspendPersistence = true;
    model.applyFiscalYear(Number(year), { resetControls: true });
    if (!validateBudgetInputs(inputs, year)) return null;
    if (!model.restoreBudgetInputs(inputs)) return null;
    return {
      inputs: model.budgetInputs(),
      revenue: model.totalRevenue,
      spending: model.totalSpending,
      balance: model.surplus,
      closingDebt: model.currentDebt,
    };
  } finally {
    disposePinia(sandbox);
    setActivePinia(previous);
  }
}

export function previewEducationalPreset(store, request) {
  if (request && request.ok === false) return request;
  const built = buildEducationalPreset(store.currentYear, request);
  if (!built.ok) return built;
  const resolved = resolveWithCanonicalStore(store.currentYear, built.inputs);
  if (!resolved) return { ok: false, reason: 'invalidInputs' };
  return {
    ...built,
    ...resolved,
    fingerprint: educationalPresetFingerprint(store),
    requestFingerprint: educationalRequestFingerprint(built.request),
    requiresReplacement: historicalInputsNeedReplacement(store),
  };
}

export function applyEducationalPreset(store, preview, { replaceExisting = false } = {}) {
  if (!educationalPreviewIsCurrent(preview, store, preview?.request)) {
    return { ok: false, reason: 'stalePreview' };
  }
  if (!preview.ok) return { ok: false, reason: preview.reason || 'invalidPreview' };
  if (historicalInputsNeedReplacement(store) && !replaceExisting) {
    return { ok: false, reason: 'replaceExisting' };
  }
  if (!validateBudgetInputs(preview.inputs, store.currentYear)) {
    return { ok: false, reason: 'invalidInputs' };
  }
  const previousInputs = store.budgetInputs();
  store.disableAutoBalanceModes();
  store.activePreset = null;
  if (store.legacySavePreserved) store.replaceLegacySave();
  if (!store.restoreBudgetInputs(preview.inputs)) {
    return { ok: false, reason: 'invalidInputs' };
  }
  store.recalculateTotals();
  store.trackRestoredFactorChanges(previousInputs);
  store.trackEducationalScenario(preview.request);
  store.updateBadges();
  store.syncToLocalStorage();
  return { ok: true };
}
