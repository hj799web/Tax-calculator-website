<template>
  <section
    class="simulator-card spending-card w-full"
    style="min-height: 1440px; display: flex; flex-direction: column;"
    @focusout="debouncedUpdateCategory.flush()"
  >
    <!-- Add loading indicator -->
    <LoadingIndicator 
      :show="isUpdating" 
      :message="i18nText('simulator.controls.spending.updating', 'Updating budget calculations...')"
      size="medium"
      variant="overlay"
    />
    
    <div
      class="card-content w-full"
      style="flex-grow: 1;"
    >
      <div
        class="w-full overflow-y-auto pr-2"
        style="height: 100%;"
      >
        <!-- Main Categories Group -->
        <CategoryGroup
          :title="i18nText('simulator.controls.spending.groupTitle.main', 'Major transfers to persons')"
          :total-amount="totalMainCategories"
          :expanded="expandedGroups.mainCategories"
          group-id="mainCategories"
          @toggle="toggleGroup"
        >
          <div class="main-categories-info">
            <p>{{ i18nText('simulator.controls.spending.mainIntro', 'Major transfers to persons start at 100% of the selected year’s official actual. Relative adjustments scale those amounts. Historical recoveries stay fixed.') }}</p>
          </div>
          <div class="main-categories-grid">
            <div
              v-for="category in mainCategoriesList"
              :key="category.id"
              class="main-category-item"
            >
              <div class="main-category-header">
                <h4>{{ localizedName(category.id, 'spending', category.name) }}</h4>
                <div class="main-category-base">
                  {{ i18nText('simulator.controls.common.base', 'Base:') }} ${{ formatAmount(category.baseAmount) }}B
                  <CategoryInfo
                    :name="localizedName(category.id, 'spending', category.name)"
                    :description="localizedDescription(category.id, 'spending', category.description || '')"
                    :base-amount="category.baseAmount"
                    :current-setting="validSpendingFactors[category.id]"
                    @show-tooltip="showTooltip"
                    @hide-tooltip="hideTooltip"
                  />
                </div>
              </div>
              <div class="main-category-content">
                <div class="main-category-controls">
                  <PercentageInput
                    v-if="category.adjustable !== false"
                    :id="`spending-${category.id}`"
                    :label="localizedName(category.id, 'spending', category.name)"
                    :model-value="validSpendingFactors[category.id]"
                    :disabled="autoBalanceActive"
                    :base-amount="Math.abs(category.baseAmount)"
                    class="main-category-percentage-input"
                    @update:model-value="updateCategoryAdjustment(category.id, $event)"
                  />
                  <p
                    v-else
                    class="fixed-spending-note"
                  >
                    {{ i18nText('simulator.controls.spending.fixedHistorical', 'Fixed historical amount') }}
                  </p>
                  <button
                    v-if="category.adjustable !== false"
                    class="reset-button fi-button fi-button--outline" 
                    :title="i18nText('simulator.controls.common.resetTooltip', 'Reset to baseline')"
                    @click="updateCategoryAdjustment(category.id, 100)"
                  >
                    {{ i18nText('simulator.controls.common.reset', 'Reset') }}
                  </button>
                </div>
                <div class="main-category-impact">
                  <div class="impact-label">
                    {{ i18nText('simulator.controls.common.current', 'Current:') }}
                  </div>
                  <div
                    class="impact-value"
                    :class="validSpendingFactors[category.id] > 100 ? 'text-green-600' : validSpendingFactors[category.id] < 100 ? 'text-red-600' : 'text-gray-600'"
                  >
                    ${{ formatAmount(category.adjustable === false ? category.baseAmount : category.baseAmount * validSpendingFactors[category.id] / 100) }}B
                    ({{ validSpendingFactors[category.id] > 100 ? '+' : '' }}{{ (validSpendingFactors[category.id] - 100).toFixed(0) }}%)
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CategoryGroup>

        <!-- Other Categories Group -->
        <CategoryGroup
          :title="i18nText('simulator.controls.spending.groupTitle.other', 'Other consolidated expenses')"
          :total-amount="totalOtherCategories"
          :expanded="expandedGroups.otherCategories"
          group-id="otherCategories"
          @toggle="toggleGroup"
        >
          <div
            v-if="expandedGroups.otherCategories"
            class="w-full"
          >
            <div class="other-categories-info">
              <p>{{ i18nText('simulator.controls.spending.otherIntro', 'These groups follow the Fiscal Reference Tables. Adjustable lines use a relative factor. Signed historical offsets stay fixed.') }}</p>
              <p>{{ i18nText('simulator.controls.spending.programIntro', 'Direct program lines show other program expenses for each portfolio. They are not the portfolio’s total historical spending. Canada Health Transfer is listed separately with transfers to governments.') }}</p>
              <p class="source-caption">
                {{ i18nText('simulator.controls.spending.programSource', 'Sources: Finance Canada Fiscal Reference Tables, November 2026, and Public Accounts of Canada Volume I.') }}
                <a
                  href="https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026.html"
                  target="_blank"
                  rel="noopener noreferrer"
                >{{ i18nText('simulator.controls.spending.frtLink', 'Fiscal Reference Tables') }}</a>
                ·
                <a
                  href="https://www.tpsgc-pwgsc.gc.ca/recgen/cpc-pac/2026/index-eng.html"
                  target="_blank"
                  rel="noopener noreferrer"
                >{{ i18nText('simulator.controls.spending.publicAccountsLink', 'Public Accounts of Canada') }}</a>
              </p>
            </div>
            <div class="other-categories-grid">
              <div
                v-for="group in otherCategoriesGroups"
                :key="group.id"
                class="other-category-item"
              >
                <div class="other-category-header">
                  <h4>{{ localizedName(group.id, 'spending', group.name) }}</h4>
                  <div class="other-category-base">
                    {{ i18nText('simulator.controls.common.base', 'Base:') }} ${{ formatAmount(group.baseAmount) }}B
                    <CategoryInfo
                      :name="localizedName(group.id, 'spending', group.name)"
                      :description="localizedDescription(group.id, 'spending', group.description || '')"
                      :base-amount="group.baseAmount"
                      :current-setting="validSpendingFactors[group.id]"
                      @show-tooltip="showTooltip"
                      @hide-tooltip="hideTooltip"
                    />
                  </div>
                </div>
                <div class="other-category-content">
                  <div class="other-category-impact">
                    <div class="impact-label">
                      {{ i18nText('simulator.controls.common.current', 'Current:') }}
                    </div>
                    <div class="impact-value">
                      ${{ formatAmount(group.currentAmount ?? group.baseAmount) }}B
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- Subcategories in a separate grid below -->
            <div class="mt-4 w-full">
              <h4 class="text-sm font-medium text-gray-700 mb-2">
                {{ i18nText('simulator.controls.spending.subcategoriesTitle', 'Subcategories') }}
              </h4>
              <div class="grid grid-cols-1 gap-4 w-full">
                <div
                  v-for="group in otherCategoriesGroups"
                  :key="`${group.id}-children`"
                  class="w-full mb-4"
                >
                  <div class="text-sm font-medium text-gray-700 mb-3 border-b border-gray-200 pb-1">
                    {{ localizedName(group.id, 'spending', group.name) }}
                  </div>
                  <div class="subcategories-grid">
                    <div
                      v-for="child in getGroupChildren(group.id)"
                      :key="child.id"
                      class="subcategory-item"
                    >
                      <div class="subcategory-header">
                        <h4>{{ localizedName(child.id, 'spending', child.name, child) }}</h4>
                        <p
                          v-if="child.exampleKey"
                          class="portfolio-example"
                        >
                          {{ localizedDescription(child.exampleKey, 'portfolioExamples', '') }}
                        </p>
                        <div class="subcategory-base">
                          {{ i18nText('simulator.controls.common.base', 'Base:') }} ${{ formatAmount(child.baseAmount) }}B
                          <CategoryInfo
                            :name="localizedName(child.id, 'spending', child.name, child)"
                            :description="localizedDescription(child.exampleKey || child.id, child.exampleKey ? 'portfolioExamples' : 'spending', child.description || '')"
                            :base-amount="child.baseAmount"
                            :current-setting="validSpendingFactors[child.id]"
                            @show-tooltip="showTooltip"
                            @hide-tooltip="hideTooltip"
                          />
                        </div>
                      </div>
                      <div class="subcategory-content">
                        <div class="subcategory-controls">
                          <PercentageInput
                            v-if="child.adjustable !== false"
                            :id="`spending-${child.id}`"
                            :label="localizedName(child.id, 'spending', child.name, child)"
                            :model-value="validSpendingFactors[child.id]"
                            :disabled="autoBalanceActive"
                            :base-amount="Math.abs(child.baseAmount)"
                            class="subcategory-percentage-input"
                            @update:model-value="updateCategoryAdjustment(child.id, $event)"
                          />
                          <p
                            v-else
                            class="fixed-spending-note"
                          >
                            {{ i18nText('simulator.controls.spending.fixedHistorical', 'Fixed historical amount') }}
                          </p>
                          <button
                            v-if="child.adjustable !== false"
                            class="reset-button fi-button fi-button--icon fi-button--outline"
                            :title="i18nText('simulator.controls.common.resetTooltip', 'Reset to baseline')"
                            @click="updateCategoryAdjustment(child.id, 100)"
                          >
                            <span
                              class="material-icons"
                              style="font-size: 14px;"
                            >restart_alt</span>
                          </button>
                        </div>
                        <div class="subcategory-impact">
                          <div class="impact-label">
                            {{ i18nText('simulator.controls.common.current', 'Current:') }}
                          </div>
                          <div class="impact-value">
                            ${{ formatAmount(child.adjustable === false ? child.baseAmount : child.baseAmount * validSpendingFactors[child.id] / 100) }}B
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- {{ i18nText('simulator.controls.common.reset', 'Reset') }} button for Other Categories -->
            <div class="mt-2 flex justify-end">
              <button
                class="action-button reset-button fi-button fi-button--outline"
                @click="resetOtherCategories"
              >
                {{ i18nText('simulator.controls.common.reset', 'Reset') }} Other Categories
              </button>
            </div>
          </div>
        </CategoryGroup>

        <!-- Fixed historical accounting lines -->
        <CategoryGroup
          :title="i18nText('simulator.controls.spending.groupTitle.fixedAccounting', 'Fixed historical accounting')"
          :total-amount="budgetStore.fixedCostsTotal"
          :expanded="true"
          group-id="fixedAccounting"
        >
          <p>{{ i18nText('simulator.controls.spending.fixedAccountingIntro', 'Public debt charges and net actuarial losses stay at the selected year’s official actuals. They are included in total expenses.') }}</p>
          <div class="subcategories-grid">
            <div class="subcategory-item">
              <h4>{{ i18nText('simulator.categories.spending.publicDebtCharges', 'Public debt charges') }}</h4>
              <div>${{ formatAmount(budgetStore.debtServicing) }}B</div>
            </div>
            <div class="subcategory-item">
              <h4>{{ i18nText('simulator.categories.spending.netActuarialLosses', 'Net actuarial losses') }}</h4>
              <div>${{ formatAmount(budgetStore.actuarialLosses) }}B</div>
            </div>
          </div>
        </CategoryGroup>

        <!-- Government Operations Group -->
        <CategoryGroup
          v-if="false"
          :title="i18nText('simulator.controls.spending.groupTitle.governmentOperations', 'Government Operations')"
          :total-amount="totalGovOps"
          :expanded="expandedGroups.governmentOperations"
          group-id="governmentOperations"
          @toggle="toggleGroup"
        >
          <div
            v-if="expandedGroups.governmentOperations"
            class="w-full"
          >
            <div class="gov-ops-info mb-3">
              <p>{{ i18nText('simulator.controls.spending.governmentOperationsIntro', 'Government operations include administrative functions, transfers, and other essential government services.') }}</p>
            </div>
            
            <div class="gov-ops-grid">
              <div
                v-for="child in sortedGovOpsChildren"
                :key="child.id"
                class="gov-ops-item"
              >
                <div class="gov-ops-header">
                  <h4 :title="localizedName(child.id, 'spending.subcategories', child.name)">
                    {{ localizedName(child.id, 'spending.subcategories', child.name) }}
                  </h4>
                  <div class="gov-ops-base">
                    {{ i18nText('simulator.controls.common.base', 'Base:') }} ${{ formatAmount(child.baseAmount) }}B
                    <CategoryInfo
                      :name="localizedName(child.id, 'spending.subcategories', child.name)"
                      :description="localizedDescription(child.id, 'spending.subcategories', child.description || '')"
                      :base-amount="child.baseAmount"
                      :current-setting="validSpendingFactors[child.id]"
                      @show-tooltip="showTooltip"
                      @hide-tooltip="hideTooltip"
                    />
                  </div>
                </div>
                <div class="gov-ops-content">
                  <div
                    v-if="child.description"
                    class="gov-ops-description"
                  >
                    {{ localizedDescription(child.id, 'spending.subcategories', child.description || '') }}
                  </div>
                  <div class="gov-ops-controls">
                    <PercentageInput
                      :id="`spending-${child.id}`"
                      :label="localizedName(child.id, 'spending.subcategories', child.name)"
                      :model-value="validSpendingFactors[child.id]"
                      :disabled="autoBalanceActive"
                      :base-amount="child.baseAmount"
                      class="gov-ops-percentage-input"
                      @update:model-value="updateCategoryAdjustment(child.id, $event)"
                    />
                    <button 
                      class="reset-button gov-ops-reset fi-button fi-button--icon fi-button--outline" 
                      :title="i18nText('simulator.controls.common.resetTooltip', 'Reset to baseline')"
                      @click="updateCategoryAdjustment(child.id, 100)"
                    >
                      <span
                        class="material-icons"
                        style="font-size: 14px;"
                      >restart_alt</span>
                    </button>
                  </div>
                  <div class="gov-ops-impact">
                    <div class="impact-label">
                      {{ i18nText('simulator.controls.common.current', 'Current:') }}
                    </div>
                    <div
                      class="impact-value"
                      :class="validSpendingFactors[child.id] > 100 ? 'text-green-600' : validSpendingFactors[child.id] < 100 ? 'text-red-600' : 'text-gray-600'"
                    >
                      ${{ formatAmount(child.baseAmount * validSpendingFactors[child.id] / 100) }}B
                      ({{ validSpendingFactors[child.id] > 100 ? '+' : '' }}{{ (validSpendingFactors[child.id] - 100).toFixed(0) }}%)
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- {{ i18nText('simulator.controls.common.reset', 'Reset') }} button for Government Operations -->
            <div class="mt-4 flex justify-end">
              <button
                class="action-button reset-button fi-button fi-button--outline"
                @click="resetGovernmentOperations"
              >
                {{ i18nText('simulator.controls.common.reset', 'Reset') }} Government Ops
              </button>
            </div>
          </div>
        </CategoryGroup>

        <!-- Tax Expenditures / Tax Credits Group -->
        <CategoryGroup
          :title="i18nText('simulator.controls.spending.groupTitle.taxExpenditures', 'Tax Expenditures / Tax Credits')"
          :total-amount="0"
          :expanded="true"
          group-id="taxExpenditures"
        >
          <p>{{ i18nText('simulator.controls.spending.taxExpendituresDisabled', 'Tax expenditure controls are temporarily disabled. Official revenue already reflects the current tax system, and unsupported aggregate coefficients are not applied.') }}</p>
        </CategoryGroup>
        <CategoryGroup
          v-if="false"
          :title="i18nText('simulator.controls.spending.groupTitle.taxExpenditures', 'Tax Expenditures / Tax Credits')"
          :total-amount="totalTaxExpenditures"
          :expanded="expandedGroups.taxExpenditures"
          group-id="taxExpenditures"
          @toggle="toggleGroup"
        >
          <div class="tax-expenditures-info">
            <p>{{ i18nText('simulator.controls.spending.taxExpendituresIntro', 'Adjust tax credits and deductions to see their impact on federal revenue. Reducing credits increases revenue, while expanding them decreases revenue.') }}</p>
          </div>
          <div class="tax-expenditures-grid">
            <div
              v-for="expenditure in taxExpendituresArray"
              :key="expenditure.id"
              class="tax-expenditure-item"
            >
              <div class="tax-expenditure-header">
                <h4>{{ localizedName(expenditure.id, 'taxExpenditures', expenditure.name) }}</h4>
                <div class="tax-expenditure-base">
                  {{ i18nText('simulator.controls.common.base', 'Base:') }} ${{ formatAmount(expenditure.netAmount) }}B
                  <CategoryInfo
                    :name="localizedName(expenditure.id, 'taxExpenditures', expenditure.name)"
                    :description="localizedDescription(expenditure.id, 'taxExpenditures', expenditure.description || t('tooltips.noDescriptionAvailable', 'No description available.'))"
                    :base-amount="expenditure.netAmount"
                    :current-setting="expenditure.adjustmentFactor"
                    @show-tooltip="showTooltip"
                    @hide-tooltip="hideTooltip"
                  />
                </div>
              </div>
              <div class="tax-expenditure-content">
                <div class="tax-expenditure-description">
                  {{ localizedDescription(expenditure.id, 'taxExpenditures', expenditure.description || '') }}
                </div>
                <div class="tax-expenditure-controls">
                  <PercentageInput
                    :label="localizedName(expenditure.id, 'taxExpenditures', expenditure.name)"
                    :model-value="expenditure.adjustmentFactor"
                    :min="expenditure.minAdjustment"
                    :max="expenditure.maxAdjustment"
                    :base-amount="expenditure.netAmount"
                    @update:model-value="handleTaxExpenditureUpdate(expenditure.id, $event)"
                  />
                  <button 
                    class="reset-button fi-button fi-button--outline" 
                    :title="i18nText('simulator.controls.common.resetTooltip', 'Reset to baseline')"
                    @click="resetTaxExpenditure(expenditure.id)"
                  >
                    {{ i18nText('simulator.controls.common.reset', 'Reset') }}
                  </button>
                </div>
                <div class="tax-expenditure-impact">
                  <div class="impact-label">
                    {{ t('simulator.common.revenueImpact') }}:
                  </div>
                  <div
                    class="impact-value"
                    :class="getImpactClass(expenditure)"
                  >
                    {{ getImpactPrefix(expenditure) }}${{ formatAmount(calculateImpact(expenditure)) }}B
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="tax-expenditures-summary">
            <div class="summary-header">
              <h4>{{ t('simulator.common.totalImpactOnRevenue') }}</h4>
              <button
                class="reset-all-button fi-button fi-button--outline"
                @click="resetAllTaxExpenditures"
              >
                {{ i18nText('simulator.controls.common.reset', 'Reset') }} All
              </button>
            </div>
            <div class="stacked-bar">
              <div 
                v-for="expenditure in taxExpendituresArray" 
                :key="expenditure.id"
                class="stacked-bar-segment"
                :style="{ 
                  width: `${getImpactPercentage(expenditure)}%`, 
                  backgroundColor: expenditure.color,
                  marginLeft: getImpactPercentage(expenditure) < 0 ? 'auto' : '0'
                }"
                :title="`${localizedName(expenditure.id, 'taxExpenditures', expenditure.name)}: ${getImpactPrefix(expenditure)}$${formatAmount(calculateImpact(expenditure))}B`"
              />
            </div>
            <div class="summary-total">
              <span>{{ t('simulator.common.netRevenueChange') }}:</span>
              <span :class="getTotalImpactClass()">
                {{ getTotalImpactPrefix() }}${{ formatAmount(Math.abs(budgetStore.taxExpenditureRevenueImpact)) }}B
              </span>
            </div>
          </div>
        </CategoryGroup>

        <!-- Total Spending Summary -->
        <div class="mt-4 p-3 bg-gray-100 rounded-md w-full">
          <div class="flex justify-between items-center">
            <span class="text-sm font-semibold text-gray-800">{{ t('simulator.common.totalSpending') }}:</span>
            <span class="text-sm font-semibold text-red-600">{{ formatCurrency(totalSpending) }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
  <Teleport to="body">
    <div 
      v-if="activeTooltip"
      class="tooltip-text"
      :style="{ 
        visibility: activeTooltip ? 'visible' : 'hidden',
        opacity: activeTooltip ? 1 : 0
      }"
    >
      {{ activeTooltip }}
    </div>
  </Teleport>
