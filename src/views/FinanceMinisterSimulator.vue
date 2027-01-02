/* eslint-disable */
<template>
  <div
    class="finance-minister-simulator"
    :class="{ 'panel-collapsed': FEATURES.BADGES && !badgePanelExpanded }"
  >
    <a
      class="simulator-skip"
      href="#simulator-main"
      @click="skipToSimulator"
    >
      {{ t('simulator.skip', 'Skip to simulator content') }}
    </a>
    <header class="simulator-header-bar">
      <div class="simulator-header-bar__inner">
        <router-link
          to="/welcome"
          class="simulator-brand"
        >
          <img
            :src="logoUrl"
            :alt="t('home.alt.logo')"
            width="40"
            height="40"
          >
          <span>Fiscal Insights</span>
        </router-link>
        <MainNavigation />
        <div class="header-controls">
          <button
            v-if="showEditPriorities"
            type="button"
            class="edit-priorities-btn"
            @click="handleEditPriorities"
          >
            {{ t('quiz.actions.edit') }}
          </button>
          <div class="language-switch">
            <label
              class="language-label"
              for="simulator-language-switch"
            >
              {{ t('home.language.label') }}
            </label>
            <select
              id="simulator-language-switch"
              class="language-select fi-select"
              :value="locale"
              :aria-label="t('home.language.switchLabel')"
              @change="handleLocaleChange"
            >
              <option
                v-for="option in locales"
                :key="option.code"
                :value="option.code"
              >
                {{ t(option.labelKey) }}
              </option>
            </select>
          </div>
        </div>
      </div>
    </header>
    <OnboardingTour v-if="showOnboardingTour" />
    <transition name="quiz-toast">
      <div
        v-if="showQuizToast"
        class="quiz-toast"
        role="status"
        aria-live="polite"
      >
        <span class="material-icons">insights</span>
        <span class="quiz-toast-message">{{ quizToastMessage }}</span>
      </div>
    </transition>
    <!-- Public Sentiment Banner (includes fiscal chaos warning when needed) -->
    <CollapsibleSentimentBanner
      v-if="FEATURES.SENTIMENT"
      :emoji="groupSentimentEmoji"
      :score="groupSentimentScore"
      :label="groupSentimentLabel"
      :selected-groups="selectedGroups"
      :fiscal-chaos="fiscalChaos"
      @update:selected-groups="selectedGroups = $event"
    />
    <div
      v-if="budgetStore.legacyStateNotice"
      class="legacy-state-notice"
      role="status"
    >
      <p>{{ t('simulator.legacyStateNotice', 'A saved budget from the previous simulator model is still stored. The selected year now starts from official actuals. Your previous save will stay until you reset or replace it.') }}</p>
      <p
        v-if="legacyReplaceStale"
        class="note consent-stale"
        role="status"
      >
        {{ t('simulator.legacyStateReplaceStale', 'The budget, fiscal year, or preserved save changed after replacement consent. Confirm replacement again before replacing the preserved save.') }}
      </p>
      <button
        v-if="!legacyReplacePending"
        type="button"
        class="legacy-replace-button fi-button fi-button--outline"
        @click="beginLegacyReplaceConsent"
      >
        {{ t('simulator.legacyStateReplace', 'Replace saved budget') }}
      </button>
      <div
        v-else
        class="legacy-replace-consent fi-consent"
        role="group"
        :aria-label="t('simulator.legacyStateReplace', 'Replace saved budget')"
      >
        <p class="note">
          {{ t('simulator.legacyStateReplaceConfirm', 'Replace the saved budget from the previous simulator model with the current official actuals?') }}
        </p>
        <label class="consent-toggle">
          <input
            v-model="legacyReplaceConfirmed"
            class="fi-check-input"
            type="checkbox"
          >
          {{ t('simulator.legacyStateReplaceChoice', 'Replace the preserved legacy save') }}
        </label>
        <div class="reset-consent-actions">
          <button
            type="button"
            class="fi-button"
            :disabled="!legacyReplaceConfirmed"
            @click="confirmLegacyReplace"
          >
            {{ t('simulator.legacyStateReplace', 'Replace saved budget') }}
          </button>
          <button
            type="button"
            class="fi-button fi-button--outline"
            @click="cancelLegacyReplace"
          >
            {{ t('simulator.results.actions.cancelReset', 'Cancel') }}
          </button>
        </div>
      </div>
    </div>
    
    <!-- Retractable Badge Panel at Top Left with View All button -->
    <div
      v-if="FEATURES.BADGES"
      class="fixed-badge-container"
      :class="{ 'collapsed': !badgePanelExpanded }"
    >
      <div class="badges-header">
        <div class="badges-title-container">
          <span class="badges-title">{{ t('simulator.header.achievements') }}</span>
          <button
            class="toggle-badge-panel-btn"
            @click="toggleBadgePanel"
          >
            <span class="material-icons">{{ badgePanelExpanded ? 'keyboard_arrow_up' : 'keyboard_arrow_down' }}</span>
          </button>
        </div>
        <button
          class="view-all-badges-btn"
          @click="showBadgeGallery = true"
        >
          <span class="material-icons">emoji_events</span>
          {{ t('simulator.header.viewAll') }}
        </button>
      </div>
      <div
        v-show="badgePanelExpanded && budgetStore.badges.length === 0"
        class="no-badges-message"
      >
        {{ t('simulator.header.noBadges') }}
      </div>
      <div
        v-show="badgePanelExpanded"
        class="badges-display"
      >
        <AchievementBadge
          v-for="badge in budgetStore.badges"
          :key="badge.title"
          :badge="badge"
          size="medium"
          :show-tooltip="true"
        />
      </div>
    </div>
    
    <!-- Badge Gallery Modal -->
    <BadgeGalleryModal
      v-if="FEATURES.BADGES"
      :is-open="showBadgeGallery" 
      @close="showBadgeGallery = false" 
    />

    <div
      id="simulator-main"
      class="main-container"
      tabindex="-1"
    >
      <div class="simulator-header">
        <h1 class="main-title">
          {{ t('simulator.header.title') }}
        </h1>
      </div>

      <p
        v-if="evidenceAvailable"
        class="evidence-context-link"
      >
        <router-link to="/evidence">
          {{ t('simulator.evidenceLink') }}
        </router-link>
      </p>

      <p class="description">
        {{ t('simulator.description.intro') }}
        <br>
        <span class="disclaimer">{{ t('simulator.description.disclaimer') }}</span>
      </p>

      <!-- Year Selector -->
      <YearSelector
        :current-year="budgetStore.currentYear"
        :years="budgetStore.availableFiscalYears"
        @year-selected="selectYear" 
      />

      <div class="simulator-action-groups">
        <div
          class="simulator-adjustments"
          role="group"
          :aria-label="t('simulator.ux1.adjustments', 'Budget adjustments')"
        >
          <router-link
            class="fi-button"
            :to="panelLink('revenue')"
          >
            {{ t('simulator.ux1.adjustRevenue', 'Adjust revenue') }}
          </router-link>
          <router-link
            class="fi-button"
            :to="panelLink('spending')"
          >
            {{ t('simulator.ux1.adjustSpending', 'Adjust spending') }}
          </router-link>
          <router-link
            class="fi-button fi-button--outline"
            :to="panelLink('results')"
          >
            {{ t('simulator.ux1.reviewResults', 'Review results') }}
          </router-link>
        </div>
        <div
          class="scenario-toolbar"
          role="toolbar"
          :aria-label="t('simulator.scenarioToolbar.label', 'Scenario actions')"
        >
          <button
            type="button"
            class="fi-button fi-button--outline"
            @click="resetBudget"
          >
            {{ t('simulator.scenarioToolbar.reset', 'Reset scenario') }}
          </button>
          <button
            type="button"
            class="fi-button fi-button--outline"
            @click="saveBudget"
          >
            {{ t('simulator.scenarioToolbar.save', 'Save scenario') }}
          </button>
          <button
            type="button"
            class="fi-button fi-button--outline"
            @click="openSocialShareModal"
          >
            {{ t('simulator.scenarioToolbar.share', 'Share scenario') }}
          </button>
          <button
            type="button"
            class="fi-button fi-button--outline"
            :aria-pressed="budgetStore.simpleAutoBalanceActive ? 'true' : 'false'"
            @click="toggleSimpleAutoBalance(!budgetStore.simpleAutoBalanceActive)"
          >
            {{ t('simulator.scenarioToolbar.autoBalance', 'Auto-balance scenario') }}
          </button>
          <button
            type="button"
            class="fi-button fi-button--outline"
            @click="openGoalsPanel"
          >
            {{ t('simulator.scenarioToolbar.goals', 'Open goals') }}
          </button>
        </div>
      </div>

      <p
        v-if="resetConsentStale"
        class="note consent-stale"
        role="status"
      >
        {{ t('simulator.results.actions.resetConsentStale', 'The budget, fiscal year, or preserved save changed after reset consent. Confirm reset again before replacing the current budget.') }}
      </p>
      <div
        v-if="resetConsentPending"
        class="reset-consent fi-consent"
        role="group"
        :aria-label="t('simulator.results.actions.resetBudget')"
      >
        <p
          v-if="budgetStore.scenarioIsModified"
          class="note"
        >
          {{ t('simulator.results.actions.resetReplaceWarning', 'Resetting will replace the current historical adjustments with official actuals.') }}
        </p>
        <p
          v-if="budgetStore.legacySavePreserved"
          class="note"
        >
          {{ t('simulator.results.actions.resetLegacyWarning', 'A saved budget from the previous simulator model is still stored. Resetting will replace that save.') }}
        </p>
        <label class="consent-toggle">
          <input
            v-model="resetReplaceExisting"
            class="fi-check-input"
            type="checkbox"
          >
          {{ t('simulator.results.actions.resetReplaceChoice', 'Replace the current historical adjustments and any preserved legacy save') }}
        </label>
        <div class="reset-consent-actions">
          <button
            type="button"
            class="fi-button fi-button--danger"
            :disabled="!resetReplaceExisting"
            @click="confirmResetBudget"
          >
            {{ t('simulator.results.actions.confirmReset', 'Confirm reset') }}
          </button>
          <button
            type="button"
            class="fi-button fi-button--outline"
            @click="cancelResetBudget"
          >
            {{ t('simulator.results.actions.cancelReset', 'Cancel') }}
          </button>
        </div>
      </div>

      <!-- Panel Navigation (feature-gated) -->
      <div
        v-if="FEATURES.PANEL_NAV"
        class="mb-4"
      >
        <PanelHost
          :simple-auto-balance-active="budgetStore.simpleAutoBalanceActive"
          @reset-budget="resetBudget"
          @save-budget="saveBudget"
          @share-budget="openSocialShareModal"
          @toggle-simple-auto-balance="toggleSimpleAutoBalance"
        />
      </div>

      <!-- Budget changes stay in document flow so they do not cover panel controls. -->
      <BudgetChangesBanner
        v-if="!isMobile"
        :max-recent-changes="10"
      />

      <!-- Sub Navigation Bar -->
      <nav
        v-if="!FEATURES.PANEL_NAV"
        class="sub-navigation"
      >
        <a
          class="sub-nav-link"
          @click="scrollToSection('budget-goals')"
        >
          <span class="material-icons">flag</span>
          {{ t('simulator.nav.goals') }}
        </a>
        <a
          class="sub-nav-link"
          @click="scrollToSection('budget-results')"
        >
          <span class="material-icons">summarize</span>
          {{ t('simulator.nav.results') }}
        </a>
        <a
          class="sub-nav-link"
          @click="scrollToSection('revenue-sources')"
        >
          <span class="material-icons">payments</span>
          {{ t('simulator.nav.revenue') }}
        </a>
        <a
          class="sub-nav-link"
          @click="scrollToSection('spending-controls')"
        >
          <span class="material-icons">payments</span>
          {{ t('simulator.nav.spending') }}
        </a>
        <a
          class="sub-nav-link"
          @click="scrollToSection('budget-analysis')"
        >
          <span class="material-icons">bar_chart</span>
          {{ t('simulator.nav.analysis') }}
        </a>
        <a
          v-if="FEATURES.SENTIMENT"
          class="sub-nav-link"
          @click="scrollToSection('public-sentiment')"
        >
          <span class="material-icons">people</span>
          {{ t('simulator.nav.sentiment') }}
        </a>
        <div class="section-controls">
          <button
            class="section-control-btn"
            @click="expandAllSections"
          >
            <span class="material-icons">expand_more</span>
            {{ t('simulator.nav.expandAll') }}
          </button>
          <button
            class="section-control-btn"
            @click="collapseAllSections"
          >
            <span class="material-icons">expand_less</span>
            {{ t('simulator.nav.collapseAll') }}
          </button>
        </div>
      </nav>

      <div
        v-if="!FEATURES.PANEL_NAV"
        class="simulator-grid"
      >
        <!-- Budget Goals Section -->
        <section
          id="budget-goals"
          class="simulator-card goals-card"
        >
          <h2
            class="card-title"
            @click="toggleSection('budgetGoals')"
          >
            <span class="material-icons icon">flag</span>
            {{ t('simulator.nav.goals') }}
            <span
              class="material-icons toggle-icon"
              :class="{ 'rotated': !sectionsExpanded.budgetGoals }"
            >expand_more</span>
          </h2>
          <div
            v-show="sectionsExpanded.budgetGoals"
            class="card-content"
          >
            <!-- Budget Goals feature temporarily disabled -->
            <GoalTracker 
              v-if="FEATURES_ENABLED.budgetGoals"
              :current-revenue="budgetStore.totalRevenue"
              :current-spending="budgetStore.totalSpending"
              :initial-goals="budgetStore.budgetGoals"
              :surplus="budgetStore.surplus"
              @update:goals="updateBudgetGoals"
              @goal-status-changed="updateGoalStatus"
              @auto-balance-toggled="toggleAutoBalance"
            />
            
            <!-- Party Budget Comparison Tool -->
            <PartyBudgetSharing v-if="!FEATURES_ENABLED.budgetGoals" />
          </div>
        </section>

        <!-- Budget Results Section -->
        <div
          v-if="fiscalChaos"
          class="budget-chaos-warning"
        >
          <strong>{{ t('simulator.chaosWarning') }}</strong>
        </div>
        <section
          id="budget-results"
          class="simulator-card budget-results-card"
        >
          <h2
            class="card-title"
            @click="toggleSection('budgetResults')"
          >
            <span class="material-icons icon">summarize</span>
            {{ t('simulator.sections.results.title') }}
            <span
              class="material-icons toggle-icon"
              :class="{ 'rotated': !sectionsExpanded.budgetResults }"
            >expand_more</span>
          </h2>
          <div
            v-show="sectionsExpanded.budgetResults"
            class="card-content"
          >
            <BudgetResults 
              :total-revenue="budgetStore.totalRevenue"
              :total-spending="budgetStore.totalSpending"
              :surplus="budgetStore.surplus"
              :auto-balance-active="autoBalanceActive"
              :simple-auto-balance-active="budgetStore.simpleAutoBalanceActive"
              :fiscal-chaos="fiscalChaos"
              @reset-budget="resetBudget"
              @toggle-auto-balance="toggleAutoBalance"
              @toggle-simple-auto-balance="toggleSimpleAutoBalance"
              @save-budget="saveBudget"
              @share-budget="openSocialShareModal"
            />
          </div>
        </section>
        
        <!-- Budget Presets Section -->
        <section
          v-if="FEATURES.PRESETS"
          class="simulator-card preset-panel-container"
        >
          <h2
            class="card-title"
            @click="toggleSection('budgetPresets')"
          >
            <span class="material-icons icon">settings</span>
            {{ t('simulator.sections.presets.title') }}
            <span
              class="material-icons toggle-icon"
              :class="{ 'rotated': !sectionsExpanded.budgetPresets }"
            >expand_more</span>
          </h2>
          <div
            v-show="sectionsExpanded.budgetPresets"
            class="card-content"
          >
            <PresetSelector
              @preset-applied="handlePresetApplied"
              @preset-reset="resetBudget"
            />
          </div>
        </section>

        <!-- Revenue Sources Section -->
        <section
          id="revenue-sources"
          class="simulator-card revenue-card"
        >
          <h2
            class="card-title"
            @click="toggleSection('revenueSources')"
          >
            <span class="material-icons icon">payments</span>
            {{ t('simulator.sections.revenue.title') }}
            <span
              class="material-icons toggle-icon"
              :class="{ 'rotated': !sectionsExpanded.revenueSources }"
            >expand_more</span>
          </h2>
          <div
            v-show="sectionsExpanded.revenueSources"
            class="card-content"
          >
            <RevenueSliders :auto-balance-active="autoBalanceActive" />
          </div>
        </section>

        <!-- Spending Controls Section -->
        <section
          id="spending-controls"
          class="simulator-card spending-card"
        >
          <h2
            class="card-title"
            @click="toggleSection('spendingControls')"
          >
            <span class="material-icons icon">payments</span>
            {{ t('simulator.sections.spending.title') }}
            <span
              class="material-icons toggle-icon"
              :class="{ 'rotated': !sectionsExpanded.spendingControls }"
            >expand_more</span>
          </h2>
          <div
            v-show="sectionsExpanded.spendingControls"
            class="card-content"
          >
            <SpendingControls 
              :main-categories="mainCategories"
              :other-categories-groups="otherCategoriesGroups"
              :sorted-gov-ops-children="sortedGovOpsChildren"
              :spending-factors="spendingFactors"
              :auto-balance-active="autoBalanceActive"
              :expanded-groups="expandedGroups"
              :total-main-categories="budgetStore.mainCategoriesSpending"
              :total-other-categories="budgetStore.otherCategoriesTotal"
              :total-gov-ops="budgetStore.governmentOperationsSpending"
              :total-spending="budgetStore.totalSpending"
              :get-group-children="budgetStore.getGroupChildren"
              @update-spending-factor="updateSpendingFactor"
              @update-group-spending-factor="updateGroupSpendingFactor"
              @toggle-group-expansion="toggleGroupExpansion"
              @reset-gov-ops="resetGovOpsSubcategories"
              @reset-other-categories="resetOtherCategoriesSubcategories"
            />
          </div>
        </section>

        <!-- Charts Panel -->
        <section
          id="budget-analysis"
          class="simulator-card charts-card"
        >
          <h2
            class="card-title"
            @click="toggleSection('budgetAnalysis')"
          >
            <span class="material-icons icon">bar_chart</span>
            {{ t('simulator.sections.analysis.title') }}
            <span
              class="material-icons toggle-icon"
              :class="{ 'rotated': !sectionsExpanded.budgetAnalysis }"
            >expand_more</span>
          </h2>
          <div
            v-show="sectionsExpanded.budgetAnalysis"
            class="card-content"
          >
            <ChartsPanel />
          </div>
        </section>
        
        <!-- Public Sentiment Section -->
        <section
          v-if="FEATURES.SENTIMENT"
          id="public-sentiment"
          class="simulator-card sentiment-card"
        >
          <h2
            class="card-title"
            @click="toggleSection('publicSentiment')"
          >
            <span class="material-icons icon">sentiment_satisfied</span>
            {{ t('simulator.sections.sentiment.title') }}
            <span
              class="material-icons toggle-icon"
              :class="{ 'rotated': !sectionsExpanded.publicSentiment }"
            >expand_more</span>
          </h2>
          <div
            v-show="sectionsExpanded.publicSentiment"
            class="card-content"
          >
            <div class="sentiment-controls-container">
              <SentimentSensitivityControl />
            </div>
            <RadarSentiment />
          </div>
        </section>
      </div>
    </div>
  </div>

  <!-- Social Share Modal -->
  <SocialShareModal
    v-model="showSocialShareModal"
    :budget-surplus="budgetStore.surplus"
    :debt-to-gdp-ratio="budgetStore.debtToGdpRatio"
    :total-revenue="budgetStore.totalRevenue"
    :total-spending="budgetStore.totalSpending"
    :share-url="shareUrl"
    :sentiment-scores="sentimentScores"
    :earned-badges="FEATURES.BADGES ? budgetStore.badges : []"
    :share-title="shareTitle"
    :fiscal-chaos="sentimentScores?.fiscalChaos || false"
    :is-loading="isModalDataLoading"
  />

  <!-- Shared Budget Detail Modal -->
  <SharedBudgetDetailModal
    :model-value="showSharedBudgetModal"
    :budget-data="sharedBudgetData"
    @update:model-value="closeSharedBudget"
    @apply-budget="handleApplySharedBudget"
  />

  <div
    v-if="financeMinisterErrorMessage"
    class="error-message"
  >
    {{ financeMinisterErrorMessage }}
  </div>
  
  <!-- Mobile Dock + Bottom Sheet -->
  <MobileDockBar v-if="isMobile" />
  <MobileBottomSheet v-if="isMobile" />
