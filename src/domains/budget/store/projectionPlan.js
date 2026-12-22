import { defineStore } from 'pinia';
import economicReference from '../data/economicReference2026.json';
import { emptyProjectionPlan, projectReference } from '../utils/referenceProjection.js';
import {
  isEmptyPlan,
  parseProjectionShare,
  previewHistoricalCarryForward,
  projectionPayload,
  projectionShareQuery,
  setPlanDelta,
  validateProjectionPayload,
} from '../utils/projectionPlan.js';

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
      const validated = validateProjectionPayload(projectionPayload(plan), economicReference);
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
      this.persist();
    },
    previewCarryForward(budgetStore) {
      return previewHistoricalCarryForward(budgetStore, economicReference);
    },
    applyCarryForward(budgetStore, { omitUnsupported = false } = {}) {
      const preview = previewHistoricalCarryForward(budgetStore, economicReference);
      if (!preview.allowed) {
        this.notice = preview.reason;
        return false;
      }
      if (preview.unsupported.length && !omitUnsupported) {
        this.notice = 'unsupported';
        return false;
      }
      if (!preview.valid) {
        this.notice = preview.error;
        return false;
      }
      return this.replacePlan(preview.plan);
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