</template>

<script setup>
import { computed, defineEmits, defineProps, onDeactivated, ref } from 'vue';
import { useI18n, getCategoryName, getCategoryDescription } from '@/i18n'
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator';
import CategoryGroup from './CategoryGroup.vue';
// eslint-disable-next-line no-unused-vars
import SpendingCategory from './SpendingCategory.vue';
import PercentageInput from './PercentageInput.vue';
import CategoryInfo from './BudgetCategoryInfo.vue';
import { createDebouncedFunction } from '@/utils/debounceUtils';
import LoadingIndicator from '@/components/LoadingIndicator.vue';

// Define props
const props = defineProps({
  mainCategories: {
    type: Array,
    default: () => []
  },
  otherCategoriesGroups: {
    type: Array,
    default: () => []
  },
  sortedGovOpsChildren: {
    type: Array,
    default: () => []
  },
  spendingFactors: {
    type: Object,
    default: () => ({})
  },
  autoBalanceActive: {
    type: Boolean,
    default: false
  },
  expandedGroups: {
    type: Object,
    default: () => ({
      mainCategories: true,
      otherCategories: false,
      governmentOperations: false,
      taxExpenditures: true
    })
  },
  totalMainCategories: {
    type: Number,
    default: 0
  },
  totalOtherCategories: {
    type: Number,
    default: 0
  },
  totalGovOps: {
    type: Number,
    default: 0
  },
  totalSpending: {
    type: Number,
    default: 0
  },
  getGroupChildren: {
    type: Function,
    default: () => []
  },
  taxExpenditures: {
    type: Object,
    default: () => ({})
  },
  totalTaxExpenditures: {
    type: Number,
    default: 0
  },
  taxExpenditureRevenueImpact: {
    type: Number,
    default: 0
  }
});