</template>

<script setup>
import { computed, ref, onMounted, watch, nextTick, defineAsyncComponent, onBeforeUnmount } from 'vue'
import { useI18n } from '@/i18n'
import { useBudgetSimulatorStore } from '@/domains/budget'
import { useUserPreferences } from '@/stores/userPreferences.js'
import { applyUserPrioritiesToBudget, responsesToWeights } from '@/domains/budget/utils/userPriorities.js'
import { useRoute, useRouter } from 'vue-router'

import { computeSentimentScores, getSentimentLabel, getSentimentEmoji } from '@/domains/sentiment/utils/computeSentimentScores'
import MainNavigation from '@/components/MainNavigation.vue'
import logoImage from '@/assets/fiscal-insights-logo.webp'
import OnboardingTour from '@/components/OnboardingTour.vue'
import { FEATURES } from '@/features.js'
import { isEvidenceExplorerAvailable } from '@/domains/evidence/access.js'
import MobileDockBar from '@/components/MobileDockBar.vue'
import MobileBottomSheet from '@/components/MobileBottomSheet.vue'
import PanelHost from '@/domains/budget/components/BudgetPanelHost.vue'
import { useMobileDock } from '@/composables/useMobileDock'

// Lazy load heavy components for better performance
const ChartsPanel = defineAsyncComponent({
  loader: () => import('@/domains/budget/components/BudgetChartsPanel.vue'),
  loadingComponent: { template: '<div class="loading-component">Loading charts...</div>' },
  errorComponent: { template: '<div class="error-component">Failed to load charts</div>' },
  delay: 200,
  timeout: 10000
})

