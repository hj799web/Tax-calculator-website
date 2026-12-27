// Global feature flags for incremental rollouts
export const FEATURES = {
  // Gate all multi-year planning logic and UI
  MULTI_YEAR_PLANNING: true,
  // Gate the new banner-driven panel navigation
  PANEL_NAV: true,
  // Temporarily hide the Items planning tab
  ITEMS_TAB: false,
  // Gate the priorities onboarding quiz
  QUIZ_ONBOARDING: false,
  // Temporarily disable features that cannot operate on the Batch 4 fiscal model.
  PRESETS: false,
  // Neutral educational scenarios on the canonical fiscal model. Legacy political presets stay off.
  EDUCATIONAL_PRESETS: true,
  SENTIMENT: false,
  // Obsolete subjective and political achievement badges stay off until a
  // validated replacement exists. Do not recalculate or present them.
  BADGES: false,
  PROJECTIONS: true,
  TAX_EXPENDITURES: false,
  // Historical Evidence Explorer stays off until independent source review.
  EVIDENCE_EXPLORER: false,
  // Calendar-proxy inflation and population modes stay research-only.
  EVIDENCE_INFLATION: false,
  EVIDENCE_POPULATION: false,
  // Read-only PBO electoral archive. Keep off until owner review.
  ELECTORAL_EVIDENCE_EXPLORER: false,
};