const emit = defineEmits([
  'update-spending-factor',
  'update-group-spending-factor',
  'toggle-group-expansion',
  'reset-gov-ops',
  'reset-other-categories',
  'update-tax-expenditure-adjustment',
  'reset-tax-expenditure',
  'reset-all-tax-expenditures'
]);

// Use store for additional data if needed
const budgetStore = useBudgetSimulatorStore();
const { t, locale } = useI18n();
const localizedName = (id, type = 'spending', fallback = '', item = null) => {
  if (item?.displayNameEn || item?.displayNameFr) {
    return locale.value === 'fr'
      ? (item.displayNameFr || item.displayNameEn)
      : (item.displayNameEn || item.displayNameFr);
  }
  return getCategoryName(id, type) || fallback || id;
};
const localizedDescription = (id, type = 'spending', fallback = '') =>
  getCategoryDescription(id, type) || fallback

const i18nText = (key, fallback = '') => {
  const value = t(key)
  return value == key ? fallback : value
};

// Add loading state
const isUpdating = ref(false);

// Create debounced update function
const debouncedUpdateCategory = createDebouncedFunction((categoryId, value) => {
  isUpdating.value = true;
  try {
    const factor = value / 100;
    budgetStore.updateSpendingFactor(categoryId, factor);
    
    // Emit the event for backward compatibility
    emit('update-spending-factor', categoryId, value);
  } finally {
    isUpdating.value = false;
  }
}, 150);