const RadarSentiment = defineAsyncComponent({
  loader: () => import('@/domains/sentiment/components/RadarSentiment.vue'),
  loadingComponent: { template: '<div class="loading-component">Loading sentiment analysis...</div>' },
  errorComponent: { template: '<div class="error-component">Failed to load sentiment analysis</div>' },
  delay: 200,
  timeout: 10000
})

const SocialShareModal = defineAsyncComponent({
  loader: () => import('@/domains/social/components/SocialShareModal.vue'),
  loadingComponent: { template: '<div class="loading-component">Loading share modal...</div>' },
  errorComponent: { template: '<div class="error-component">Failed to load share modal</div>' },
  delay: 200,
  timeout: 10000
})

const BadgeGalleryModal = defineAsyncComponent({
  loader: () => import('@/domains/badges/components/BadgeGalleryModal.vue'),
  loadingComponent: { template: '<div class="loading-component">Loading badge gallery...</div>' },
  errorComponent: { template: '<div class="error-component">Failed to load badge gallery</div>' },
  delay: 200,
  timeout: 10000
})

// Lazy load modal components (only loaded when opened)
const SharedBudgetDetailModal = defineAsyncComponent({
  loader: () => import('@/domains/budget/components/SharedBudgetDetailModal.vue'),
  loadingComponent: { template: '<div class="loading-component">Loading budget details...</div>' },
  errorComponent: { template: '<div class="error-component">Failed to load budget details</div>' },
  delay: 200,
  timeout: 10000
})

// Import lightweight components normally
import CollapsibleSentimentBanner from '@/domains/sentiment/components/CollapsibleSentimentBanner.vue'
import SentimentSensitivityControl from '@/domains/sentiment/components/SentimentSensitivityControl.vue'
import RevenueSliders from '@/domains/budget/components/BudgetRevenueSliders.vue'
import GoalTracker from '@/domains/budget/components/GoalTracker.vue'
import PartyBudgetSharing from '@/domains/social/components/PartyBudgetSharing.vue'
import YearSelector from '@/domains/budget/components/BudgetYearSelector.vue'
import BudgetResults from '@/domains/budget/components/BudgetResults.vue'

// Mobile overlay coordination
const { isMobile } = useMobileDock()
import SpendingControls from '@/domains/budget/components/BudgetSpendingControls.vue'
import PresetSelector from '@/domains/calculator/components/PresetSelector.vue'
import AchievementBadge from '@/domains/badges/components/AchievementBadge.vue'
import BudgetChangesBanner from '@/domains/budget/components/BudgetChangesBanner.vue'
import { setPreset } from '@/presets'

import { parseSharedBudgetParams, applySharedBudgetToStore, sharedBudgetQuery } from '@/domains/budget/utils/sharedBudget.js'
import { educationalPresetFingerprint } from '@/domains/budget/utils/educationalPresets.js'
import { useProjectionPlanStore } from '@/domains/budget/store/projectionPlan.js'
import { handleError } from '@/utils/errorHandler.js'

const route = useRoute();
const evidenceAvailable = computed(() => isEvidenceExplorerAvailable(route.query));
const router = useRouter();
const budgetStore = useBudgetSimulatorStore();
const projectionStore = useProjectionPlanStore();
projectionStore.initialize();
const expandedGroups = ref({
  mainCategories: false,
  otherCategories: false,
  governmentOperations: false
});
const spendingFactors = ref({});
const preferences = useUserPreferences();
const priorityWeights = computed(() => preferences.priorityWeights.value || {});
const hasPriorityWeights = computed(() => preferences.hasPriorityWeights.value);
const showOnboardingTour = computed(() => !route.meta?.isSharedBudget);
const showEditPriorities = computed(() => FEATURES.QUIZ_ONBOARDING && preferences.completedOnboarding.value);
const usePriorityOrdering = computed(() => FEATURES.QUIZ_ONBOARDING && preferences.completedOnboarding.value && hasPriorityWeights.value);
// Fall back to local weight presence if store flag is missing/undefined
const shouldApplyPrefill = computed(() => {
  const hasWeights = Object.keys(priorityWeights.value || {}).length > 0;
  const storeFlag = preferences.shouldApplyPrefill?.value;
  // If storeFlag is undefined/null, rely on weights + completion
  const applyFlag = typeof storeFlag === 'boolean' ? storeFlag : (preferences.completedOnboarding?.value && hasWeights);
  return FEATURES.QUIZ_ONBOARDING && applyFlag;
});
const hasAppliedPrefill = ref(false);
const showQuizToast = ref(false);
const quizToastMessage = ref('');
let quizToastTimer = null;

const clearQuizToast = () => {
  if (quizToastTimer) {
    clearTimeout(quizToastTimer);
    quizToastTimer = null;
  }
  showQuizToast.value = false;
};

const showQuizSummaryToast = (message) => {
  if (!message) {
    return;
  }
  quizToastMessage.value = message;
  showQuizToast.value = true;
  if (quizToastTimer) {
    clearTimeout(quizToastTimer);
  }
  quizToastTimer = setTimeout(() => {
    showQuizToast.value = false;
    quizToastTimer = null;
  }, 6000);
};

const autoBalanceActive = computed(() => budgetStore.autoBalanceActive);
const showBadgeGallery = ref(false); // Controls the badge gallery modal
const badgePanelExpanded = ref(true); // Controls whether the badge panel is expanded or collapsed

// Social share modal state
const showSocialShareModal = ref(false);

const shareUrl = computed(() => {
  const { href } = router.resolve({ name: 'shared-budget', query: sharedBudgetQuery(budgetStore, projectionStore) });
  return new URL(href, window.location.href).href;
});
const shareTitle = computed(() => {
  const surplus = budgetStore.surplus;
  const surplusType = surplus > 0 ? t('simulator.shareTitleSurplus') : t('simulator.shareTitleDeficit');
  return `${t('simulator.shareTitle')} ${surplusType} ${t('simulator.shareTitleAmount')} $${Math.abs(surplus).toFixed(1)}B`;
});

const sentimentScores = computed(() => {
  if (!FEATURES.SENTIMENT) {
    return {
      overall: 3,
      provinces: {},
      sectors: {},
      demographics: {},
      fiscalChaos: false
    };
  }
  // Robust validation for budgetData and revenueMix
  const data = budgetStore.budgetData;
  if (!data || typeof data !== 'object' || !data.revenueMix || typeof data.revenueMix !== 'object') {
    console.error('[FinanceMinisterSimulator] Error: budgetData or revenueMix is missing or malformed.', data);
    alert('Unable to update sentiment scores: The budget data is missing or incomplete.');
    // Return a fallback neutral sentiment structure to prevent runtime errors
    return {
      overall: 3,
      provinces: {},
      sectors: {},
      demographics: {},
      fiscalChaos: false
    };
  }
  return computeSentimentScores(
    data,
    budgetStore.badges,
    budgetStore.activePreset // Pass scenario/preset for correct calculation
  );
});
// Fiscal chaos flag for warnings
const fiscalChaos = computed(() => sentimentScores.value.fiscalChaos);
// Track which groups are selected for sentiment
const selectedGroups = ref({
  provinces: [],
  sectors: [],
  demographics: []
});

