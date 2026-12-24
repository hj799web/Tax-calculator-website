import { defineStore } from 'pinia';
import economicReference from '../data/economicReference2026.json';
import { emptyProjectionPlan, projectReference } from '../utils/referenceProjection.js';
import {
  isEmptyPlan,
  carryPreviewIsCurrent,
  parseProjectionShare,
  previewHistoricalCarryForward,
  projectionPayload,
  projectionShareQuery,
  setInterestMode as setPlanInterestMode,
  setPlanDelta,
  validateProjectionPayload,
} from '../utils/projectionPlan.js';
import { INTEREST_MODE_PROXY, INTEREST_MODE_REFERENCE } from '../data/projectionModel.js';

const STORAGE_KEY = 'budget-projection-plan';

function loadSavedPlan() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProjectionPlan();
    const parsed = JSON.parse(raw);
    return validateProjectionPayload(parsed, economicReference) || emptyProjectionPlan();
  } catch (error) {
    return emptyProjectionPlan();
  }
}

export const useProjectionPlanStore = defineStore('projectionPlan', {
  state: () => ({
    plan: emptyProjectionPlan(),
    notice: '',
    initialized: false,
    carryPreview: null,
  }),
  getters: {
    years(state) {
      return projectReference(economicReference, state.plan);
    },
    publishedYears() {
      return projectReference(economicReference, emptyProjectionPlan());
    },
    hasEdits(state) {
      return !isEmptyPlan(state.plan);
    },
    shareQuery(state) {
      return projectionShareQuery(state.plan);
    },
  },
  actions: {
    initialize() {
      if (this.initialized) return;
      this.plan = loadSavedPlan();
      this.initialized = true;
    },
    persist() {
      if (isEmptyPlan(this.plan)) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projectionPayload(this.plan)));
    },
    replacePlan(plan) {
      const validated = validateProjectionPayload({
        projectionSchemaVersion: projectionPayload(emptyProjectionPlan()).projectionSchemaVersion,
        forecastVintage: projectionPayload(emptyProjectionPlan()).forecastVintage,
        modelRevision: projectionPayload(emptyProjectionPlan()).modelRevision,
        fiscalVintage: projectionPayload(emptyProjectionPlan()).fiscalVintage,
        portfolioDetailRevision: projectionPayload(emptyProjectionPlan()).portfolioDetailRevision,
        interestMode: plan?.interestMode,
        plan,
      }, economicReference);
      if (!validated) {
        this.notice = 'invalid';
        return false;
      }
      this.plan = validated;
      this.notice = '';
      this.persist();
      return true;
    },
    updateDelta(change) {
      try {
        this.plan = setPlanDelta(this.plan, change, economicReference);
        this.notice = '';
        this.persist();
        return true;
      } catch (error) {
        this.notice = error.message;
        return false;
      }
    },
    clearPlan() {
      this.plan = emptyProjectionPlan();
      this.notice = '';
      this.carryPreview = null;
      this.persist();
    },
    setInterestMode(enabled) {
      try {
        this.plan = setPlanInterestMode(
          this.plan,
          enabled ? INTEREST_MODE_PROXY : INTEREST_MODE_REFERENCE,
          economicReference,
        );
        this.notice = '';
        this.persist();
        return true;
      } catch (error) {
        this.notice = error.message;
        return false;
      }
    },
    previewCarryForward(budgetStore) {
      const preview = previewHistoricalCarryForward(budgetStore, economicReference, this.plan.interestMode);
      this.carryPreview = preview.allowed ? preview : null;
      return preview;
    },
    invalidateStaleCarryPreview(budgetStore) {
      if (!this.carryPreview) return false;
      if (carryPreviewIsCurrent(this.carryPreview, budgetStore, this.plan.interestMode)) return false;
      this.carryPreview = null;
      this.notice = 'staleCarry';
      return true;
    },
    clearCarryPreview() {
      this.carryPreview = null;
    },
    applyCarryForward(budgetStore, confirmedPreview, { omitUnsupported = false, replaceExisting = false } = {}) {
      if (!carryPreviewIsCurrent(confirmedPreview, budgetStore, this.plan.interestMode)) {
        this.carryPreview = null;
        this.notice = 'staleCarry';
        return false;
      }
      if (!confirmedPreview.allowed) {
        this.notice = confirmedPreview.reason;
        return false;
      }
      if (confirmedPreview.unsupported.length && !omitUnsupported) {
        this.notice = 'unsupported';
        return false;
      }
      if (!confirmedPreview.valid) {
        this.notice = confirmedPreview.error;
        return false;
      }
      if (!isEmptyPlan(this.plan) && !replaceExisting) {
        this.notice = 'replacePlan';
        return false;
      }
      const applied = this.replacePlan(confirmedPreview.plan);
      if (applied) this.carryPreview = null;
      return applied;
    },
    applySharedPlan(shared) {
      if (!shared?.present) {
        this.clearPlan();
        return true;
      }
      return this.replacePlan(shared.plan);
    },
    parseShare(query) {
      return parseProjectionShare(query, economicReference);
    },
  },
});