// Commit the last edit before a Results action can save or reset this budget.
onDeactivated(() => debouncedUpdateCategory.flush());

// Ensure we have valid spending factors for all categories
const validSpendingFactors = computed(() => {
  const result = { ...props.spendingFactors };
  
  // Initialize spending factors for main categories if missing
  mainCategoriesList.value.forEach(category => {
    if (result[category.id] === undefined) {
      result[category.id] = 100; // Default to 100%
    }
  });
  
  // Initialize spending factors for other categories if missing
  if (props.otherCategoriesGroups) {
    props.otherCategoriesGroups.forEach(group => {
      if (result[group.id] === undefined) {
        result[group.id] = 100; // Default to 100%
      }
      
      // Also initialize for children
      // Use props.getGroupChildren which is passed from the parent component
      const children = props.getGroupChildren(group.id);
      if (children) {
        children.forEach(child => {
          if (result[child.id] === undefined) {
            result[child.id] = 100; // Default to 100%
          }
        });
      }
    });
  }
  
  // Initialize spending factors for government operations if missing
  if (props.sortedGovOpsChildren) {
    props.sortedGovOpsChildren.forEach(child => {
      if (result[child.id] === undefined) {
        result[child.id] = 100; // Default to 100%
      }
    });
  }
  
  return result;
});