// Compute the sentiment score for the selected group, or overall if none
const groupSentimentScore = computed(() => {
  const scores = sentimentScores.value;
  if (selectedGroups.value.provinces.length)
    return scores.provinces[selectedGroups.value.provinces[0]] ?? scores.overall;
  if (selectedGroups.value.sectors.length)
    return scores.sectors[selectedGroups.value.sectors[0]] ?? scores.overall;
  if (selectedGroups.value.demographics.length)
    return scores.demographics[selectedGroups.value.demographics[0]] ?? scores.overall;
  return scores.overall;
});
const groupSentimentLabel = computed(() => getSentimentLabel(groupSentimentScore.value));
const groupSentimentEmoji = computed(() => getSentimentEmoji(groupSentimentScore.value));

const skipOnboardingQuery = computed(() => typeof route.query?.skipOnboarding !== 'undefined');
const getPriorityWeight = (categoryId) => {
  const value = priorityWeights.value?.[categoryId];
  return typeof value === 'number' ? value : null;
};
const getAggregateWeight = (category) => {
  if (!usePriorityOrdering.value) {
    return null;
  }
  const direct = getPriorityWeight(category.id);
  if (direct !== null) {
    return direct;
  }
  if (category.children) {
    const weights = Object.values(category.children)
      .map((child) => getPriorityWeight(child.id))
      .filter((value) => value !== null);
    if (weights.length) {
      return weights.reduce((sum, value) => sum + value, 0) / weights.length;
    }
  }
  return null;
};
const compareByPriority = (a, b) => {
  if (!usePriorityOrdering.value) {
    return 0;
  }
  const weightA = getAggregateWeight(a);
  const weightB = getAggregateWeight(b);
  if (weightA === null && weightB === null) {
    return 0;
  }
  if (weightA === null) {
    return 1;
  }
  if (weightB === null) {
    return -1;
  }
  if (Math.abs(weightB - weightA) > 1e-6) {
    return weightB - weightA;
  }
  const labelA = a.name || String(a.id || '');
  const labelB = b.name || String(b.id || '');
  return labelA.localeCompare(labelB, undefined, { sensitivity: 'base' });
};
const fallbackGovOpsSorter = (a, b) => {
  const aParts = a.id.toString().split('.');
  const bParts = b.id.toString().split('.');
  const aInt = parseInt(aParts[0], 10);
  const bInt = parseInt(bParts[0], 10);
  if (!Number.isNaN(aInt) && !Number.isNaN(bInt) && aInt !== bInt) {
    return aInt - bInt;
  }
  const aDecimal = aParts.length > 1 ? parseInt(aParts[1], 10) : 0;
  const bDecimal = bParts.length > 1 ? parseInt(bParts[1], 10) : 0;
  return aDecimal - bDecimal;
};

function selectYear(year) {
  if (year === budgetStore.currentYear) return;
  if (budgetStore.scenarioIsModified) {
    const confirmed = window.confirm(t(
      'simulator.yearChangeConfirm',
      'Changing the fiscal year will discard the current scenario edits and load that year’s official actuals. Continue?'
    ));
    if (!confirmed) return;
  }
  budgetStore.setCurrentYear(year);
  budgetStore.syncToLocalStorage();
  budgetStore.recalculateTotals();
  initializeLocalValues();
}

const handleEditPriorities = () => {
  if (!FEATURES.QUIZ_ONBOARDING) {
    return;
  }
  const target = encodeURIComponent(route.fullPath || '/simulator');
  router.push({ name: 'budget-onboarding', query: { return: target, edit: '1' } });
};

const mainCategories = computed(() => {
  const categories = Object.values(budgetStore.spendingCategories)
    .filter(category => !category.isGroup);
  if (!usePriorityOrdering.value) {
    return categories;
  }
  return [...categories].sort(compareByPriority);
});

const otherCategoriesGroups = computed(() => {
  const groups = Object.values(budgetStore.spendingCategories)
    .filter(category => category.isGroup && category.id !== 9);
  if (!usePriorityOrdering.value) {
    return groups;
  }
  return [...groups].sort(compareByPriority);
});

const sortedGovOpsChildren = computed(() => {
  const govOps = budgetStore.spendingCategories.governmentOperations;
  if (!govOps || !govOps.children) {
    return [];
  }
  const children = Object.values(govOps.children);
  if (!usePriorityOrdering.value) {
    return [...children].sort(fallbackGovOpsSorter);
  }
  return [...children].sort(compareByPriority);
});

function initializeLocalValues() {
  Object.values(budgetStore.spendingCategories).forEach(category => {
    if (!category.isGroup) {
      spendingFactors.value[category.id] = Math.round((category.adjustmentFactor ?? 1) * 100);
    } else if (category.children) {
      spendingFactors.value[category.id] = Math.round((budgetStore.getGroupFactor(category.id) ?? 1) * 100);
      Object.values(category.children).forEach(child => {
        spendingFactors.value[child.id] = Math.round((child.adjustmentFactor ?? 1) * 100);
      });
    }
  });
  // Ensure Government Operations subcategories are initialized
  const govOps = budgetStore.spendingCategories.governmentOperations;
  if (govOps && govOps.children) {
    Object.values(govOps.children).forEach(child => {
      if (spendingFactors.value[child.id] === undefined) {
        spendingFactors.value[child.id] = 100;
      }
    });
  }
}

function toggleGroupExpansion(groupId) {
  expandedGroups.value[groupId] = !expandedGroups.value[groupId];
}

function updateSpendingFactor(categoryId, value) {
  const factor = value / 100;
  budgetStore.updateSpendingFactor(categoryId, factor);
  if (autoBalanceActive.value) {
    budgetStore.autoBalanceBudget();
  }
  // Also trigger simple auto-balance if active
  if (budgetStore.simpleAutoBalanceActive) {
    budgetStore.autoBalanceBudget();
  }
}

function updateGroupSpendingFactor(groupId, value) {
  const factor = value / 100;
  budgetStore.updateGroupSpendingFactor(groupId, factor);
  if (autoBalanceActive.value) {
    budgetStore.autoBalanceBudget();
  }
  // Also trigger simple auto-balance if active
  if (budgetStore.simpleAutoBalanceActive) {
    budgetStore.autoBalanceBudget();
  }
}

function toggleAutoBalance(isActive) {
  // Update the store's state directly
  budgetStore.toggleAutoBalance(isActive);
  
  console.log('Auto-balance mode:', isActive ? 'enabled' : 'disabled');
}

function toggleSimpleAutoBalance(isActive) {
  // Update the simple auto-balance state
  budgetStore.toggleSimpleAutoBalance(isActive);
  
  console.log('Simple auto-balance mode:', isActive ? 'enabled' : 'disabled');
}

const resetConsentPending = ref(false);
const resetReplaceExisting = ref(false);
const resetConsentFingerprint = ref(null);
const resetConsentStale = ref(false);
const legacyReplacePending = ref(false);
const legacyReplaceConfirmed = ref(false);
const legacyReplaceFingerprint = ref(null);
const legacyReplaceStale = ref(false);

function currentConsentFingerprint() {
  return educationalPresetFingerprint(budgetStore);
}

function consentFingerprintIsCurrent(captured) {
  return Boolean(captured) && captured === currentConsentFingerprint();
}

function beginLegacyReplaceConsent() {
  legacyReplacePending.value = true;
  legacyReplaceConfirmed.value = false;
  legacyReplaceFingerprint.value = currentConsentFingerprint();
  legacyReplaceStale.value = false;
}

function invalidateLegacyReplaceConsent() {
  if (!legacyReplacePending.value) return;
  legacyReplacePending.value = false;
  legacyReplaceConfirmed.value = false;
  legacyReplaceFingerprint.value = null;
  legacyReplaceStale.value = true;
}

function confirmLegacyReplace() {
  if (!legacyReplacePending.value || !legacyReplaceConfirmed.value) return;
  if (!consentFingerprintIsCurrent(legacyReplaceFingerprint.value)) {
    invalidateLegacyReplaceConsent();
    return;
  }
  legacyReplacePending.value = false;
  legacyReplaceConfirmed.value = false;
  legacyReplaceFingerprint.value = null;
  legacyReplaceStale.value = false;
  budgetStore.replaceLegacySave();
  budgetStore.syncToLocalStorage();
}

function cancelLegacyReplace() {
  legacyReplacePending.value = false;
  legacyReplaceConfirmed.value = false;
  legacyReplaceFingerprint.value = null;
  legacyReplaceStale.value = false;
}

function resetNeedsConfirmation() {
  return Boolean(budgetStore.scenarioIsModified || budgetStore.legacySavePreserved);
}

function beginResetConsent() {
  resetConsentPending.value = true;
  resetReplaceExisting.value = false;
  resetConsentFingerprint.value = currentConsentFingerprint();
  resetConsentStale.value = false;
}

function invalidateResetConsent() {
  if (!resetConsentPending.value) return;
  resetConsentPending.value = false;
  resetReplaceExisting.value = false;
  resetConsentFingerprint.value = null;
  resetConsentStale.value = true;
}

async function resetBudget() {
  if (resetNeedsConfirmation()) {
    beginResetConsent();
    await nextTick();
    document.querySelector('.reset-consent')?.scrollIntoView({ block: 'nearest' });
    return;
  }
  applyConfirmedReset();
}

function confirmResetBudget() {
  if (!resetConsentPending.value || !resetReplaceExisting.value) return;
  if (!consentFingerprintIsCurrent(resetConsentFingerprint.value)) {
    invalidateResetConsent();
    return;
  }
  const replaceExisting = resetReplaceExisting.value;
  resetConsentPending.value = false;
  resetReplaceExisting.value = false;
  resetConsentFingerprint.value = null;
  resetConsentStale.value = false;
  applyConfirmedReset({ replaceExisting });
}

function cancelResetBudget() {
  resetConsentPending.value = false;
  resetReplaceExisting.value = false;
  resetConsentFingerprint.value = null;
  resetConsentStale.value = false;
}

function applyConfirmedReset({ replaceExisting = false } = {}) {
  const reset = budgetStore.resetBudget({
    replaceExisting: replaceExisting || !resetNeedsConfirmation(),
  });
  if (!reset) {
    beginResetConsent();
    return;
  }
  resetConsentPending.value = false;
  resetReplaceExisting.value = false;
  resetConsentFingerprint.value = null;
  resetConsentStale.value = false;
  initializeLocalValues();
}

watch(
  () => educationalPresetFingerprint(budgetStore),
  (next) => {
    if (resetConsentPending.value && resetConsentFingerprint.value && next !== resetConsentFingerprint.value) {
      invalidateResetConsent();
    }
    if (legacyReplacePending.value && legacyReplaceFingerprint.value && next !== legacyReplaceFingerprint.value) {
      invalidateLegacyReplaceConsent();
    }
  },
);

function handlePresetApplied(presetKey) {
  if (!FEATURES.PRESETS) return;
  console.log(`%c[PRESET DEBUG] Applying preset: ${presetKey}`, 'background: #9b59b6; color: white; padding: 2px 5px; border-radius: 3px;');
  
  // Set the active preset first
  budgetStore.activePreset = presetKey;
  
  // Apply the preset settings (this call internally recalculates totals and updates badges)
  setPreset(presetKey, budgetStore);
  
  // Update local values to reflect the preset changes
  initializeLocalValues();
  
  console.log('%c[PRESET DEBUG] Final Active Preset:', 'color: teal; font-weight: bold;', budgetStore.activePreset);
  console.log('Badges updated, current badges:', budgetStore.badges.map(b => b.title));
}

function saveBudget() {
  const saved = budgetStore.syncToLocalStorage();
  alert(t(saved ? 'simulator.results.actions.saved' : 'simulator.results.actions.saveFailed'));
}

function updateGoalStatus(statusData) {
  budgetStore.updateGoalStatus(statusData);
}

function updateBudgetGoals(goals) {
  const normalize = (value) => (typeof value === 'number' && !Number.isNaN(value) ? value : null);
  const normalizedRevenue = normalize(goals && goals.targetRevenue);
  const normalizedDeficit = normalize(goals && goals.targetDeficit);

  budgetStore.budgetGoals = {
    ...budgetStore.budgetGoals,
    enabled: typeof (goals && goals.enabled) === 'boolean' ? goals.enabled : budgetStore.budgetGoals.enabled,
    targetRevenue: normalizedRevenue,
    revenueTarget: normalizedRevenue,
    targetDeficit: normalizedDeficit,
    deficitTarget: normalizedDeficit
  };

  if (!budgetStore.budgetGoals.enabled && budgetStore.autoBalanceActive) {
    budgetStore.toggleAutoBalance(false);
  } else if (budgetStore.autoBalanceActive) {
    budgetStore.toggleAutoBalance(true);
  }
}

function resetGovOpsSubcategories() {
  const govOps = budgetStore.spendingCategories.governmentOperations;
  if (govOps && govOps.children) {
    Object.values(govOps.children).forEach(child => {
      spendingFactors.value[child.id] = 100;
      budgetStore.updateSpendingFactor(child.id, 1);
    });
  }
}

function resetOtherCategoriesSubcategories() {
  const otherCategoriesIds = otherCategoriesGroups.value.map(group => group.id);
  
  otherCategoriesIds.forEach(groupId => {
    const children = budgetStore.getGroupChildren(groupId);
    children.forEach(child => {
      budgetStore.updateSpendingFactor(child.id, 1);
    });
  });
}

function toggleBadgePanel() {
  badgePanelExpanded.value = !badgePanelExpanded.value;
}

// Feature flags for enabling/disabling features
const FEATURES_ENABLED = {
  budgetGoals: true, // Set to false to temporarily disable Budget Goals feature
};

// Add refs for loading state and shared budget modal
const isModalDataLoading = ref(false);
const showSharedBudgetModal = ref(false);
const sharedBudgetData = ref(null);
const isSharedBudget = ref(false);
const financeMinisterErrorMessage = ref('');


// Preview first: opening a link must not overwrite a recipient's autosaved budget.
watch(() => route.query, query => {
  const hasBudget = (route.meta.isSharedBudget && ('year' in query || 'v' in query)) || Object.keys(query).some(key =>
    /^(r_|s_|t_)/.test(key) || ['revenue', 'spending', 'surplus', 'debt', 'v', 'vintage', 'detail'].includes(key));
  isSharedBudget.value = hasBudget;
  sharedBudgetData.value = hasBudget ? parseSharedBudgetParams(query) : null;
  showSharedBudgetModal.value = hasBudget;
}, { immediate: true });

const DEBUG_QUIZ_APPLY = true;

const applyPreferencesIfNeeded = async () => {
  if (DEBUG_QUIZ_APPLY) {
    console.debug('[QuizApply] enter', {
      hasAppliedPrefill: hasAppliedPrefill.value,
      shouldApplyPrefill: shouldApplyPrefill.value,
      isSharedRoute: !!route.meta?.isSharedBudget,
      isSharedBudget: isSharedBudget.value,
      skipOnboardingQuery: 'skipOnboarding' in route.query,
    });
  }
  // Recompute weights from raw responses if missing, and mark completed if responses exist
  const weightCount = Object.keys(priorityWeights.value || {}).length;
  const rawCount = Object.keys(preferences.rawResponses?.value || {}).length;
  if (weightCount === 0 && rawCount > 0) {
    try {
      const recomputed = responsesToWeights(preferences.rawResponses.value);
      preferences.setPriorityWeights(recomputed);
      // If user had responses, consider onboarding completed
      preferences.markCompleted?.();
      if (DEBUG_QUIZ_APPLY) {
        console.debug('[QuizApply] recomputed weights from raw responses', {
          rawCount,
          recomputedCount: Object.keys(recomputed || {}).length,
        });
      }
    } catch (err) {
      console.warn('[QuizApply] failed to recompute weights from raw responses', err);
    }
  }
  if (hasAppliedPrefill.value) {
    if (DEBUG_QUIZ_APPLY) console.debug('[QuizApply] skip: already applied this session');
    return;
  }
  if (!shouldApplyPrefill.value) {
    if (DEBUG_QUIZ_APPLY) {
      console.debug('[QuizApply] skip: shouldApplyPrefill is false', {
        completed: preferences.completedOnboarding.value,
        weightCount: Object.keys(priorityWeights.value || {}).length,
        rawResponsesCount: Object.keys(preferences.rawResponses?.value || {}).length,
      });
    }
    return;
  }
  if (route.meta?.isSharedBudget || isSharedBudget.value) {
    if (DEBUG_QUIZ_APPLY) console.debug('[QuizApply] skip: shared budget route');
    return;
  }
  try {
    const presetKey = preferences.recommendedPresetKey.value;
    if (DEBUG_QUIZ_APPLY) {
      console.debug('[QuizApply] applying', {
        presetKey,
        activePreset: budgetStore.activePreset,
        weightCount: Object.keys(priorityWeights.value || {}).length,
        changeHistoryLength: Array.isArray(budgetStore.changeHistory) ? budgetStore.changeHistory.length : null,
      });
    }
    if (FEATURES.PRESETS && presetKey && budgetStore.activePreset !== presetKey) {
      setPreset(presetKey, budgetStore);
    }

    let prioritySummary = null;
    if (hasPriorityWeights.value) {
      const healthcareBefore = budgetStore.spendingCategories?.healthcare?.adjustmentFactor ?? null;
      const educationBefore = budgetStore.spendingCategories?.education?.adjustmentFactor ?? null;
      console.log('[FinanceMinisterSimulator][prefill] Before applyUserPrioritiesToBudget', {
        presetKey,
        activePreset: budgetStore.activePreset,
        healthcareBefore,
        educationBefore,
        priorityWeights: priorityWeights.value,
      });

      prioritySummary = applyUserPrioritiesToBudget(budgetStore, priorityWeights.value, { maxShift: 0.25 });

      const healthcareAfter = budgetStore.spendingCategories?.healthcare?.adjustmentFactor ?? null;
      const educationAfter = budgetStore.spendingCategories?.education?.adjustmentFactor ?? null;
      if (DEBUG_QUIZ_APPLY) {
        console.debug('[QuizApply] after applyUserPrioritiesToBudget', {
          description: prioritySummary?.description,
          increases: prioritySummary?.increases?.map((i) => i.id) || [],
          decreases: prioritySummary?.decreases?.map((i) => i.id) || [],
          revenueChanges: prioritySummary?.revenueChanges?.map((i) => i.id) || [],
          healthcareAfter,
          educationAfter,
          changeHistoryLength: budgetStore.changeHistory?.length ?? 0,
        });
      }
    }

    if (prioritySummary?.description) {
      const { increases, decreases, revenueChanges } = prioritySummary;
      
      let message = '✓ Applied your priorities:\n\n';
      
      if (increases?.length || decreases?.length) {
        message += 'Spending:\n';
        if (increases?.length) {
          message += `  ↑ ${increases.map(a => a.name).join(', ')}\n`;
        }
        if (decreases?.length) {
          message += `  ↓ ${decreases.map(a => a.name).join(', ')}\n`;
        }
      }
      
      if (revenueChanges?.length) {
        message += '\nRevenue:\n';
        revenueChanges.forEach(a => {
          const delta = ((a.newRate - a.oldRate) / a.oldRate) * 100;
          const sign = delta > 0 ? '↑' : '↓';
          message += `  ${sign} ${a.name} ${Math.abs(delta).toFixed(1)}%\n`;
        });
      }
      
      showQuizSummaryToast(message);
    } else if (prioritySummary) {
      clearQuizToast();
    }

    if (DEBUG_QUIZ_APPLY) console.debug('[QuizApply] mark prefill applied');
    preferences.markPrefillApplied();

    budgetStore.recalculateTotals();
    budgetStore.updateBadges();
    budgetStore.triggerSentimentUpdate();

    if ('skipOnboarding' in route.query) {
      const newQuery = { ...route.query };
      delete newQuery.skipOnboarding;
      router.replace({ query: newQuery });
    }
  } catch (error) {
    console.error('[FinanceMinisterSimulator] Failed to apply onboarding preferences', error);
  } finally {
    hasAppliedPrefill.value = true;
  }
};