// Convert tax expenditures object to array for v-for
const taxExpendituresArray = computed(() => {
  // Log the tax expenditures to debug
  console.log('Tax Expenditures in SpendingControls:', props.taxExpenditures);
  
  // If props.taxExpenditures is empty or undefined, use the store directly
  if (!props.taxExpenditures || Object.keys(props.taxExpenditures).length === 0) {
    console.log('Using store tax expenditures directly');
    return Object.values(budgetStore.taxExpenditures);
  }
  
  return Object.values(props.taxExpenditures);
});

// Use props or fallback to store data
const mainCategoriesList = computed(() => {
  let categories = props.mainCategories && props.mainCategories.length > 0 
    ? props.mainCategories 
    : Object.values(budgetStore.spendingCategories).filter(category => category.group === 'main');
  
  // Filter out Loans, Investments & Advances and Government Operations
  return categories.filter(category => 
    category.id !== 'loansInvestments' && 
    category.id !== 'governmentOperations');
});

// eslint-disable-next-line no-unused-vars
const otherCategoriesList = computed(() => {
  return props.otherCategoriesGroups && props.otherCategoriesGroups.length > 0
    ? props.otherCategoriesGroups
    : Object.values(budgetStore.spendingCategories).filter(category => category.group === 'other');
});

// Methods
function toggleGroup(groupId) {
  emit('toggle-group-expansion', groupId);
}

// Enhanced update function with loading state and debouncing
function updateCategoryAdjustment(categoryId, value) {
  console.log('SpendingControls: updateCategoryAdjustment called with', categoryId, value);
  
  // Add a reactivity trigger
  budgetStore.lastUpdate = Date.now();
  
  // Use debounced update
  debouncedUpdateCategory(categoryId, value);
}