// Call this on mount if on a shared budget route

// These functions are no longer needed with the new shared budget utility
// but we'll keep them commented in case they're needed in the future
/* 
// Function to get badge icon by name
const getBadgeIconByName = (name) => {
  // Find the badge in the badge config by name
  const badge = budgetStore.badges.find(b => b.name === name);
  return badge?.icon || '🏆';
};

// Function to get badge explanation by name
const getBadgeExplanationByName = (name) => {
  // Find the badge in the badge config by name
  const badge = budgetStore.badges.find(b => b.name === name);
  return badge?.explanation || 'Achievement earned through your budget choices';
};
*/

// No longer needed, logic replaced by sharedBudget.js utility

const handleApplySharedBudget = () => {
  if (!sharedBudgetData.value) return;
  if (budgetStore.legacySavePreserved) {
    const confirmed = window.confirm(t(
      'simulator.sharedBudgetLegacyConfirm',
      'Applying this shared budget will replace the saved budget from the previous simulator model. Continue?'
    ));
    if (!confirmed) return;
  }
  applySharedBudgetToStore(sharedBudgetData.value, budgetStore, projectionStore);
  closeSharedBudget();
};

// Both Apply and Cancel close the preview. Drop the share parameters so a
// subsequent panel change or reload cannot reopen a dismissed link.
const closeSharedBudget = () => {
  showSharedBudgetModal.value = false;
  router.replace({ query: { panel: route.query.panel } });
};

// Improved function to ensure budget data is loaded before showing the social share modal
async function openSocialShareModal() {
  try {
    // Set loading state
    isModalDataLoading.value = true;
    
    // Force a recalculation of budget totals to ensure fresh data
    budgetStore.recalculateTotals();
    
    // Update badges to ensure we have the latest earned badges
    budgetStore.updateBadges();
    
    // Ensure sentiment scores are updated
    budgetStore.triggerSentimentUpdate();
    
    await nextTick();
    showSocialShareModal.value = true;
  } catch (error) {
    handleError(error, (msg) => financeMinisterErrorMessage.value = msg);
  } finally {
    // Clear loading state whether successful or not
    isModalDataLoading.value = false;
  }
}

watch(shouldApplyPrefill, async (next) => {
  if (next) {
    hasAppliedPrefill.value = false;
    await applyPreferencesIfNeeded();
    initializeLocalValues();
  }
});

onMounted(async () => {
  await applyPreferencesIfNeeded();
  initializeLocalValues();
});

watch(() => route.query.skipOnboarding, async () => {
  if (!skipOnboardingQuery.value && shouldApplyPrefill.value) {
    hasAppliedPrefill.value = false;
    await applyPreferencesIfNeeded();
    initializeLocalValues();
  }
});

onBeforeUnmount(() => {
  clearQuizToast();
  preferences.markIncomplete();
});

watch(() => budgetStore.spendingCategories, () => {
  initializeLocalValues();
}, { deep: true });


const logoUrl = logoImage

// Update scrollToSection function with better handling
function scrollToSection(sectionId) {
  // Use nextTick to ensure DOM is updated
  nextTick(() => {
    const element = document.getElementById(sectionId);
    if (element) {
      // Add a small offset to account for any fixed headers
      const offset = 80; // Adjust this value based on your header height
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  });
}

// Add sections expanded state
const sectionsExpanded = ref({
  budgetGoals: true,
  budgetResults: true,
  budgetPresets: true,
  revenueSources: true,
  spendingControls: true,
  budgetAnalysis: true,
  publicSentiment: true
});

// Add toggle function
const toggleSection = (section) => {
  sectionsExpanded.value[section] = !sectionsExpanded.value[section];
};

// Add expandAllSections and collapseAllSections functions
const expandAllSections = () => {
  Object.keys(sectionsExpanded.value).forEach(section => sectionsExpanded.value[section] = true);
};

const collapseAllSections = () => {
  Object.keys(sectionsExpanded.value).forEach(section => sectionsExpanded.value[section] = false);
};

const { t, locale, locales, setLocale } = useI18n()
const handleLocaleChange = (event) => {
  setLocale(event.target.value)
}

function skipToSimulator(event) {
  event.preventDefault()
  const main = document.getElementById('simulator-main')
  if (!main) return
  main.focus()
  main.scrollIntoView({ block: 'start' })
}

function openGoalsPanel() {
  router.replace({ query: { ...router.currentRoute.value.query, panel: 'goals' } }).catch(() => {})
}

function panelLink(panel) {
  return { path: route.path, query: { ...route.query, panel } }
}

</script>

<style scoped>
/* 1. Modern Typography */
/* Quiz Toast */
  .quiz-toast {
    position: fixed;
    top: 96px;
    right: clamp(16px, 3vw, 40px);
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.75rem 1.1rem;
    border-radius: 999px;
    background: rgba(37, 99, 235, 0.95);
    color: #fff;
    box-shadow: 0 12px 24px rgba(37, 99, 235, 0.25);
    z-index: 70;
  }

  .quiz-toast .material-icons {
    font-size: 1.25rem;
  }

  .quiz-toast-message {
    font-weight: 600;
    font-size: 0.95rem;
  }

  .quiz-toast-enter-active,
  .quiz-toast-leave-active {
    transition: opacity 0.3s ease, transform 0.3s ease;
  }

  .quiz-toast-enter-from,
  .quiz-toast-leave-to {
    opacity: 0;
    transform: translateY(-8px);
  }

  .simulator-header {
    gap: 1.25rem;
    flex-wrap: wrap;
  }

  .header-controls {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .edit-priorities-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    background: rgba(37, 99, 235, 0.12);
    border: 1px solid rgba(37, 99, 235, 0.35);
    color: #1d4ed8;
    border-radius: 999px;
    padding: 0.45rem 1.2rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
  }

  .edit-priorities-btn:hover,
  .edit-priorities-btn:focus-visible {
    background: rgba(37, 99, 235, 0.2);
    border-color: rgba(37, 99, 235, 0.55);
  }

  .language-switch {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .language-label {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--fg);
  }

  .language-select {
    font-weight: 500;
  }

.finance-minister-simulator, .simulator-card, .sentiment-card {
  font-family: var(--fi-font-ui);
  color: var(--fg);
}
.main-title {
  font-family: var(--fi-font-editorial);
  font-weight: 400;
  letter-spacing: -0.015em;
  color: var(--fg);
  margin-bottom: 0.5rem;
}
.card-title {
  font-family: var(--fi-font-ui);
  font-weight: 600;
  letter-spacing: 0;
  color: var(--fg);
  margin-bottom: 0.5rem;
}
.card-title {
  font-size: var(--fi-text-xl);
  display: flex;
  align-items: center;
  gap: 10px;
  border-left: 3px solid var(--accent);
  padding: 12px 16px;
  cursor: pointer;
  user-select: none;
  transition: all 0.3s ease;
  margin-bottom: 1rem;
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  font-weight: 600;
  color: var(--fg);
}

.card-title:hover {
  background: var(--surface);
  box-shadow: var(--shadow);
}

/* Disable hover effects on touch devices to prevent interference */
@media (hover: none) and (pointer: coarse) {
  .card-title:hover {
    transform: none;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
}

.card-title .icon {
  color: var(--accent);
  font-size: 1.5rem;
}

.card-title .toggle-icon {
  margin-left: auto;
  transition: transform 0.3s ease;
  color: var(--accent);
  font-size: 1.2rem;
}

.card-title .toggle-icon.rotated {
  transform: rotate(-90deg);
}

.card-content {
  transition: all 0.3s ease;
  overflow: hidden;
}

/* Smooth collapse/expand animation */
.card-content[v-show="false"] {
  max-height: 0;
  opacity: 0;
  margin-top: 0;
  margin-bottom: 0;
  padding-top: 0;
  padding-bottom: 0;
}

.card-content[v-show="true"] {
  max-height: 2000px;
  opacity: 1;
  margin-top: 1rem;
  margin-bottom: 1rem;
}

/* 2. Glassmorphism Cards */
.simulator-card, .sentiment-card {
  background: var(--fi-surface) !important;
  border-radius: var(--fi-radius);
  border: 1px solid var(--fi-stone);
  box-shadow: none;
  overflow: visible;
  padding: 1.5rem 1.25rem;
  margin-bottom: 1.5rem;
  transition: none;
}
.simulator-card:hover, .sentiment-card:hover {
  box-shadow: none;
}

/* Disable hover transforms on touch devices */
@media (hover: none) and (pointer: coarse) {
  .simulator-card:hover, .sentiment-card:hover {
    transform: none;
    box-shadow: none;
  }
}

/* 3. Modern Buttons */
.button, button, .view-all-badges-btn, .toggle-badge-panel-btn {
  background: var(--surface);
  color: var(--fg);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.6rem 1.1rem;
  font-weight: 600;
  font-size: 0.95rem;
  box-shadow: var(--shadow-sm);
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}
.button:hover, button:hover, .view-all-badges-btn:hover, .toggle-badge-panel-btn:hover {
  background: rgba(34, 211, 238, 0.12);
  color: var(--fg);
  box-shadow: var(--shadow);
}
/* Emphasize key CTA */
.view-all-badges-btn {
  background: var(--accent);
  border-color: transparent;
  color: #001018;
}
.view-all-badges-btn:hover {
  box-shadow: var(--shadow);
}

/* 4. Sticky/Floating Sub-Navigation */
.sub-navigation {
  position: sticky;
  top: 0.5rem;
  z-index: 10;
  background: var(--surface-muted);
  border-bottom: 1px solid var(--border);
  padding: 0.5rem 1rem;
  margin-bottom: 1.5rem;
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}
.sub-nav-link {
  color: var(--fg);
  font-weight: 600;
  padding: 0.5rem 1.2rem;
  border-radius: 6px;
  transition: background 0.2s, color 0.2s, transform 0.2s;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-size: 1rem;
}
.sub-nav-link:hover {
  background: rgba(34, 211, 238, 0.12);
  color: var(--fg);
}

/* 5. Modern Inputs & Sliders */
input[type="range"], .slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 6px;
  background: var(--fi-stone);
  border-radius: 6px;
  outline: none;
  margin: 0.5rem 0;
}
input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--fi-midnight);
  box-shadow: none;
  cursor: pointer;
}
input[type="range"]:focus::-webkit-slider-thumb {
  background: var(--fi-bronze);
}
input[type="range"]::-moz-range-thumb {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--fi-midnight);
  box-shadow: none;
  cursor: pointer;
}
input[type="range"]:focus::-moz-range-thumb {
  background: var(--fi-bronze);
}
input[type="range"]::-ms-thumb {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--fi-midnight);
  box-shadow: none;
  cursor: pointer;
}
input[type="range"]:focus::-ms-thumb {
  background: var(--fi-bronze);
}
input[type="range"]:focus {
  outline: none;
}

input:not(.fi-input):not(.fi-check-input):not(.fi-slider),
select:not(.fi-select),
textarea:not(.fi-textarea) {
  border-radius: 8px;
  border: 1.5px solid #e0e7ef;
  padding: 0.7rem 1rem;
  font-size: 1rem;
  margin-bottom: 1rem;
  background: var(--fi-surface-strong);
  transition: border 0.2s, box-shadow 0.2s;
}
input:not(.fi-input):not(.fi-check-input):not(.fi-slider):focus,
select:not(.fi-select):focus,
textarea:not(.fi-textarea):focus {
  border: 1.5px solid #3498db;
  box-shadow: 0 2px 8px rgba(52, 152, 219, 0.12);
  outline: none;
}

/* 6. Section Spacing & Animations */
.simulator-card, .sentiment-card {
  animation: none;
}
@keyframes fadeInUp {
  0% { opacity: 0; transform: translateY(30px); }
  100% { opacity: 1; transform: translateY(0); }
}

/* 7. Responsive Design */
@media (max-width: 900px) {
  .simulator-card, .sentiment-card {
    padding: 1.2rem 0.7rem;
    margin-bottom: 1.2rem;
  }
  .main-title {
    font-size: var(--fi-text-2xl);
  }
  .card-title {
    font-size: var(--fi-text-lg);
  }
  .sub-navigation {
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.5rem;
  }
}

@media (max-width: 768px) {
  .finance-minister-simulator {
    /* Remove the problematic scaling that interferes with touch events */
    padding: 1rem;
    width: 100%;
    margin: 0;
  }
  
  .sub-navigation {
    gap: 8px;
    padding: 8px;
  }
  
  .sub-nav-link {
    font-size: 0.8rem;
    padding: 6px 12px;
  }
  
  .section-controls {
    margin-left: 0;
    margin-top: 8px;
    width: 100%;
    justify-content: center;
  }
  
  .section-control-btn {
    font-size: 0.75rem;
    padding: 5px 10px;
  }
  
  .card-title {
    font-size: 1.1rem;
    padding: 10px 12px;
    margin-bottom: 0.75rem;
    /* Ensure proper touch targets */
    min-height: 44px;
    touch-action: manipulation;
    -webkit-tap-highlight-color: rgba(0, 0, 0, 0.1);
  }
  
  .card-title .icon {
    font-size: 1.3rem;
  }
  
  .card-title .toggle-icon {
    font-size: 1.1rem;
  }
  
  /* Optimize transitions for mobile */
  .card-content {
    transition: all 0.2s ease; /* Faster transition on mobile */
  }
  
  /* Reduce animation complexity on mobile */
  .simulator-card, .sentiment-card {
    animation: none; /* Remove complex animations on mobile */
    transform: none; /* Remove transforms that could interfere */
  }
}

@media (max-width: 600px) {
  .simulator-card, .sentiment-card {
    padding: 0.7rem 0.3rem;
    margin-bottom: 0.7rem;
  }
  .main-title {
    font-size: var(--fi-text-xl);
  }
  .card-title {
    font-size: var(--fi-text-lg);
  }
}

.finance-minister-simulator,
.simulator-grid,
.main-container {
  background: transparent !important;
}

.simulator-grid > * {
  background: var(--fi-surface) !important;
}

.finance-minister-simulator .calculator-container,
.finance-minister-simulator .result-box,
.finance-minister-simulator .calculator-section,
.finance-minister-simulator .faq-section,
.finance-minister-simulator .budget-categories-section,
.finance-minister-simulator .resources-section,
.finance-minister-simulator .year-selector-container {
  background: var(--fi-surface) !important;
}

.finance-minister-simulator {
  background: var(--fi-ivory);
  position: relative;
  z-index: 1;
  padding: 1rem;
  min-height: 100vh;
  transition: padding-left 0.3s ease;
}

/* Use a class instead of :has() selector for better browser compatibility */
.finance-minister-simulator.panel-collapsed {
  padding-left: 220px; /* Adjust padding when badge panel is collapsed */
}

.main-container {
  max-width: 1200px;
  margin: 0 auto;
  padding-top: 10px;
  box-sizing: border-box;
  width: 100%;
  /* Remove scaling to prevent click hitbox issues */
  transform: none;
  transform-origin: initial;
}

.main-title {
  background: var(--fi-surface);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  padding: 0.7rem 2rem;
  box-shadow: none;
  color: #222;
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-3xl);
  font-weight: 400;
  text-align: center;
  margin-bottom: 1rem;
  margin-top: 0.5rem;
  display: block;
  margin-left: auto;
  margin-right: auto;
}

.simulator-grid {
  display: grid;
  grid-template-columns: 1fr 1.6fr;
  grid-template-rows: auto auto auto auto;
  gap: 1.5rem;
}