function resetOtherCategories() {
  console.log('SpendingControls: resetOtherCategories called');
  // {{ i18nText('simulator.controls.common.reset', 'Reset') }} all other categories directly in the store
  Object.values(budgetStore.spendingCategories)
    .filter(category => category.group === 'other' && !category.isGroup)
    .forEach(category => {
      budgetStore.updateSpendingFactor(category.id, 1);
    });
  
  // Also reset any group children
  Object.values(budgetStore.spendingCategories)
    .filter(category => category.isGroup && category.id !== 'governmentOperations')
    .forEach(group => {
      if (group.children) {
        Object.values(group.children).forEach(child => {
          budgetStore.updateSpendingFactor(child.id, 1);
        });
      }
    });
  
  // Emit the event for backward compatibility
  emit('reset-other-categories');
}

function resetGovernmentOperations() {
  console.log('SpendingControls: resetGovernmentOperations called');
  // {{ i18nText('simulator.controls.common.reset', 'Reset') }} government operations directly in the store
  const govOps = budgetStore.spendingCategories.governmentOperations;
  if (govOps && govOps.children) {
    Object.values(govOps.children).forEach(child => {
      budgetStore.updateSpendingFactor(child.id, 1);
    });
  }
  
  // Also emit the event for backward compatibility
  emit('reset-gov-ops');
}

function handleTaxExpenditureUpdate(expenditureId, value) {
  console.log('SpendingControls: handleTaxExpenditureUpdate called with', expenditureId, value);
  // Only use direct store update for simplicity and to avoid conflicts
  budgetStore.updateTaxExpenditureAdjustment(expenditureId, value);
}

function resetTaxExpenditure(expenditureId) {
  console.log('SpendingControls: resetTaxExpenditure called with', expenditureId);
  // Only use direct store update for simplicity and to avoid conflicts
  budgetStore.updateTaxExpenditureAdjustment(expenditureId, 0);
}

function resetAllTaxExpenditures() {
  console.log('SpendingControls: resetAllTaxExpenditures called');
  // Only use direct store update for simplicity and to avoid conflicts
  budgetStore.resetTaxExpenditures();
}

function formatCurrency(value) {
  return '$' + value.toFixed(1) + 'B';
}

function formatAmount(amount) {
  // Handle undefined, null, or non-numeric values
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '0.0';
  }
  const oneDecimal = Number(amount.toFixed(1));
  const decimals = Math.abs(amount) < 0.05 || (Math.abs(amount) < 1 && Math.abs(amount - oneDecimal) >= 0.0005)
    ? 3
    : 1;
  return amount.toFixed(decimals);
}

function calculateImpact(expenditure) {
  // Inverse relationship: negative adjustment means increased revenue
  return -1 * expenditure.netAmount * (expenditure.adjustmentFactor / 100);
}

function getImpactClass(expenditure) {
  // Negative adjustment factor means more revenue (positive impact)
  return expenditure.adjustmentFactor <= 0 ? 'positive-impact' : 'negative-impact';
}

function getImpactPrefix(expenditure) {
  // Negative adjustment factor means more revenue (positive impact)
  return expenditure.adjustmentFactor <= 0 ? '+' : '-';
}

function getImpactPercentage(expenditure) {
  // Calculate the percentage of this expenditure's impact relative to the total
  const impact = calculateImpact(expenditure);
  const totalImpact = Math.abs(props.taxExpenditureRevenueImpact);
  
  if (totalImpact === 0) return 0;
  
  // Return the percentage (positive or negative)
  return (impact / totalImpact) * 100 * (impact >= 0 ? 1 : -1);
}

function getTotalImpactClass() {
  // For total impact, positive value means increased revenue (positive impact)
  return budgetStore.taxExpenditureRevenueImpact >= 0 ? 'positive-impact' : 'negative-impact';
}

function getTotalImpactPrefix() {
  // For total impact, positive value means increased revenue (positive impact)
  return budgetStore.taxExpenditureRevenueImpact >= 0 ? '+' : '-';
}

const activeTooltip = ref('');

function showTooltip(text) {
  activeTooltip.value = text;
}

function hideTooltip() {
  activeTooltip.value = '';
}
</script>