.simulator-card,
.sentiment-card {
  background: var(--fi-surface);
  border-radius: 0.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.goals-card {
  grid-column: 1;
  grid-row: 1;
}

.results-card {
  grid-column: 1;
  grid-row: 2;
}

/* Budget Presets Panel */
.preset-panel-container {
  grid-column: 1;
  grid-row: 3;
}

.revenue-card {
  grid-column: 1;
  grid-row: 4;
}

.spending-card {
  grid-column: 2;
  grid-row: 1 / span 4;
  min-height: 1200px;
  display: flex;
  flex-direction: column;
}

.charts-card {
  grid-column: 1;
  grid-row: 5;
}

.sentiment-card {
  background-color: white;
  border-radius: 0.5rem;
  box-shadow: 
    0 10px 20px rgba(0, 0, 0, 0.19),
    0 6px 6px rgba(0, 0, 0, 0.23);
  overflow: hidden;
  transition: box-shadow 0.3s ease, transform 0.3s ease;
  display: flex;
  flex-direction: column;
}

.sentiment-card:hover {
  transform: translateY(-5px);
  box-shadow: 
    0 15px 30px rgba(0, 0, 0, 0.25),
    0 10px 10px rgba(0, 0, 0, 0.22);
}

.sentiment-card .card-title {
  display: flex;
  align-items: center;
  padding: 1.25rem 1.5rem 1rem 1.5rem;
  background-color: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
  font-size: 1.25rem;
  font-weight: 600;
  color: #2d3748;
  transition: color 0.3s ease;
  position: relative;
  z-index: 2;
  margin-top: 0;
  margin-bottom: 0.5rem;
  border-top-left-radius: 0.5rem;
  border-top-right-radius: 0.5rem;
  box-shadow: none;
}

.sentiment-card .card-title .icon {
  margin-right: 0.75rem;
  font-size: 1.5rem;
  color: #4263eb;
}

.sentiment-card .card-content {
  padding: 1rem;
  transform: translateZ(10px);
  transition: transform 0.3s ease;
  flex-grow: 1;
  position: relative;
  z-index: 0;
}

/* Touch Device Optimizations */
@media (hover: none) {
  .sentiment-card:hover {
    transform: none;
    box-shadow: 
      0 10px 20px rgba(0, 0, 0, 0.19),
      0 6px 6px rgba(0, 0, 0, 0.23);
  }
  .sentiment-card:active {
    transform: translateY(-2px) translateZ(10px) rotateX(1deg);
    box-shadow: 
      0 12px 24px rgba(0, 0, 0, 0.2),
      0 8px 8px rgba(0, 0, 0, 0.15);
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .sentiment-card,
  .sentiment-card .card-title,
  .sentiment-card .card-content {
    transition: none;
    transform: none !important;
  }
}

.card-title, .card-content, .simulator-card, .sentiment-controls-container, .summary-card {
  word-break: break-word;
  white-space: normal;
}
@media (max-width: 600px) {
  .card-title, .card-content, .summary-card, .main-category-header, .other-category-header, .subcategory-header, .gov-ops-header, .tax-expenditure-header, .tile-title, .tile-amount, .slider-labels {
    writing-mode: initial !important;
    text-orientation: initial !important;
    transform: none !important;
    display: block !important;
    white-space: normal !important;
    word-break: break-word !important;
  }
  .simulator-card, .sentiment-controls-container {
    padding: 0.5rem 0.5rem;
  }
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
  padding: 16px;
  margin: 0;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  transition: background-color 0.2s ease;
}

.card-title:hover {
  background-color: rgba(0, 0, 0, 0.02);
}

.toggle-icon {
  margin-left: auto;
  transition: transform 0.3s ease;
}

.toggle-icon.rotated {
  transform: rotate(-90deg);
}

.card-content {
  padding: 16px;
  transition: all 0.3s ease;
}

@media (max-width: 1024px) {
  .finance-minister-simulator {
    padding: 1rem;
  }
  /* Reserve space for MobileDockBar/BottomSheet so content isn't obscured */
  .finance-minister-simulator,
  .finance-minister-simulator.panel-collapsed {
    padding-bottom: calc(env(safe-area-inset-bottom) + 72px);
  }
  
  .simulator-grid {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
  }
  
  .simulator-card {
    width: 100%;
    max-width: 800px;
    margin: 0 auto 1.5rem auto;
    box-sizing: border-box;
    padding: 1.5rem;
  }
  
  .spending-card {
    min-height: auto;
    height: fit-content;
    margin-bottom: 1.5rem;
  }
  
  .card-title {
    font-size: 1.2rem;
    padding: 1.25rem;
    margin-bottom: 1rem;
  }
  
  .card-content {
    padding: 1.25rem;
  }
  
  .fixed-badge-container {
    position: relative;
    width: 100%;
    max-width: 800px;
    margin: 0 auto 1.5rem auto;
    border-radius: 12px;
    padding: 1rem;
  }
  
  .finance-minister-simulator.panel-collapsed {
    padding: 1.5rem;
  }
  
  .main-container {
    padding: 1.5rem;
  }
  
  .main-title {
    font-size: var(--fi-text-3xl);
    margin-bottom: 1.5rem;
  }
  
  .description {
    margin: 1.5rem auto;
    padding: 1.25rem;
  }
}

@media (max-width: 576px) {
  .simulator-grid {
    gap: 1.25rem;
  }
  
  .simulator-card {
    max-width: 100%;
    padding: 1.25rem;
    margin-bottom: 1.25rem;
  }
  
  .card-title {
    font-size: 1.1rem;
    padding: 1rem;
  }
  
  .card-content {
    padding: 1rem;
  }
  
  .main-container {
    padding: 1.25rem;
  }
  
  .main-title {
    font-size: var(--fi-text-2xl);
    padding: 0 1rem;
    margin-bottom: 1.25rem;
  }
  
  .fixed-badge-container {
    max-width: 100%;
    padding: 0.75rem;
    margin-bottom: 1.25rem;
  }
  
  .description {
    padding: 1rem;
    margin: 1.25rem auto;
  }
  
  /* Prevent vertical stretching of content */
  .card-content {
    min-height: auto;
    height: fit-content;
  }
  
  @media (max-width: 360px) {
    .main-container {
      padding: 0.25rem;
    }
  }

  /* Maintain aspect ratios for charts and visual elements */
  .charts-card,
  .sentiment-card {
    aspect-ratio: auto;
    height: fit-content;
    margin-bottom: 1.25rem;
  }
}

.description {
  background: var(--fi-surface);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  padding: 1rem 1.5rem;
  box-shadow: none;
  margin: 1rem auto 1.5rem;
  max-width: 800px;
  color: #222;
  font-size: clamp(0.9rem, 0.5vw + 0.85rem, 1rem);
}

.description .disclaimer {
  display: inline-block;
  margin-top: 0.35rem;
  font-size: 0.78em;
  line-height: 1.15;
  color: #666;
}

/* Extra-tight layout on very small screens */
@media (max-width: 480px) {
  .simulator-grid { gap: 0.9rem; }
  .simulator-card, .sentiment-card { padding: 0.6rem 0.5rem; margin-bottom: 0.75rem; }
  .card-title { padding: 0.75rem 0.9rem; margin-bottom: 0.6rem; }
  .sub-navigation { gap: 6px; padding: 6px; }
  .sub-nav-link { font-size: 0.78rem; padding: 5px 10px; }
  .section-control-btn { font-size: 0.7rem; padding: 4px 8px; }
  .badges-title { font-size: clamp(0.95rem, 0.6rem + 1vw, 1.05rem); }
}

.main-navigation {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin: 0;
}

.logo-container {
  text-align: center;
  margin-bottom: 15px;
}

.site-logo {
  max-width: 180px;
  height: auto;
  transition: transform 0.3s ease;
}

.site-logo:hover {
  transform: scale(1.05);
}

.legacy-state-notice {
  margin: 0.75rem 1rem;
  padding: 0.75rem 1rem;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  color: #2d3748;
}

.legacy-state-notice p {
  margin: 0 0 0.5rem;
}

.legacy-replace-button {
  border: 1px solid #cbd5e0;
  background: #fff;
  color: #2d3748;
  border-radius: 6px;
  padding: 0.35rem 0.7rem;
  cursor: pointer;
}

.consent-stale {
  margin: 0.75rem 0;
  color: #9b2c2c;
}

.reset-consent,
.legacy-replace-consent {
  display: grid;
  gap: 0.6rem;
}

.reset-consent .note {
  margin: 0;
}

.reset-consent .consent-toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.reset-consent-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.reset-consent-actions button:disabled {
  cursor: not-allowed;
}

/* Sub Navigation Styles */
.sub-navigation {
  display: flex;
  justify-content: center;
  gap: 15px;
  margin: 15px 0;
  padding: 10px;
  background-color: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;
  flex-wrap: wrap;
  align-items: center;
}

.sub-nav-link {
  color: #3498db;
  text-decoration: none;
  font-weight: 500;
  padding: 8px 16px;
  border-radius: 4px;
  transition: all 0.2s ease;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer; /* Add cursor pointer to show it's clickable */
}

.sub-nav-link:hover {
  background-color: #3498db;
  color: white;
}

.sub-nav-link .material-icons {
  font-size: 1.1rem;
}

.section-controls {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.section-control-btn {
  background: var(--fi-ivory);
  color: var(--fi-midnight);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  padding: 8px 12px;
  min-height: 44px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  box-shadow: none;
}

.section-control-btn:hover {
  background: var(--fi-stone);
  transform: none;
  box-shadow: none;
}

.section-control-btn .material-icons {
  font-size: 1rem;
}

@media (max-width: 768px) {
  .quiz-toast {
    top: 72px;
    right: 16px;
    left: 16px;
    justify-content: center;
    text-align: center;
  }

  .header-controls {
    width: 100%;
    flex-direction: column-reverse;
    align-items: stretch;
    gap: 0.75rem;
  }

  .edit-priorities-btn {
    width: 100%;
    justify-content: center;
  }

  .language-switch {
    margin-left: 0;
    margin-top: 0.75rem;
    width: 100%;
    justify-content: flex-end;
  }

  .language-label {
    font-size: 0.8rem;
  }

  .language-select {
    font-size: 0.8rem;
  }

  .sub-navigation {
    gap: 8px;
    padding: 8px;
  }
  
  .sub-nav-link {
    font-size: 0.8rem;
    padding: 6px 12px;
  }
  
  .section-controls {
    margin-left: 0;
    margin-top: 8px;
    width: 100%;
    justify-content: center;
  }
  
  .section-control-btn {
    font-size: 0.75rem;
    padding: 5px 10px;
  }
}

/* Add solid background to 'Your Achievements' title */
.badges-title {
  background: var(--fi-surface);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  padding: 0.4rem 1rem;
  box-shadow: none;
  color: #27ae60;
  font-weight: 600;
  font-size: 1.1rem;
}

/* Improved badge panel and no-badges-message styling */
.fixed-badge-container {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  min-width: 220px;
  max-width: 300px;
  background: var(--fi-surface);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  box-shadow: none;
  padding-bottom: 1rem;
}
.no-badges-message {
  margin: 0.75rem 1rem 0.5rem 1rem;
  background: var(--fi-surface);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  padding: 0.7rem 1.2rem;
  box-shadow: none;
  color: #718096;
  font-style: italic;
  text-align: center;
  width: auto;
  max-width: 95%;
  align-self: center;
}

/* Loading and Error States for Lazy Components */
.loading-component {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  color: #3498db;
  font-weight: 500;
  background: var(--fi-surface);
  border-radius: 8px;
  /* Avoid backdrop-filter to preserve text AA */
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  .simulator-card,
  .sentiment-card,
  .loading-component {
    animation: none;
    transition: none;
  }
}

.loading-component::before {
  content: "⏳";
  margin-right: 0.5rem;
  font-size: 1.2em;
}

.error-component {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  color: #e74c3c;
  font-weight: 500;
  background: rgba(255, 240, 240, 0.9);
  border: 1px solid #e74c3c;
  border-radius: 8px;
  /* Avoid backdrop-filter to preserve text AA */
}

.error-component::before {
  content: "⚠️";
  margin-right: 0.5rem;
  font-size: 1.2em;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}
</style>