<style scoped>
/* Global crisp rendering improvements */
* {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.simulator-card {
  background-color: white;
  border-radius: 0.5rem;
  box-shadow: 
    0 10px 20px rgba(0, 0, 0, 0.19),
    0 6px 6px rgba(0, 0, 0, 0.23);
  overflow: hidden;
  transition: box-shadow 0.3s ease, transform 0.3s ease;
  display: flex;
  flex-direction: column;
  min-height: 1440px;
  /* Improve crispness */
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.simulator-card:hover {
  transform: translateY(-5px);
  box-shadow: 
    0 15px 30px rgba(0, 0, 0, 0.25),
    0 10px 10px rgba(0, 0, 0, 0.22);
}

.card-title, .card-content, .main-category-header, .main-category-item, .other-category-header, .other-category-item, .subcategory-header, .subcategory-item, .gov-ops-header, .gov-ops-item, .tax-expenditure-header, .tax-expenditure-item, .impact-value, .reset-button {
  word-break: break-word;
  white-space: normal;
  /* Improve text crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.card-title {
  display: flex;
  align-items: center;
  padding: 1.25rem 1.5rem 1rem 1.5rem;
  background-color: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
  font-size: 1.5rem;
  font-weight: 700;
  color: #2d3748;
  transition: color 0.3s ease;
  position: relative;
  z-index: 2;
  margin-top: 0;
  margin-bottom: 0.5rem;
  border-top-left-radius: 0.5rem;
  border-top-right-radius: 0.5rem;
  box-shadow: none;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.card-title .icon {
  margin-right: 0.75rem;
  font-size: 1.5rem;
  color: #4263eb;
}

.card-content {
  padding: 1rem;
  transition: none;
  flex-grow: 1;
  position: relative;
  z-index: 0;
}

.action-button {
  padding: 0.5rem 1rem;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 0.375rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.action-button:hover {
  background: #2980b9;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.reset-button {
  padding: 0.35rem 0.7rem;
  background-color: #edf2f7;
  border: 1px solid #e2e8f0;
  border-radius: 0.23rem;
  font-size: 0.81rem;
  color: #4a5568;
  cursor: pointer;
  transition: background-color 0.2s ease;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.reset-button:hover {
  background-color: #e2e8f0;
}

.tax-expenditures-info,
.main-categories-info,
.other-categories-info {
  margin-bottom: 1.3rem;
  padding: 0.65rem;
  background-color: #f8fafc;
  border-radius: 0.21rem;
  font-size: 0.78rem;
  color: #4a5568;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.tax-expenditures-grid,
.main-categories-grid,
.other-categories-grid,
.subcategories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(259px, 1fr));
  gap: 1.3rem;
  margin-bottom: 1.3rem;
}

.subcategories-grid {
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
}

.tax-expenditure-item,
.main-category-item,
.other-category-item,
.subcategory-item,
.gov-ops-item {
  border: 1px solid #e2e8f0;
  border-radius: 0.33rem;
  overflow: hidden;
  transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
  /* Improve crispness */
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  background-color: white;
}

.tax-expenditure-item:hover,
.main-category-item:hover,
.other-category-item:hover,
.subcategory-item:hover,
.gov-ops-item:hover {
  transform: translateY(-2px);
  box-shadow: 
    0 6px 8px rgba(0, 0, 0, 0.12),
    0 3px 6px rgba(0, 0, 0, 0.1);
}

.tax-expenditure-header,
.main-category-header,
.other-category-header,
.subcategory-header,
.gov-ops-header {
  background-color: #f8fafc;
  padding: 0.65rem 0.86rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: color 0.3s ease;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.tax-expenditure-header h4,
.main-category-header h4,
.other-category-header h4,
.subcategory-header h4,
.gov-ops-header h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #2d3748;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.tax-expenditure-base,
.main-category-base,
.other-category-base,
.subcategory-base,
.gov-ops-base {
  font-size: 0.875rem;
  color: #4a5568;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.subcategory-header {
  flex-direction: column;
  align-items: stretch;
  gap: 0.35rem;
}

.subcategory-header h4 {
  line-height: 1.3;
}

.subcategory-base {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.tooltip-container {
  position: relative;
  display: inline-block;
}

.tooltip-container:hover {
  cursor: help;
}

.tooltip-text {
  width: 250px;
  background-color: #2d3748;
  color: #fff;
  text-align: left;
  border-radius: 6px;
  padding: 8px 12px;
  position: fixed;
  z-index: 9999;
  bottom: 20px;
  left: 20px;
  transition: opacity 0.3s;
  font-size: 0.85rem;
  pointer-events: none;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  white-space: pre-line;
  word-wrap: break-word;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.tooltip-text::after {
  content: "";
  position: absolute;
  top: -10px;
  left: 20px;
  border-width: 5px;
  border-style: solid;
  border-color: transparent transparent #2d3748 transparent;
}

.tax-expenditure-content,
.main-category-content,
.other-category-content,
.subcategory-content,
.gov-ops-content {
  padding: 0.86rem;
  transition: none;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.tax-expenditure-description,
.main-category-description,
.other-category-description,
.subcategory-description,
.gov-ops-description {
  font-size: 0.75rem;
  color: #4a5568;
  margin-bottom: 0.86rem;
  min-height: 3.46rem;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.tax-expenditure-controls,
.main-category-controls,
.other-category-controls,
.subcategory-controls,
.gov-ops-controls {
  display: flex;
  align-items: center;
  gap: 0.44rem;
  margin-bottom: 0.86rem;
}

.reset-button {
  padding: 0.35rem 0.7rem;
  background-color: #edf2f7;
  border: 1px solid #e2e8f0;
  border-radius: 0.23rem;
  font-size: 0.81rem;
  color: #4a5568;
  cursor: pointer;
  transition: background-color 0.2s ease;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.reset-button:hover {
  background-color: #e2e8f0;
}

.tax-expenditure-impact,
.main-category-impact,
.other-category-impact,
.subcategory-impact,
.gov-ops-impact {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  color: #4a5568;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.impact-label {
  color: #4a5568;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.positive-impact {
  color: #38a169;
  font-weight: 600;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.negative-impact {
  color: #e53e3e;
  font-weight: 600;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

/* Government Operations Styles */
.gov-ops-info {
  background-color: #f8fafc;
  border-radius: 0.375rem;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.gov-ops-info p {
  margin: 0;
  font-size: 0.875rem;
  color: #4a5568;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.gov-ops-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(202px, 1fr));
  gap: 0.86rem;
}

.gov-ops-item {
  border: 1px solid #e2e8f0;
  border-radius: 0.35rem;
  overflow: hidden;
  /* Improve crispness */
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  background-color: white;
}

.gov-ops-header {
  background-color: #f8fafc;
  padding: 0.65rem 0.86rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.gov-ops-header h4 {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 600;
  color: #2d3748;
  max-width: 70%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.gov-ops-base {
  font-size: 0.73rem;
  color: #4a5568;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 0.21rem;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.gov-ops-content {
  padding: 1rem;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.gov-ops-description {
  font-size: 0.73rem;
  color: #4a5568;
  margin-bottom: 0.86rem;
  max-height: 3.9rem;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.gov-ops-controls {
  display: flex;
  align-items: center;
  gap: 0.47rem;
  margin-bottom: 0.75rem;
}

.gov-ops-percentage-input {
  flex: 1;
}

.gov-ops-reset {
  padding: 0.21rem;
  min-width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #edf2f7;
  border: 1px solid #e2e8f0;
  border-radius: 0.23rem;
  color: #4a5568;
  cursor: pointer;
  transition: background-color 0.2s;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.gov-ops-reset:hover {
  background-color: #e2e8f0;
}

.gov-ops-impact {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.85rem;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.tax-expenditures-summary {
  background-color: #f8fafc;
  border-radius: 0.375rem;
  padding: 1rem;
  margin-top: 1rem;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.summary-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.summary-header h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #2d3748;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.reset-all-button {
  padding: 0.35rem 0.7rem;
  background-color: #edf2f7;
  border: 1px solid #e2e8f0;
  border-radius: 0.23rem;
  font-size: 0.81rem;
  color: #4a5568;
  cursor: pointer;
  transition: background-color 0.2s;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.reset-all-button:hover {
  background-color: #e2e8f0;
}

.stacked-bar {
  height: 1.5rem;
  background-color: #e2e8f0;
  border-radius: 0.25rem;
  margin-bottom: 0.75rem;
  display: flex;
  align-items: center;
  position: relative;
  overflow: hidden;
}

.stacked-bar-segment {
  height: 100%;
  transition: width 0.3s ease;
}

.summary-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.spending-controls {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 1rem;
  box-shadow: 
    0 10px 20px rgba(0, 0, 0, 0.19),
    0 6px 6px rgba(0, 0, 0, 0.23);
  backdrop-filter: blur(10px);
  transition: box-shadow 0.3s ease, transform 0.3s ease;
  contain: content;
  /* Improve crispness */
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.spending-controls:hover {
  transform: translateY(-5px);
  box-shadow: 
    0 15px 30px rgba(0, 0, 0, 0.25),
    0 10px 10px rgba(0, 0, 0, 0.22);
}

.spending-group {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem;
  background: white;
  border-radius: 0.75rem;
  box-shadow: 
    0 4px 6px rgba(0, 0, 0, 0.1),
    0 2px 4px rgba(0, 0, 0, 0.06);
  transition: box-shadow 0.3s ease, transform 0.2s ease;
  /* Improve crispness */
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.spending-group:hover {
  transform: translateY(-2px);
  box-shadow: 
    0 6px 8px rgba(0, 0, 0, 0.12),
    0 3px 6px rgba(0, 0, 0, 0.1);
}

.group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.group-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #2d3748;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.group-title .material-icons {
  color: #4299e1;
}

.group-total {
  font-size: 1.25rem;
  font-weight: 700;
  color: #2d3748;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.spending-items {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.spending-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  background: #f7fafc;
  border-radius: 0.5rem;
  transition: background-color 0.2s ease, transform 0.2s ease;
  /* Improve crispness */
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.spending-item:hover {
  background: #edf2f7;
  transform: translateY(-1px);
}

.source-caption,
.portfolio-example {
  margin: 0.35rem 0 0;
  color: #4a5568;
  font-size: 0.85rem;
  line-height: 1.4;
}

.portfolio-example {
  margin: 0;
}

.source-caption a {
  color: #2b6cb0;
}

.item-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.item-title {
  font-size: 1rem;
  font-weight: 600;
  color: #2d3748;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.item-description {
  font-size: 0.875rem;
  color: #4a5568;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.item-controls {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.amount-input {
  width: 120px;
  padding: 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  color: #2d3748;
  background: white;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.amount-input:focus {
  outline: none;
  border-color: #4299e1;
  box-shadow: 0 0 0 3px rgba(66, 153, 225, 0.1);
}

.amount-input:hover {
  border-color: #4299e1;
}

.percentage-display {
  font-size: 0.875rem;
  font-weight: 500;
  color: #4a5568;
  min-width: 4rem;
  text-align: right;
  /* Improve crispness */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

/* Additional crispness improvements */
.main-category-percentage-input,
.other-category-percentage-input,
.subcategory-percentage-input,
.gov-ops-percentage-input {
  /* Improve crispness for percentage inputs */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

/* Improve crispness for all text elements */
h1, h2, h3, h4, h5, h6, p, span, div, label, input, button, select, textarea {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

/* Reduce blur effects that might cause graininess */
.simulator-card,
.tax-expenditure-item,
.main-category-item,
.other-category-item,
.subcategory-item,
.gov-ops-item {
  filter: none;
  -webkit-filter: none;
}

/* Improve crispness for icons */
.material-icons {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  font-feature-settings: 'liga' 1;
}

/* Optimize for high DPI displays */
@media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
  .simulator-card,
  .tax-expenditure-item,
  .main-category-item,
  .other-category-item,
  .subcategory-item,
  .gov-ops-item {
    border-width: 0.5px;
  }
}

/* Avoid forcing GPU compositing on large text containers */
</style>
