import { defineStore } from "pinia";
import { getBudgetBadges } from "@/domains/badges/utils/generateBadgesFromBudget.js";
import { FEATURES } from "@/features.js";
import { budgetPersistence } from "@/utils/statePersistence.js";
import { handleError } from '@/utils/errorHandler.js';
import { ref, markRaw } from 'vue';
import { budgetValidationSchemas } from '@/utils/storeValidation.js';
import { wrapStoreAction } from '@/utils/storeActionWrapper.js';
import { debounce } from 'lodash-es';
import {
  DEFAULT_FISCAL_YEAR,
  FISCAL_DATA_VINTAGE,
  FISCAL_SCHEMA_VERSION,
  PORTFOLIO_DETAIL_REVISION,
  isCompatibleFiscalPayload,
  RELATIVE_FACTOR_MAX,
  RELATIVE_FACTOR_MIN,
  RELATIVE_FACTOR_NEUTRAL,
  availableFiscalYears as fiscalYearOptions,
  createFiscalState,
  isNeutralFactor,
  revenueLeafAmount,
  spendingLeafAmount,
} from '../data/fiscalModel.js';

// Goal status and goal Auto-Balance both treat a gap within $0.05B as achieved.
export const GOAL_ACHIEVEMENT_TOLERANCE = 0.05;

// Change types for categorization
const CHANGE_TYPES = {
  REVENUE: 'revenue',
  SPENDING: 'spending',
  TAX_EXPENDITURE: 'tax_expenditure',
  PRESET: 'preset',
  RESET: 'reset',
  AUTO_BALANCE: 'auto_balance'
};

// Change categories for grouping
const CHANGE_CATEGORIES = {
  INCOME_TAXES: 'Income Taxes',
  CONSUMPTION_TAXES: 'Consumption Taxes', 
  OTHER_REVENUE: 'Other Revenue',
  MAIN_SPENDING: 'Main Spending',
  LOANS_INVESTMENTS: 'Loans & Investments',
  GOVERNMENT_OPS: 'Government Operations',
  TAX_CREDITS: 'Tax Credits & Deductions',
  SYSTEM_ACTIONS: 'System Actions'
};

// Map revenue sources to categories
const REVENUE_CATEGORY_MAP = {
  personalIncomeTax: CHANGE_CATEGORIES.INCOME_TAXES,
  corporateIncomeTax: CHANGE_CATEGORIES.INCOME_TAXES,
  gst: CHANGE_CATEGORIES.CONSUMPTION_TAXES,
  exciseTaxes: CHANGE_CATEGORIES.CONSUMPTION_TAXES,
  carbonPricing: CHANGE_CATEGORIES.CONSUMPTION_TAXES,
  customsDuties: CHANGE_CATEGORIES.CONSUMPTION_TAXES,
  eiPremiums: CHANGE_CATEGORIES.OTHER_REVENUE,
  crownProfits: CHANGE_CATEGORIES.OTHER_REVENUE,
  resourceRoyalties: CHANGE_CATEGORIES.OTHER_REVENUE,
  nonTaxRevenue: CHANGE_CATEGORIES.OTHER_REVENUE
};

// Map spending categories to change categories  
const SPENDING_CATEGORY_MAP = {
  healthcare: CHANGE_CATEGORIES.MAIN_SPENDING,
  education: CHANGE_CATEGORIES.MAIN_SPENDING,
  seniors: CHANGE_CATEGORIES.MAIN_SPENDING,
  childrenFamilies: CHANGE_CATEGORIES.MAIN_SPENDING,
  indigenousServices: CHANGE_CATEGORIES.MAIN_SPENDING,
  employmentInsurance: CHANGE_CATEGORIES.MAIN_SPENDING,
  defensePublicSafety: CHANGE_CATEGORIES.MAIN_SPENDING,
  // Group children
  studentLoans: CHANGE_CATEGORIES.LOANS_INVESTMENTS,
  agricultureLoans: CHANGE_CATEGORIES.LOANS_INVESTMENTS,
  internationalDevelopment: CHANGE_CATEGORIES.LOANS_INVESTMENTS,
  businessInnovation: CHANGE_CATEGORIES.LOANS_INVESTMENTS,
  defenseSector: CHANGE_CATEGORIES.LOANS_INVESTMENTS,
  economicDevelopment: CHANGE_CATEGORIES.LOANS_INVESTMENTS,
  // Government operations
  transportationInfrastructure: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  environmentalPrograms: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  publicSafetyEmergency: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  governmentBuildings: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  researchInnovation: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  digitalGovernment: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  federalEmployeeSalaries: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  legalJusticeSystem: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  indigenousServicesOps: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  culturalHeritage: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  scientificResearch: CHANGE_CATEGORIES.GOVERNMENT_OPS,
  diplomaticRepresentation: CHANGE_CATEGORIES.GOVERNMENT_OPS
};

// Change record class for structured data
class ChangeRecord {
  constructor(type, category, itemId, itemName, oldValue, newValue, description = null, dollarImpact = null) {
    this.id = `change_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.type = type;
    this.category = category;
    this.itemId = itemId;
    this.itemName = itemName;
    this.oldValue = oldValue;
    this.newValue = newValue;
    this.amount = newValue - oldValue;          // Rate/factor change
    this.dollarImpact = dollarImpact || 0;      // Actual dollar impact
    this.timestamp = Date.now();
    this.description = description || this.generateDescription();
  }

  generateDescription() {
    const changeDirection = this.amount > 0 ? 'increased' : 'decreased';
    
    if (this.type === CHANGE_TYPES.REVENUE) {
      // FIXED: Use rate values for percentage description
      return `${this.itemName} relative factor ${changeDirection} by ${Math.abs(this.amount).toFixed(1)}%`;
    } else if (this.type === CHANGE_TYPES.SPENDING) {
      // FIXED: Use factor values for percentage description  
      return `${this.itemName} ${changeDirection} by ${Math.abs(this.amount).toFixed(1)}%`;
    } else if (this.type === CHANGE_TYPES.TAX_EXPENDITURE) {
      return `${this.itemName} adjustment ${changeDirection} by ${Math.abs(this.amount).toFixed(1)}%`;
    }
    return `${this.itemName} ${changeDirection}`;
  }

  // NEW: Method to get display amount (keeps existing interface)
  getDisplayAmount() {
    // Prefer dollar impact when available for accurate fiscal representation
    if (this.dollarImpact !== undefined && this.dollarImpact !== null) {
      return this.dollarImpact;
    }
    return this.amount;  // Fallback to raw change amount (e.g., percent points)
  }

  getChangeIcon() {
    const val = this.getDisplayAmount();
    if (val > 0) return 'trending_up';
    if (val < 0) return 'trending_down';
    return 'remove';
  }

  getChangeColor() {
    const val = this.getDisplayAmount();
    if (val > 0) return '#27ae60'; // Green for net-positive fiscal impact
    if (val < 0) return '#e74c3c'; // Red for net-negative fiscal impact
    return '#95a5a6'; // Gray for no change
  }
}

// Development logging utilities
const devLog = (message, ...args) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`%c[STORE] ${message}`, 'color: #4299e1; font-weight: bold;', ...args);
  }
};

const devWarn = (message, ...args) => {
  if (process.env.NODE_ENV === 'development') {
    console.warn(`%c[STORE] ${message}`, 'color: #ed8936; font-weight: bold;', ...args);
  }
};

// Add a user-facing error message ref for use in components
export const budgetErrorMessage = ref('');

export const useBudgetSimulatorStore = defineStore("budgetSimulator", {
  state: () => ({
    // State management and batch processing
    isBatchUpdateInProgress: false,
    stateVersion: 0, // Incremented after each batch update to trigger reactivity

    // Performance optimization flags
    _reactiveUpdates: true,
    _batchUpdateDepth: 0,
    _pendingUpdates: new Set(),
    
    // Memoization cache for expensive computations
    _computedCache: new Map(),
    _cacheVersion: 0,

    // Loading states
    isUpdating: false,
    isCalculating: false,
    isSaving: false,
    isLoading: false,
    _suspendPersistence: false,

    // Badge system state
    sentimentUpdateRequired: false, // Flag for debounced sentiment update
    badges: [],
    lastBadgeUpdate: Date.now(),
    lastSentimentUpdate: Date.now(), // Trigger for sentiment recalculation
    activePreset: null,
    // Auto-balance feature state
    autoBalanceActive: false, // Goal-based auto-balance
    simpleAutoBalanceActive: false, // Simple auto-balance (just eliminate deficit)
    // Auto-balance configuration
    autoBalanceConfig: {
      revenueToSpendingRatio: 0.5, // 50% revenue / 50% spending (0.5 means 50/50 split)
      minSpendingFactor: RELATIVE_FACTOR_MIN,
      maxSpendingFactor: RELATIVE_FACTOR_MAX,
      prioritizePIT: true,         // Whether to prioritize Personal Income Tax adjustments
    },
    _isRecalculating: false, // Reentrancy guard
    _isBalancing: false,

    // Canonical fiscal snapshot for the selected year. Amounts are CAD billions.
    ...createFiscalState(DEFAULT_FISCAL_YEAR),
    taxExpenditures: {},
    legacyStateNotice: false,
    legacySavePreserved: false,

    // Budget goals and goal status
    budgetGoals: {
      enabled: false,
      revenueTarget: null,
      deficitTarget: null,
      targetRevenue: null,
      targetDeficit: null,
    },
    goalStatus: {
      revenue: {
        status: "",
        icon: "",
        text: "",
        message: "",
      },
      deficit: {
        status: "",
        icon: "",
        text: "",
        message: "",
      },
    },

    // Current fiscal year. 2026 is fiscal year 2025-2026.
    currentYear: DEFAULT_FISCAL_YEAR,
    
    // Reactive trigger for spending updates
    lastSpendingUpdate: Date.now(),
    
    // Reactive trigger for tax expenditure updates
    lastTaxExpenditureUpdate: Date.now(),
    
    // Reactive trigger for revenue source updates
    lastRevenueSourceUpdate: Date.now(),
    
    // Budget goals
    lastUpdate: 0,

    // Explicit state for expanded groups
    expandedGroups: {
      incomeTaxes: true,
      consumptionTaxes: true,
      otherRevenues: true,
      mainCategories: true,
      otherCategories: true,
      governmentOperations: false,
      taxExpenditures: false,
    },

    // Performance optimization - debounced calculation
    _debouncedRecalculate: null,
    _lastRecalculationTime: 0,

    // Change tracking state
    changeHistory: [],
    changeHistoryVersion: 0,
    maxChangeHistorySize: 50,
  }),

  getters: {
    formattedFiscalYear() {
      return `${this.currentYear - 1}-${this.currentYear}`;
    },

    availableFiscalYears() {
      return fiscalYearOptions();
    },

    scenarioIsModified() {
      const revenueEdited = Object.values(this.revenueSources).some(source =>
        source.adjustable && !isNeutralFactor(source.rate));
      const spendingEdited = Object.values(this.spendingCategories).some(category => {
        const items = category.isGroup ? Object.values(category.children || {}) : [category];
        return items.some(item => item.adjustable && !isNeutralFactor(item.adjustmentFactor));
      });
      return revenueEdited || spendingEdited;
    },

    currentDebt() {
      // Simulated closing accumulated deficit, anchored to the published actual.
      const actualClose = Number(this.fiscalIndicators?.closingDebt) || 0;
      const actualBalance = Number(this.fiscalIndicators?.actualSignedBalance) || 0;
      return actualClose + actualBalance - this.surplus;
    },

    debtToGdpRatio() {
      // Exact fiscal-year GDP is unresolved. Do not invent a simulated ratio.
      return null;
    },

    publishedDebtToGdpRatio() {
      const ratio = this.fiscalIndicators?.publishedClosingDebtToGdpPercent;
      return Number.isFinite(ratio) ? ratio : null;
    },

    // Unified getter for all consumers (sentiment, badges, export, etc.)
    budgetData() {
      const cacheKey = `budgetData_${this.stateVersion}_${this.lastUpdate}_${this._cacheVersion}`;
      
      if (this._computedCache.has(cacheKey)) {
        return this._computedCache.get(cacheKey);
      }
      
      // Always return a valid structure
      try {
        const result = this.budgetDataForBadges;
        this._computedCache.set(cacheKey, markRaw(result));
        return result;
      } catch (e) {
        handleError(e, (msg) => budgetErrorMessage.value = msg);
        // Fallback: return a minimal valid object if something goes wrong
        // Include default revenue mix values to prevent fiscal chaos warnings
        const fallback = {
          totalRevenue: 0,
          totalSpending: 0,
          surplus: 0,
          revenueMix: {
            personalIncomeTax: this.revenueSources.personalIncomeTax?.rate ?? 21,
            personalIncomeTaxAmount: this.revenueSources.personalIncomeTax?.adjustedAmount ?? 210,
            
            corporateIncomeTax: this.revenueSources.corporateIncomeTax?.rate ?? 15,
            corporateIncomeTaxAmount: this.revenueSources.corporateIncomeTax?.adjustedAmount ?? 80,
            
            gst: this.revenueSources.gst?.rate ?? 5,
            gstAmount: this.revenueSources.gst?.adjustedAmount ?? 50,
            
            carbonPricing: this.revenueSources.carbonPricing?.rate ?? 1,
            carbonPricingAmount: this.revenueSources.carbonPricing?.adjustedAmount ?? 10,
            
            exciseTaxes: this.revenueSources.exciseTaxes?.rate ?? 2.5,
            exciseTaxesAmount: this.revenueSources.exciseTaxes?.adjustedAmount ?? 25,
            
            eiPremiums: this.revenueSources.eiPremiums?.rate ?? 1.35,
            eiPremiumsAmount: this.revenueSources.eiPremiums?.adjustedAmount ?? 13.5,
            
            customsDuties: this.revenueSources.customsDuties?.rate ?? 1,
            customsDutiesAmount: this.revenueSources.customsDuties?.adjustedAmount ?? 10,
            
            crownProfits: this.revenueSources.crownProfits?.rate ?? 2.5,
            crownProfitsAmount: this.revenueSources.crownProfits?.adjustedAmount ?? 25,
            
            nonTaxRevenue: this.revenueSources.nonTaxRevenue?.rate ?? 3,
            nonTaxRevenueAmount: this.revenueSources.nonTaxRevenue?.adjustedAmount ?? 30,
            
            resourceRoyalties: this.revenueSources.resourceRoyalties?.rate ?? 1,
            resourceRoyaltiesAmount: this.revenueSources.resourceRoyalties?.adjustedAmount ?? 10
          },
          taxExpenditures: {},
          budgetItems: {}
        };
        this._computedCache.set(cacheKey, markRaw(fallback));
        return fallback;
      }  
    },

    baselineRevenue() {
      return Object.values(this.revenueSources).reduce(
        (total, source) => total + (Number(source.actualAmount) || 0),
        0
      );
    },

    additionalRevenue() {
      return this.totalRevenue - this.baselineRevenue;
    },

    surplus() {
      return this.totalRevenue - this.totalSpending;
    },

    // Category totals for revenue sources
    incomeTaxTotal() {
      return ['personalIncomeTax', 'corporateIncomeTax', 'nonResidentIncomeTax']
        .reduce((total, id) => total + (Number(this.revenueSources[id]?.adjustedAmount) || 0), 0);
    },
    
    consumptionTaxTotal() {
      return ['gst', 'energyTaxes', 'otherExciseTaxes', 'customsDuties']
        .reduce((total, id) => total + (Number(this.revenueSources[id]?.adjustedAmount) || 0), 0);
    },
    
    otherRevenueTotal() {
      return ['eiPremiums', 'pollutionPricingProceeds', 'otherRevenue']
        .reduce((total, id) => total + (Number(this.revenueSources[id]?.adjustedAmount) || 0), 0);
    },
    
    totalRevenue() {
      return Object.values(this.revenueSources).reduce(
        (total, source) => total + (Number(source.adjustedAmount) || 0),
        0
      );
    },

    spendingLeaves() {
      const leaves = [];
      for (const category of Object.values(this.spendingCategories)) {
        if (category.isGroup) leaves.push(...Object.values(category.children || {}));
        else leaves.push(category);
      }
      return leaves;
    },

    mainCategoriesSpending() {
      const group = this.spendingCategories.majorTransfersToPersons;
      return Object.values(group?.children || {}).reduce(
        (total, cat) => total + spendingLeafAmount(cat),
        0
      );
    },

    loansInvestmentsSpending() {
      return 0;
    },

    governmentOperationsSpending() {
      return 0;
    },

    otherCategoriesTotal() {
      const personIds = new Set(Object.keys(this.spendingCategories.majorTransfersToPersons?.children || {}));
      return this.spendingLeaves
        .filter(leaf => !personIds.has(leaf.id))
        .reduce((total, cat) => total + spendingLeafAmount(cat), 0);
    },

    totalSpending() {
      return this.spendingLeaves.reduce((total, cat) => total + spendingLeafAmount(cat), 0)
        + this.fixedCostsTotal;
    },

    fixedCostsTotal() {
      return ['publicDebtCharges', 'netActuarialLosses'].reduce(
        (total, id) => total + (Number(this.fixedCosts[id]?.amount) || 0),
        0
      );
    },

    debtServicing() {
      return this.fixedCosts.publicDebtCharges?.amount || this.fixedCosts.debtServicing?.amount || 0;
    },

    actuarialLosses() {
      return this.fixedCosts.netActuarialLosses?.amount || 0;
    },

    revenueGoalStatus() {
      const target = this.budgetGoals.targetRevenue ?? this.budgetGoals.revenueTarget;
      if (!this.budgetGoals.enabled || !Number.isFinite(target)) {
        return null;
      }
      return this.goalStatus.revenue;
    },

    deficitGoalStatus() {
      const target = this.budgetGoals.targetDeficit ?? this.budgetGoals.deficitTarget;
      if (!this.budgetGoals.enabled || !Number.isFinite(target)) {
        return null;
      }
      return this.goalStatus.deficit;
    },

    isGroupExpanded() {
      return (groupId) => {
        const group = Object.values(this.spendingCategories).find(
          (cat) => cat.id === groupId
        );
        return group && group.isGroup ? group.isExpanded : false;
      };
    },

    getGroupChildren() {
      return (groupId) => {
        const group = Object.values(this.spendingCategories).find(
          (cat) => cat.id === groupId
        );
        return group && group.isGroup ? Object.values(group.children) : [];
      };
    },

    getGroupTotal() {
      return (groupId) => {
        const children = this.getGroupChildren(groupId);
        return children.reduce(
          (total, child) => total + spendingLeafAmount(child),
          0
        );
      };
    },

    getGroupBaseTotal() {
      return (groupId) => {
        const children = this.getGroupChildren(groupId);
        return children.reduce((total, child) => total + (Number(child.baseAmount) || 0), 0);
      };
    },

    getGroupFactor() {
      return (groupId) => {
        const children = this.getGroupChildren(groupId);
        if (children.length === 0) return 1;
        const totalAmount = children.reduce((sum, child) => sum + child.baseAmount, 0);
        const weightedFactor = children.reduce((sum, child) => sum + child.baseAmount * child.adjustmentFactor, 0);
        return totalAmount > 0 ? weightedFactor / totalAmount : 1;
      };
    },

    // Badge system getters
    budgetDataForBadges() {
      // Debug logging to identify mismatches (development only)
      devLog('[KEY MAPPING] Store spending categories:', Object.keys(this.spendingCategories));
      
      // Prepare the budget data in the format expected by the badge engine
      const budgetData = {
        totalRevenue: this.totalRevenue,
        totalSpending: this.totalSpending,
        surplus: this.surplus,
        debtServicing: this.debtServicing, // Add debt servicing as a separate field
        // revenueMix: Sent to sentiment scoring and badge systems.
        // Key mapping:
        // - corporateTax is sourced from corporateIncomeTax in the store
        // - gst represents GST/HST combined (no separate hst key)
        // - All keys should match those expected by the sentiment scoring system
        revenueMix: {
          // Include both rate and amount for each revenue source
          personalIncomeTax: this.revenueSources.personalIncomeTax?.rate ?? 21,
          personalIncomeTaxAmount: this.revenueSources.personalIncomeTax?.adjustedAmount ?? 210,
          
          corporateIncomeTax: this.revenueSources.corporateIncomeTax?.rate ?? 15,
          corporateIncomeTaxAmount: this.revenueSources.corporateIncomeTax?.adjustedAmount ?? 80,
          
          gst: this.revenueSources.gst?.rate ?? 5,
          gstAmount: this.revenueSources.gst?.adjustedAmount ?? 50,
          
          hst: this.revenueSources.gst?.rate ?? 5, // If you ever separate HST, update here
          hstAmount: this.revenueSources.gst?.adjustedAmount ?? 50,
          
          exciseTaxes: this.revenueSources.exciseTaxes?.rate ?? 2.5,
          exciseTaxesAmount: this.revenueSources.exciseTaxes?.adjustedAmount ?? 25,
          
          carbonPricing: this.revenueSources.carbonPricing?.rate ?? 1,
          carbonPricingAmount: this.revenueSources.carbonPricing?.adjustedAmount ?? 10,
          
          eiPremiums: this.revenueSources.eiPremiums?.rate ?? 1.35,
          eiPremiumsAmount: this.revenueSources.eiPremiums?.adjustedAmount ?? 13.5,
          
          customsDuties: this.revenueSources.customsDuties?.rate ?? 1,
          customsDutiesAmount: this.revenueSources.customsDuties?.adjustedAmount ?? 10,
          
          crownProfits: this.revenueSources.crownProfits?.rate ?? 2.5,
          crownProfitsAmount: this.revenueSources.crownProfits?.adjustedAmount ?? 25,
          
          nonTaxRevenue: this.revenueSources.nonTaxRevenue?.rate ?? 3,
          nonTaxRevenueAmount: this.revenueSources.nonTaxRevenue?.adjustedAmount ?? 30,
          
          resourceRoyalties: this.revenueSources.resourceRoyalties?.rate ?? 1,
          resourceRoyaltiesAmount: this.revenueSources.resourceRoyalties?.adjustedAmount ?? 10
        },
        taxExpenditures: {
          // Correct key mapping - match the expected badge keys to internal store keys
          personalIncomeTaxCredits: this.taxExpenditures.personalTaxCredits || { adjustmentPercent: 0 },
          corporateTaxExpenditures: this.taxExpenditures.corporateTaxExpenditures || { adjustmentPercent: 0 },
          gstExpenditures: this.taxExpenditures.gstExpenditures || { adjustmentPercent: 0 },
          deferrals: this.taxExpenditures.taxDeferrals || { adjustmentPercent: 0 }
        },
        budgetItems: {
          // Main spending categories with corrected mappings
          healthcare: this.spendingCategories.healthcare?.adjustedAmount ?? 0,
          education: this.spendingCategories.education?.adjustedAmount ?? 0,
          
          // Fixed key mappings for mismatched categories
          childrenAndFamilies: this.spendingCategories.childrenFamilies?.adjustedAmount ?? 0,
          supportForSeniors: this.spendingCategories.seniors?.adjustedAmount ?? 0,
          
          indigenousServices: this.spendingCategories.indigenousServices?.adjustedAmount ?? 0,
          defense: this.spendingCategories.defense?.adjustedAmount ?? 0,
          
          // Other spending categories – standardized keys
          scienceAndInnovation: this.spendingCategories.scienceAndInnovation?.adjustedAmount ?? 0,
          infrastructure: this.spendingCategories.infrastructure?.adjustedAmount ?? 0,
          digitalGovernment: this.spendingCategories.digitalGovernment?.adjustedAmount ?? 0,
          environmentAndClimateChange: this.spendingCategories.environmentAndClimateChange?.adjustedAmount ?? 0,
          carbonPricing: this.spendingCategories.carbonPricing?.adjustedAmount ?? 0,
          agriculture: this.spendingCategories.agriculture?.adjustedAmount ?? 0,
          internationalDevelopment: this.spendingCategories.internationalDevelopment?.adjustedAmount ?? 0,
          culturalPrograms: this.spendingCategories.culturalPrograms?.adjustedAmount ?? 0,
          transit: this.spendingCategories.transit?.adjustedAmount ?? 0,
          economicDevelopment: this.spendingCategories.economicDevelopment?.adjustedAmount ?? 0,
          indigenousOperations: this.spendingCategories.indigenousOperations?.adjustedAmount ?? 0,
          diplomaticRepresentation: this.spendingCategories.diplomaticRepresentation?.adjustedAmount ?? 0
        }
      };
      
      // Debug log the mapped data (development only)
      devLog('[KEY MAPPING] Mapped budget data for badges:', {
        revenueKeyCount: Object.keys(budgetData.revenueMix).length,
        expenditureKeyCount: Object.keys(budgetData.taxExpenditures).length,
        spendingCategoryKeyCount: Object.keys(budgetData.budgetItems).length
      });
      
      return budgetData;
    },

    earnedBadges() {
      return FEATURES.BADGES ? this.badges : [];
    },

    // Optimized revenue sources with shallow reactivity
    optimizedRevenueSources() {
      if (!this._reactiveUpdates) {
        return markRaw(this.revenueSources);
      }
      return this.revenueSources;
    },
  },

  actions: {
    setSentimentUpdateRequired(val = true) {
      this.sentimentUpdateRequired = val;
    },
    clearSentimentDirty() {
      this.sentimentUpdateRequired = false;
    },
    triggerSentimentUpdate() {
      // Update the lastSentimentUpdate timestamp to force reactivity
      this.lastSentimentUpdate = Date.now();
      console.log('[STORE] Triggered sentiment update:', this.lastSentimentUpdate);
    },
    beginBatchUpdate() {
      if (this.isBatchUpdateInProgress) {
        console.warn('[STORE] Batch update already in progress');
        return false;
      }
      
      this._batchUpdateDepth++;
      this.isBatchUpdateInProgress = true;
      this._reactiveUpdates = false; // Disable reactive updates during batch
      this._pendingUpdates.clear();
      
      console.log('[STORE] Beginning batch update');
      // Disable sentiment updates during batch operations
      this.setSentimentUpdateRequired(false);
      return true;
    },
    completeBatchUpdate() {
      if (!this.isBatchUpdateInProgress) {
        console.warn('[STORE] No batch update in progress');
        return false;
      }
      
      this._batchUpdateDepth--;
      
      if (this._batchUpdateDepth === 0) {
        console.log('[STORE] Completing batch update');
        
        // Perform all recalculations once
        this.recalculateTotals();
        
        // Clear cache to force recomputation
        this._computedCache.clear();
        this._cacheVersion++;
        
        // Update state version to trigger reactivity
        this.stateVersion++;
        console.log(`[STORE] State version updated to ${this.stateVersion}`);
        
        // Re-enable reactive updates
        this._reactiveUpdates = true;
        
        // Enable sentiment updates and trigger a calculation
        this.setSentimentUpdateRequired(true);
        this.triggerSentimentUpdate();
        
        // Sync to localStorage to ensure UI components can refresh
        this.syncToLocalStorage();
        
        this.isBatchUpdateInProgress = false;
      }
      
      return true;
    },
    initializeStore() {
      let storedVersion = null;
      try {
        const raw = localStorage.getItem('budget-simulator-state');
        storedVersion = raw ? JSON.parse(raw)?.version : null;
      } catch (error) {
        storedVersion = null;
      }
      const saved = budgetPersistence.load(null);
      if (isCompatibleFiscalPayload(saved)) {
        this.restoreFromSavedState(saved);
      } else {
        if (saved || (storedVersion && storedVersion !== '2.0')) {
          this.legacyStateNotice = true;
          this.legacySavePreserved = true;
        }
        const savedYear = this.availableFiscalYears.some(option => option.value === saved?.currentYear)
          ? saved.currentYear
          : DEFAULT_FISCAL_YEAR;
        this.applyFiscalYear(savedYear, { resetControls: true });
        this.rebuildBudgetAmounts();
      }

      // Keep goal aliases consistent after restore, including a zero deficit target.
      // Do not write a blank startup save: opening a shared link must leave the
      // recipient's storage untouched until they apply the preview.
      this.restoreSavedGoals();

      // Initialize change history
      this.changeHistory = [];
      this.changeHistoryVersion = 0;

      // Signal initialization complete
      this.lastUpdate = Date.now();

      // Create debounced recalculation function
      this._debouncedRecalculate = debounce(() => {
        this._performRecalculation();
      }, 150); // 150ms delay for smooth UX
    },
    
    applyFiscalYear(year, { resetControls = true } = {}) {
      if (!this.availableFiscalYears.some(option => option.value === year)) return false;
      const snapshot = createFiscalState(year);
      const previousRevenue = this.revenueSources;
      const previousSpending = this.spendingCategories;
      this.currentYear = year;
      this.revenueSources = snapshot.revenueSources;
      this.spendingCategories = snapshot.spendingCategories;
      this.fixedCosts = snapshot.fixedCosts;
      this.fiscalIndicators = snapshot.fiscalIndicators;
      if (!resetControls) {
        for (const [id, source] of Object.entries(this.revenueSources)) {
          const previous = previousRevenue[id];
          if (source.adjustable && previous && Number.isFinite(previous.rate)) {
            source.rate = previous.rate;
            source.adjustmentFactor = previous.rate;
          }
        }
        for (const [groupId, group] of Object.entries(this.spendingCategories)) {
          const previousGroup = previousSpending[groupId];
          for (const [id, child] of Object.entries(group.children || {})) {
            const previous = previousGroup?.children?.[id];
            if (child.adjustable && previous && Number.isFinite(previous.adjustmentFactor)) {
              child.adjustmentFactor = previous.adjustmentFactor;
            }
          }
        }
      }
      this.rebuildBudgetAmounts();
      if (resetControls) this.clearChangeHistory();
      this.lastUpdate = Date.now();
      return true;
    },

    disableAutoBalanceModes() {
      this.autoBalanceActive = false;
      this.simpleAutoBalanceActive = false;
    },

    setCurrentYear(year) {
      // A year change loads that year's official actuals. Leaving either
      // Auto-Balance mode on would immediately rewrite those actuals.
      this.disableAutoBalanceModes();
      this.applyFiscalYear(year, { resetControls: true });
    },

    adjustableRevenueIds() {
      return [
        'personalIncomeTax',
        'corporateIncomeTax',
        'nonResidentIncomeTax',
        'gst',
        'energyTaxes',
        'otherExciseTaxes',
        'customsDuties',
        'eiPremiums',
      ];
    },

    applyRevenueTowardTarget(targetRevenue) {
      if (!Number.isFinite(targetRevenue)) return;
      let guard = 0;
      while (Math.abs(this.totalRevenue - targetRevenue) > 1e-8 && guard < 16) {
        guard += 1;
        const gap = targetRevenue - this.totalRevenue;
        const source = this.adjustableRevenueIds()
          .map(id => this.revenueSources[id])
          .filter(item => item?.adjustable && item.base > 0)
          .filter(item => (gap > 0 ? item.rate < item.maxRate : item.rate > item.minRate))
          .sort((a, b) => b.base - a.base)[0];
        if (!source) break;
        const before = this.totalRevenue;
        this.setRevenueRate(source.id, source.rate + gap / source.base);
        if (Math.abs(this.totalRevenue - before) < 1e-12) break;
      }
    },

    toggleGroupExpansion(groupId) {
      const group = Object.values(this.spendingCategories).find(
        (cat) => cat.id === groupId
      );
      if (group && group.isGroup) {
        group.isExpanded = !group.isExpanded;
      }
      // Update explicit expandedGroups state as needed
      this.expandedGroups = { ...this.expandedGroups, [groupId]: group ? group.isExpanded : false };
    },

    /**
     * Canonical method for updating revenue source rates with proper reactivity
     * @param {string} sourceId - The ID of the revenue source to update
     * @param {number} newRate - The new rate to set
     * @returns {boolean} - Success flag
     */
    setRevenueRate(sourceId, newRate) {
      const source = this.revenueSources[sourceId];
      if (!source) {
        devWarn(`Revenue source not found: ${sourceId}`);
        return false;
      }
      if (source.adjustable === false) {
        return false;
      }
      
      // Clamp the relative factor to the approved 0% to 200% range.
      let clampedRate = newRate;
      if (source.minRate !== undefined) {
        clampedRate = Math.max(source.minRate, clampedRate);
      }
      if (source.maxRate !== undefined) {
        clampedRate = Math.min(source.maxRate, clampedRate);
      }
      
      // Keep enough factor precision for Auto-Balance to close gaps within $0.05B.
      // A 0.001 factor skip is about $0.25B on personal income tax.
      const previousAmount = revenueLeafAmount(source);
      const nextAmount = (Number(source.base) || 0) * clampedRate;
      if (Math.abs(source.rate - clampedRate) < 1e-12 && Math.abs(nextAmount - previousAmount) < 1e-12) {
        return true;
      }
      
      console.log('%c[CHANGE DEBUG] setRevenueRate processing:', 'background: #27ae60; color: white; padding: 2px 5px;', {
        sourceId,
        oldRate: source.rate,
        newRate: clampedRate,
        diff: Math.abs(source.rate - clampedRate),
        isBatchMode: this.isBatchUpdateInProgress
      });
      
      // Track the change before updating
      const oldRate = source.rate;
      
      // Create a shallow copy of the source for reactive updates
      const updatedSource = { ...source };
      
      // Update the rate and recalculate the amount
      updatedSource.rate = clampedRate;
      updatedSource.adjustmentFactor = clampedRate;
      updatedSource.amount = revenueLeafAmount(updatedSource);
      
      // Special logging for carbon tax to help diagnose issues
      if (sourceId === 'carbonPricing') {
        devLog(`[CARBON TAX] Updating rate from ${source.rate} to ${clampedRate}, batch mode: ${this.isBatchUpdateInProgress}`);
      } else {
        devLog(`Updating revenue source ${sourceId} rate from ${source.rate} to ${clampedRate}`);
      }
      
      // rateByYear is the comparison baseline, not a history of simulated edits.
      this.revenueSources = {
        ...this.revenueSources,
        [sourceId]: updatedSource
      };
      
      // Update the adjusted amount (accounting for tax expenditure impacts)
      this.updateRevenueSourceAdjustedAmount(sourceId);
      
      // Track the change after successful update
      this.trackRevenueChange(sourceId, oldRate, clampedRate);
      
      // Only perform additional updates if not in batch mode
      if (!this.isBatchUpdateInProgress) {
        // An in-progress recalculation already updates goals, badges and storage.
        if (!this._isRecalculating) this.recalculateTotals();
        
        // Update the reactive triggers to force component updates
        this.lastRevenueSourceUpdate = Date.now();
        this.lastUpdate = Date.now();
        
        // Signal that sentiment update is needed
        this.setSentimentUpdateRequired(true);
        
        // Debounced sync to localStorage
        this.debouncedSyncToLocalStorage();
        
        devLog(`Updated revenue source ${sourceId} rate to ${clampedRate}%, amount: ${this.revenueSources[sourceId].amount.toFixed(2)}B, adjusted: ${this.revenueSources[sourceId].adjustedAmount?.toFixed(2)}B`);
      }
      
      return true;
    },
    
    /**
     * Legacy method for backward compatibility - delegates to setRevenueRate
     * @deprecated Use setRevenueRate instead
     */
    updateRevenueRate(sourceId, newRate) {
      const currentRate = this.revenueSources[sourceId]?.rate;
      
      // Only update if value actually changed
      if (currentRate === newRate) {
        return true;
      }
      
      if (this.isBatchUpdateInProgress) {
        this._pendingUpdates.add(`revenue_${sourceId}`);
      }
      
      this.isUpdating = true;
      try {
        const result = this.setRevenueRate(sourceId, newRate);
        
        // Auto-save state after successful update
        this.debouncedSyncToLocalStorage();
        
        return result;
      } finally {
        this.isUpdating = false;
      }
    },

    // Debounced update method for frequent changes
    debouncedUpdateRevenueRate: debounce(function(sourceId, newRate) {
      this.updateRevenueRate(sourceId, newRate);
    }, 100),

    // Clear cache when needed
    clearCache() {
      this._computedCache.clear();
      this._cacheVersion++;
    },

    recalculateTotals() {
      // Use debounced version unless we're in batch mode or this is urgent
      if (!this.isBatchUpdateInProgress && this._debouncedRecalculate) {
        this._debouncedRecalculate();
      } else {
        // Immediate calculation for batch operations or urgent updates
        this._performRecalculation();
      }
    },

    updateSpendingFactor(categoryId, factor) {
      let found = false;
      let oldFactor = 1;
      const numericFactor = Number(factor);
      if (!Number.isFinite(numericFactor)) return;
      factor = Math.max(RELATIVE_FACTOR_MIN, Math.min(RELATIVE_FACTOR_MAX, numericFactor));
      
      // Find the category and get old factor
      Object.values(this.spendingCategories).forEach((cat) => {
        if (cat.id === categoryId && !cat.isGroup) {
          if (cat.adjustable === false) return;
          oldFactor = cat.adjustmentFactor;
          found = true;
          cat.adjustmentFactor = factor;
        }
      });
      // Update in group children if not found
      if (!found) {
        Object.values(this.spendingCategories)
          .filter((cat) => cat.isGroup && cat.children)
          .forEach((group) => {
            const child = Object.values(group.children).find((c) => c.id === categoryId);
            if (child) {
              if (child.adjustable === false) return;
              oldFactor = child.adjustmentFactor;
              found = true;
              child.adjustmentFactor = factor;
            }
          });
      }
      
      // Skip if category not found or no actual change
      if (!found) {
        console.warn('[STORE] updateSpendingFactor: category not found, skipping tracking:', categoryId);
        return;
      }
      if (Math.abs((oldFactor || 0) - (factor || 0)) < 1e-4) {
        devLog(`[Spending] No-op change for ${categoryId}; old=${oldFactor}, new=${factor}`);
        return;
      }
      
      // Track the change
      this.trackSpendingChange(categoryId, oldFactor, factor);
      
      // Only update timestamps if not in batch mode
      if (!this.isBatchUpdateInProgress) {
        this.lastUpdate = Date.now();
        // Signal that sentiment update is needed
        this.setSentimentUpdateRequired(true);
        
        // Use debounced recalculation for spending changes too
        this.recalculateTotals();
      }
    },

    updateGroupSpendingFactor(groupId, factor) {
      const group = Object.values(this.spendingCategories).find(
        (cat) => cat.id === groupId
      );
      if (group && group.isGroup && group.children) {
        Object.values(group.children).forEach((child) => {
          if (child.adjustable === false) return;
          child.adjustmentFactor = factor;
        });
        // Only update timestamps if not in batch mode
        if (!this.isBatchUpdateInProgress) {
          this.lastUpdate = Date.now();
          // Signal that sentiment update is needed
          this.setSentimentUpdateRequired(true);
          
          // Use debounced recalculation for group spending changes too
          this.recalculateTotals();
        }
      }
    },

    finiteGoal(value) {
      return typeof value === 'number' && Number.isFinite(value) ? value : null;
    },

    currentGoalTargets() {
      return {
        revenue: this.finiteGoal(this.budgetGoals.targetRevenue ?? this.budgetGoals.revenueTarget),
        deficit: this.finiteGoal(this.budgetGoals.targetDeficit ?? this.budgetGoals.deficitTarget),
      };
    },

    updateBudgetGoals(goals) {
      if (goals.enabled !== undefined) this.budgetGoals.enabled = goals.enabled;
      const revenue = goals.targetRevenue !== undefined ? goals.targetRevenue : goals.revenueTarget;
      const deficit = goals.targetDeficit !== undefined ? goals.targetDeficit : goals.deficitTarget;
      if (revenue !== undefined) {
        this.budgetGoals.revenueTarget = this.finiteGoal(revenue);
        this.budgetGoals.targetRevenue = this.budgetGoals.revenueTarget;
      }
      if (deficit !== undefined) {
        this.budgetGoals.deficitTarget = this.finiteGoal(deficit);
        this.budgetGoals.targetDeficit = this.budgetGoals.deficitTarget;
      }
    },

    restoreSavedGoals() {
      const saved = budgetPersistence.load(null);
      if (saved?.budgetGoals) this.updateBudgetGoals(saved.budgetGoals);
    },

    updateGoalStatus(statusData = {}) {
      const { revenue: revenueGoal, deficit: deficitGoal } = this.currentGoalTargets();
      const currentRevenue = this.totalRevenue || 0;
      const currentDeficit = this.totalSpending - currentRevenue;
      const revenueStatus = revenueGoal === null
        ? 0
        : Math.abs(currentRevenue - revenueGoal) <= GOAL_ACHIEVEMENT_TOLERANCE ? 100 : (revenueGoal === 0 ? 0 : (currentRevenue / revenueGoal) * 100);
      const deficitStatus = deficitGoal === null
        ? 0
        : Math.abs(currentDeficit - deficitGoal) <= GOAL_ACHIEVEMENT_TOLERANCE ? 100 : 0;

      this.goalStatus = {
        revenue: statusData.revenue || revenueStatus,
        deficit: statusData.deficit || deficitStatus,
      };
    },

    autoBalanceBudget() {
      const tolerance = 1e-8; // Ignore floating-point residue in CAD billions.
      if (this._isBalancing || this.surplus >= -tolerance) return;
      this._isBalancing = true;
      try {
        // Define priority order for revenue sources to adjust
        const prioritySourceIds = this.adjustableRevenueIds();
        
        // Retain the existing 70% first-choice rule, then use remaining capacity
        // in descending order. Fixed historical revenue lines stay unchanged.
        const capacity = source => source.base * source.maxRate - source.adjustedAmount;
        const sources = prioritySourceIds
          .map(id => this.revenueSources[id])
          .filter(source => source?.adjustable && source.base > 0 && Number.isFinite(source.maxRate)
            && source.rate < source.maxRate && capacity(source) > 0);
        const preferred = sources.find(source => capacity(source) >= -this.surplus * 0.7);
        sources.sort((a, b) => {
          if (a === preferred) return -1;
          if (b === preferred) return 1;
          return capacity(b) - capacity(a);
        });

        for (const source of sources) {
          // Read the actual gap after each clamped edit, not the requested increase.
          const deficit = -this.surplus;
          if (deficit <= tolerance) break;
          const target = (source.adjustedAmount + deficit) / source.base;
          this.setRevenueRate(source.id, Math.min(source.maxRate, target));
        }
        this.applyRevenueTowardTarget(this.totalSpending);
        if (Math.abs(this.surplus) <= GOAL_ACHIEVEMENT_TOLERANCE) this.trackAutoBalance();
      } finally {
        this._isBalancing = false;
      }
    },

    toggleAutoBalance(active) {
      // Update the store state
      this.autoBalanceActive = active;
      if (active) this.simpleAutoBalanceActive = false;

      const { revenue, deficit } = this.currentGoalTargets();
      console.log('[AutoBalance] toggleAutoBalance called with:', {
        active,
        goalsEnabled: this.budgetGoals.enabled,
        targetRevenue: revenue,
        targetDeficit: deficit
      });

      if (active && !this.budgetGoals.enabled) {
        this.budgetGoals.enabled = true;
      }

      if (this.autoBalanceActive) {
        if (revenue === null && deficit === null) {
          this.autoBalanceActive = false;
          return;
        }
        const feedback = this.autoBalanceBudgetForGoal();
        if (feedback && feedback.message) {
          console.log(`[AutoBalance] Result: ${feedback.message}`);
        }
      }
    },

    toggleSimpleAutoBalance(active) {
      this.simpleAutoBalanceActive = active;
      if (active) {
        this.autoBalanceActive = false;
        this.autoBalanceBudget();
      }
      this.syncToLocalStorage();
    },

    /**
     * Auto-balance the budget to meet a specific deficit goal
     * @returns {Object} Feedback object with success flag and message
     */
    autoBalanceBudgetForGoal() {
      const feedback = {
        success: false,
        message: '',
        achieved: false,
        deficitGap: 0,
        revenueGap: 0
      };
      
      if (this._goalBalanceInProgress) return feedback;
      this._goalBalanceInProgress = true;
      let batchStarted = false;
      try {
        batchStarted = this.beginBatchUpdate();
        
        // Ensure budget goals are enabled
        this.budgetGoals.enabled = true;

        const { revenue: targetRevenue, deficit: targetDeficit } = this.currentGoalTargets();
        const currentDeficit = this.totalSpending - this.totalRevenue;
        const revenueAdjustmentNeeded = targetRevenue === null ? 0 : targetRevenue - this.totalRevenue;
        const deficitAdjustmentNeeded = targetDeficit === null ? 0 : currentDeficit - targetDeficit;
        feedback.revenueGap = Math.abs(revenueAdjustmentNeeded);
        feedback.deficitGap = Math.abs(deficitAdjustmentNeeded);

        // Revenue-only goals move revenue to the target. Deficit goals change
        // revenue so spending - revenue matches the target. When both are set,
        // they are compatible only if the revenue target also produces the deficit.
        let adjustmentNeeded = 0;
        if (targetRevenue !== null && targetDeficit !== null) {
          // Revenue adjustments can satisfy both goals only when the revenue
          // target also produces the deficit target. Otherwise follow the
          // revenue goal and judge achievement from the resulting figures.
          adjustmentNeeded = revenueAdjustmentNeeded;
        } else if (targetRevenue !== null) {
          adjustmentNeeded = revenueAdjustmentNeeded;
        } else if (targetDeficit !== null) {
          adjustmentNeeded = deficitAdjustmentNeeded;
        } else {
          feedback.message = 'Set a revenue or deficit goal before auto-balancing';
          return feedback;
        }
        
        devLog(`Need to adjust revenue by $${adjustmentNeeded.toFixed(1)}B to reach target`);
        
        // If we're already close enough, don't adjust
        if (Math.abs(adjustmentNeeded) <= GOAL_ACHIEVEMENT_TOLERANCE) {
          const currentRevenue = this.totalRevenue;
          const latestDeficit = this.totalSpending - currentRevenue;
          const revenueMet = targetRevenue === null || Math.abs(currentRevenue - targetRevenue) <= GOAL_ACHIEVEMENT_TOLERANCE;
          const deficitMet = targetDeficit === null || Math.abs(latestDeficit - targetDeficit) <= GOAL_ACHIEVEMENT_TOLERANCE;
          feedback.achieved = revenueMet && deficitMet;
          feedback.success = feedback.achieved;
          feedback.message = feedback.achieved
            ? 'Already at target'
            : 'Auto-balance could not meet every active goal with revenue adjustments alone.';
          return feedback;
        }
        
        // Define the main revenue sources eligible for adjustment
        const mainRevenueSources = [
          'personalIncomeTax',
          'corporateIncomeTax',
          'nonResidentIncomeTax',
          'gst',
          'energyTaxes',
          'otherExciseTaxes',
          'customsDuties',
          'eiPremiums',
        ];
        
        // Filter to those that exist and have a valid base value
        const adjustableSources = mainRevenueSources
          .map(id => ({
            id,
            ...this.revenueSources[id]
          }))
          .filter(source => source && source.adjustable && source.base > 0);
        
        if (adjustableSources.length === 0) {
          feedback.success = false;
          feedback.message = 'No adjustable revenue sources found';
          return feedback;
        }
        
        // Use the adjustRevenueProportionally helper method
        this.adjustRevenueProportionally(adjustmentNeeded, adjustableSources);

        const impliedRevenueTarget = targetRevenue !== null
          ? targetRevenue
          : this.totalSpending - targetDeficit;
        this.applyRevenueTowardTarget(impliedRevenueTarget);

        // Check if we achieved the target from the resulting figures, not from
        // the helper's 80% adjustment heuristic.
        const finalRevenue = this.totalRevenue;
        const finalDeficit = this.totalSpending - finalRevenue;
        
        // Check revenue target achievement
        const revenueGap = targetRevenue === null ? 0 : Math.abs(finalRevenue - targetRevenue);
        const deficitGap = targetDeficit === null ? 0 : Math.abs(finalDeficit - targetDeficit);
        feedback.revenueGap = revenueGap;
        feedback.deficitGap = deficitGap;
        const revenueMet = targetRevenue === null || revenueGap <= GOAL_ACHIEVEMENT_TOLERANCE;
        const deficitMet = targetDeficit === null || deficitGap <= GOAL_ACHIEVEMENT_TOLERANCE;
        feedback.achieved = revenueMet && deficitMet;
        feedback.success = feedback.achieved;
        if (!feedback.achieved) {
          feedback.message = `Auto-balance could not reach the goal (revenue gap $${revenueGap.toFixed(2)}B, deficit gap $${deficitGap.toFixed(2)}B). Some sliders may be at their min/max bounds.`;
          devWarn(`[AutoBalance] ${feedback.message}`);
        } else {
          feedback.message = 'Auto-balance reached the active goal.';
        }
        
        return feedback;
      } catch (err) {
        feedback.success = false;
        feedback.message = `Error in autoBalanceBudgetForGoal: ${err.message || err}`;
        console.error(feedback.message);
        return feedback;
      } finally {
        if (batchStarted) this.completeBatchUpdate();
        this._goalBalanceInProgress = false;
      }
    },

    /**
     * Helper method to adjust revenue sources proportionally to meet a target adjustment amount
     * @param {number} totalAdjustment - Dollar amount to adjust (positive = increase, negative = decrease)
     * @param {Array} adjustableSources - Array of revenue sources that can be adjusted
     * @returns {Object} - Result with success flag and details of changes
     */
    adjustRevenueProportionally(totalAdjustment, adjustableSources) {
      // Skip if adjustment is negligible
      if (Math.abs(totalAdjustment) < 1e-2) {
        return { success: true, changes: {}, message: 'No adjustment needed' };
      }
      
      // Prepare result object
      const result = {
        success: true,
        changes: {},
        actualAdjustment: 0,
        message: ''
      };
      
      // Validate inputs
      if (!Array.isArray(adjustableSources) || adjustableSources.length === 0) {
        return {
          success: false,
          changes: {},
          message: 'No adjustable revenue sources available'
        };
      }
      
      try {
        // Step 1: Prioritize PIT if configured to do so
        let remainingAdjustment = totalAdjustment;
        if (this.autoBalanceConfig.prioritizePIT) {
          const pitSource = adjustableSources.find(item => item.id === 'personalIncomeTax');
          if (pitSource) {
            const oldRate = pitSource.rate;
            const pitBase = pitSource.base;
            const pitMax = pitSource.maxRate !== undefined ? pitSource.maxRate : 100;
            const pitMin = pitSource.minRate !== undefined ? pitSource.minRate : 0;
            
            // Allocate 50% of the total adjustment to PIT
            const targetPitAdjustment = totalAdjustment * 0.5;
            let rateChange = targetPitAdjustment / pitBase;
            let newRate = Math.min(Math.max(oldRate + rateChange, pitMin), pitMax);
            
            // Calculate actual change after clamping
            rateChange = newRate - oldRate;
            const actualPitAdjustment = rateChange * pitBase;
            
            // Store the change
            result.changes[pitSource.id] = {
              oldRate,
              newRate,
              amountChange: actualPitAdjustment
            };
            
            // Update remaining adjustment needed
            remainingAdjustment -= actualPitAdjustment;
            result.actualAdjustment += actualPitAdjustment;
            
            // Apply the change
            this.setRevenueRate(pitSource.id, newRate);
            
            devLog(`[AutoBalance] PIT: ${oldRate.toFixed(3)} → ${newRate.toFixed(3)} | Δ$${actualPitAdjustment.toFixed(2)}B`);
          }
        }

        // Step 2: Distribute remaining adjustment to other sources proportionally
        if (Math.abs(remainingAdjustment) > 1e-2) {
          // Filter sources, excluding PIT if we already adjusted it
          const otherSources = this.autoBalanceConfig.prioritizePIT
            ? adjustableSources.filter(item => item.id !== 'personalIncomeTax')
            : adjustableSources;
          
          if (otherSources.length === 0) {
            devLog('[AutoBalance] No other adjustable sources found for remaining adjustment');
          } else {
            // Calculate total base for proportional distribution
            const totalBase = otherSources.reduce((sum, item) => sum + item.base, 0);
            
            if (totalBase <= 0) {
              devLog('[AutoBalance] Warning: Total base for remaining sources is zero or negative');
            } else {
              // Calculate and apply changes for each source
              otherSources.forEach(item => {
                const oldRate = item.rate;
                const base = item.base;
                const maxRate = item.maxRate !== undefined ? item.maxRate : 100;
                const minRate = item.minRate !== undefined ? item.minRate : 0;
                
                // Calculate proportional adjustment based on this source's share of the total base
                const share = base / totalBase;
                let targetAdjustment = remainingAdjustment * share;
                let rateChange = targetAdjustment / base;
                let newRate = Math.min(Math.max(oldRate + rateChange, minRate), maxRate);
                
                // Calculate actual adjustment after clamping
                rateChange = newRate - oldRate;
                const actualAdjustment = rateChange * base;
                
                // Store the change
                result.changes[item.id] = {
                  oldRate,
                  newRate,
                  amountChange: actualAdjustment
                };
                
                result.actualAdjustment += actualAdjustment;
                
                // Apply the change
                this.setRevenueRate(item.id, newRate);
                
                devLog(`[AutoBalance] ${item.name || item.id}: ${oldRate.toFixed(3)} → ${newRate.toFixed(3)} | Δ$${actualAdjustment.toFixed(2)}B`);
              });
            }
          }
        }
        
        // Check if we achieved a sufficient portion of the requested adjustment
        const achievementRatio = Math.abs(result.actualAdjustment / totalAdjustment);
        result.success = achievementRatio >= 0.8; // Success if we achieved at least 80% of the target
        
        if (!result.success) {
          result.message = `Revenue adjustment achieved only ${(achievementRatio * 100).toFixed(1)}% of target`;
        }
        
        return result;
      } catch (err) {
        devWarn('[AutoBalance] Error in adjustRevenueProportionally:', err);
        return {
          success: false,
          changes: {},
          message: `Error adjusting revenue: ${err.message || err}`
        };
      }
    },
    
    /**
     * Helper method to adjust spending categories proportionally to meet a target adjustment amount
     * @param {number} totalAdjustment - Dollar amount to adjust (positive = increase, negative = decrease)
     * @returns {Object} - Result with success flag and details of changes
     */
    adjustSpendingProportionally(totalAdjustment) {
      // Skip if adjustment is negligible
      if (Math.abs(totalAdjustment) < 1e-2) {
        return { success: true, changes: {}, message: 'No adjustment needed' };
      }
      
      // Prepare result object
      const result = {
        success: true,
        changes: {},
        actualAdjustment: 0,
        message: ''
      };
      
      try {
        // Find all non-group spending categories
        const adjustableCategories = this.spendingLeaves
          .filter(category => category.adjustable && category.baseAmount > 0)
          .map(category => ({ id: category.id, category }));
        
        if (adjustableCategories.length === 0) {
          return {
            success: false,
            changes: {},
            message: 'No adjustable spending categories available'
          };
        }
        
        // Calculate total base amount for proportional distribution
        const totalBaseAmount = adjustableCategories.reduce(
          (sum, item) => sum + item.category.baseAmount,
          0
        );
        
        if (totalBaseAmount <= 0) {
          return {
            success: false,
            changes: {},
            message: 'Total base amount for spending categories is zero or negative'
          };
        }
        
        // Calculate and apply changes for each category
        adjustableCategories.forEach(item => {
          const oldFactor = item.category.adjustmentFactor || 1;
          const baseAmount = item.category.baseAmount;
          
          // Calculate proportional adjustment
          const share = baseAmount / totalBaseAmount;
          const targetAdjustment = totalAdjustment * share;
          
          // Calculate new factor: current factor + ($ change / base amount)
          let factorChange = targetAdjustment / baseAmount;
          let newFactor = oldFactor + factorChange;
          
          // Clamp to configured min/max factor values
          newFactor = Math.max(this.autoBalanceConfig.minSpendingFactor, 
                      Math.min(this.autoBalanceConfig.maxSpendingFactor, newFactor));
          
          // Calculate actual adjustment after clamping
          factorChange = newFactor - oldFactor;
          const actualAdjustment = factorChange * baseAmount;
          
          // Store the change
          result.changes[item.id] = {
            oldFactor,
            newFactor,
            amountChange: actualAdjustment
          };
          
          result.actualAdjustment += actualAdjustment;
          
          devLog(`[AutoBalance] Spending ${item.id}: ${oldFactor.toFixed(3)} → ${newFactor.toFixed(3)} | Δ$${actualAdjustment.toFixed(2)}B`);
        });
        
        // Check if we achieved a sufficient portion of the requested adjustment
        const achievementRatio = Math.abs(result.actualAdjustment / totalAdjustment);
        result.success = achievementRatio >= 0.8; // Success if we achieved at least 80% of the target
        
        if (!result.success) {
          result.message = `Spending adjustment achieved only ${(achievementRatio * 100).toFixed(1)}% of target`;
        }
        
        return result;
      } catch (err) {
        devWarn('[AutoBalance] Error in adjustSpendingProportionally:', err);
        return {
          success: false,
          changes: {},
          message: `Error adjusting spending: ${err.message || err}`
        };
      }
    },
    
    resetBudget({ replaceExisting = false } = {}) {
      const needsReplacement = Boolean(this.scenarioIsModified || this.legacySavePreserved);
      if (needsReplacement && !replaceExisting) return false;

      this.disableAutoBalanceModes();
      this.activePreset = null;
      this.badges = [];
      this.lastBadgeUpdate = Date.now();

      this.applyFiscalYear(this.currentYear, { resetControls: true });
      this.rebuildBudgetAmounts();
      this.recalculateTotals();
      this.trackBudgetReset();
      this.setSentimentUpdateRequired(true);
      this.replaceLegacySave();
      this.syncToLocalStorage();
      return true;
    },

    replaceLegacySave() {
      this.legacySavePreserved = false;
      this.legacyStateNotice = false;
    },

    // Plain, complete input snapshot for persistence and explicit share application.
    budgetInputs() {
      const revenueSources = {};
      const spendingCategories = {};
      const taxExpenditures = {};
      for (const [id, source] of Object.entries(this.revenueSources)) {
        revenueSources[id] = { rate: source.rate };
      }
      for (const [id, category] of Object.entries(this.spendingCategories)) {
        if (category.isGroup) {
          const children = {};
          for (const [key, child] of Object.entries(category.children)) {
            children[key] = { adjustmentFactor: child.adjustmentFactor };
          }
          spendingCategories[id] = { children };
        } else {
          spendingCategories[id] = { adjustmentFactor: category.adjustmentFactor };
        }
      }
      for (const [id, expenditure] of Object.entries(this.taxExpenditures)) {
        taxExpenditures[id] = { adjustmentFactor: expenditure.adjustmentFactor };
      }
      return {
        schemaVersion: FISCAL_SCHEMA_VERSION,
        dataVintage: FISCAL_DATA_VINTAGE,
        portfolioDetailRevision: PORTFOLIO_DETAIL_REVISION,
        currentYear: this.currentYear,
        revenueSources,
        spendingCategories,
        taxExpenditures,
      };
    },

    syncToLocalStorage() {
      if (this.legacySavePreserved || this._suspendPersistence) return false;
      try {
        this.isSaving = true;
        return budgetPersistence.save({
          ...this.budgetInputs(),
          simpleAutoBalanceActive: this.simpleAutoBalanceActive,
          expandedGroups: this.expandedGroups,
          budgetGoals: this.budgetGoals,
          goalStatus: this.goalStatus,
          badges: FEATURES.BADGES ? this.badges : [],
          lastBadgeUpdate: this.lastBadgeUpdate,
          activePreset: this.activePreset
        });
      } catch (error) {
        console.error("Error saving budget to localStorage:", error);
        return false;
      } finally {
        this.isSaving = false;
      }
    },

    initializeBudget() {
      this.initializeStore();
    },

    // Only restore editable inputs. Bases, limits, fixed costs and calculated
    // amounts always come from the current model, never browser storage.
    restoreBudgetInputs(saved) {
      let validInputs = true;
      const valid = (value, min, max) => {
        if (value === undefined) return false;
        if (Number.isFinite(value) && value >= min && value <= max) return true;
        validInputs = false;
        return false;
      };
      if (!isCompatibleFiscalPayload(saved)) {
        validInputs = false;
      }
      const year = this.availableFiscalYears.some(option => option.value === saved.currentYear)
        ? saved.currentYear
        : this.currentYear;
      if (saved.currentYear !== undefined && year !== saved.currentYear) validInputs = false;
      this.applyFiscalYear(year, { resetControls: true });
      for (const [id, source] of Object.entries(this.revenueSources)) {
        const rate = saved.revenueSources?.[id]?.rate;
        if (!source.adjustable) {
          source.rate = RELATIVE_FACTOR_NEUTRAL;
          continue;
        }
        source.rate = valid(rate, source.minRate, source.maxRate) ? rate : this.getDefaultRate(id);
        source.adjustmentFactor = source.rate;
      }
      const restoreFactor = (category, input) => {
        const factor = input?.adjustmentFactor;
        // Manual cuts can go to zero, below the automatic adjustment floor.
        if (category.adjustable === false) {
          category.adjustmentFactor = RELATIVE_FACTOR_NEUTRAL;
          return;
        }
        if (valid(factor, 0, this.autoBalanceConfig.maxSpendingFactor)) category.adjustmentFactor = factor;
      };
      for (const [id, category] of Object.entries(this.spendingCategories)) {
        const input = saved.spendingCategories?.[id];
        if (category.isGroup) {
          for (const [key, child] of Object.entries(category.children)) {
            restoreFactor(child, input?.children?.[key]);
          }
        } else {
          restoreFactor(category, input);
        }
      }
      for (const [id, expenditure] of Object.entries(this.taxExpenditures)) {
        const factor = saved.taxExpenditures?.[id]?.adjustmentFactor;
        if (valid(factor, expenditure.minAdjustment, expenditure.maxAdjustment)) {
          expenditure.adjustmentFactor = factor;
        }
      }
      this.rebuildBudgetAmounts();
      return validInputs;
    },

    restoreFromSavedState(saved) {
      this.restoreBudgetInputs(saved);
      for (const id of Object.keys(this.expandedGroups)) {
        if (typeof saved.expandedGroups?.[id] === 'boolean') this.expandedGroups[id] = saved.expandedGroups[id];
      }
      if (typeof saved.activePreset === 'string') this.activePreset = saved.activePreset;
      if (saved.budgetGoals) this.updateBudgetGoals(saved.budgetGoals);
      this.simpleAutoBalanceActive = saved.simpleAutoBalanceActive === true;
      // Loading a recipient's budget must not rewrite or renew their save.
      this.updateBadges({ persist: false });
    },

    rebuildBudgetAmounts() {
      for (const [id, source] of Object.entries(this.revenueSources)) {
        source.amount = revenueLeafAmount(source);
        this.updateRevenueSourceAdjustedAmount(id);
      }
      this.lastRevenueSourceUpdate = Date.now();
      this.lastTaxExpenditureUpdate = Date.now();
    },

    getDefaultRate() {
      return RELATIVE_FACTOR_NEUTRAL;
    },

    updateTaxExpenditureAdjustment: wrapStoreAction(
      function(expenditureId, adjustment) {
        try {
          const expenditure = this.taxExpenditures[expenditureId];
          if (!expenditure) return;

          const numAdjustment = Number(adjustment) || 0;
          const clampedAdjustment = Math.max(-100, Math.min(100, numAdjustment));
          
          // Track the change before updating
          const oldAdjustment = expenditure.adjustmentFactor || 0;

          // Calculate the revenue impact with explicit number conversion
          const netAmount = Number(expenditure.netAmount) || 0;
          const revenueImpact = -1 * netAmount * (clampedAdjustment / 100);

          console.log(`Updating tax expenditure ${expenditureId} to ${clampedAdjustment}%, impact: ${revenueImpact}B, batch mode: ${this.isBatchUpdateInProgress}`);

          // Update the tax expenditure immutably
          this.taxExpenditures = {
            ...this.taxExpenditures,
            [expenditureId]: {
              ...expenditure,
              adjustmentFactor: clampedAdjustment,
              revenueImpact: isNaN(revenueImpact) ? 0 : revenueImpact
            }
          };

          // Update the linked revenue source
          if (expenditure.linkedRevenueSource) {
            this.updateRevenueSourceAdjustedAmount(expenditure.linkedRevenueSource);
          }
          
          // Track the change
          this.trackTaxExpenditureChange(expenditureId, oldAdjustment, clampedAdjustment);

          // Only update timestamps if not in batch mode
          if (!this.isBatchUpdateInProgress) {
            if (this.simpleAutoBalanceActive) this.autoBalanceBudget();
            // Signal update
            this.lastUpdate = Date.now();
            this.lastTaxExpenditureUpdate = Date.now();
            
            // Signal that sentiment update is needed
            this.setSentimentUpdateRequired(true);
            
            // Sync to localStorage
            this.syncToLocalStorage();
          }
        } catch (e) {
          console.error(`Error updating tax expenditure ${expenditureId}:`, e);
        }
      },
      budgetValidationSchemas.taxExpenditureAdjustment,
      'updateTaxExpenditureAdjustment'
    ),

    updateLinkedRevenueSource(expenditureId) {
      try {
        const expenditure = this.taxExpenditures[expenditureId];
        if (!expenditure) {
          console.error(`Tax expenditure not found: ${expenditureId}`);
          return;
        }

        // Calculate impact and update the linked revenue source
        if (expenditure.linkedRevenueSource) {
          this.updateRevenueSourceAdjustedAmount(expenditure.linkedRevenueSource);
        }
      } catch (e) {
        console.error(`Error updating linked revenue source for ${expenditureId}:`, e);
      }
    },

    updateRevenueSourceAdjustedAmount(revSourceId) {
      try {
        const source = this.revenueSources[revSourceId];
        if (!source) {
          console.error(`Revenue source not found: ${revSourceId}`);
          return;
        }
        
        // Tax-expenditure coefficients are disabled. Keep signed historical amounts.
        const totalImpact = 0;
        const sourceAmount = revenueLeafAmount(source);
        const adjustedAmount = sourceAmount;
        
        this.revenueSources = {
          ...this.revenueSources,
          [revSourceId]: {
            ...source,
            adjustedAmount: isNaN(adjustedAmount) ? sourceAmount : adjustedAmount,
            expenditureImpact: isNaN(totalImpact) ? 0 : totalImpact
          }
        };
        
        // Signal update
        this.lastUpdate = Date.now();
        
        console.log(`Updated revenue source ${revSourceId}: base amount ${sourceAmount}B, tax impact ${totalImpact}B, adjusted ${adjustedAmount}B`);
      } catch (e) {
        console.error(`Error updating revenue source ${revSourceId}:`, e);
      }
    },

    updateRevenueSourceAmount: wrapStoreAction(
      function(sourceId, newAmount) {
        try {
          const source = this.revenueSources[sourceId];
          if (!source) {
            console.error(`Revenue source not found: ${sourceId}`);
            return;
          }
          
          // Convert to number explicitly and handle invalid values
          const numAmount = Number(newAmount);
          if (isNaN(numAmount)) {
            console.error(`Invalid amount provided for ${sourceId}: ${newAmount}`);
            return;
          }
          
          // Create a new revenue source object with updated values
          const updatedSource = {
            ...source,
            amount: numAmount,
            adjustedAmount: numAmount
          };
          
          // Calculate the new rate based on the base value
          if (source.base) {
            const baseValue = Number(source.base) || 1; // Prevent division by zero
            updatedSource.rate = numAmount / baseValue;
          }
          
          // Update the revenue source immutably
          this.revenueSources = {
            ...this.revenueSources,
            [sourceId]: updatedSource
          };
          
          // Update adjusted amount to account for tax expenditures
          this.updateRevenueSourceAdjustedAmount(sourceId);
          
          // Signal update
          this.lastUpdate = Date.now();
          
          // Sync to localStorage
          this.syncToLocalStorage();
          
          console.log(`Updated revenue source ${sourceId} amount to ${numAmount}B`);
        } catch (e) {
          console.error(`Error updating revenue source amount for ${sourceId}:`, e);
        }
      },
      budgetValidationSchemas.revenueSourceAmount,
      'updateRevenueSourceAmount'
    ),
    
    /**
     * Alternative method name for backward compatibility - delegates to setRevenueRate
     * @deprecated Use setRevenueRate instead
     */
    updateRevenueSourceRate(sourceId, newRate) {
      return this.setRevenueRate(sourceId, newRate);
    },

    resetTaxExpenditures() {
      // Reset tax expenditures immutably
      const resetExpenditures = {};
      for (const expId in this.taxExpenditures) {
        const exp = this.taxExpenditures[expId];
        resetExpenditures[expId] = {
          ...exp,
          adjustmentFactor: 0,
          revenueImpact: 0,
          adjustmentPercent: 0,
          adjustedAmount: exp.baseAmount
        };
      }
      this.taxExpenditures = resetExpenditures;
      this.lastTaxExpenditureUpdate = Date.now();

      // Update all revenue sources to reflect reset expenditures
      for (const sourceId in this.revenueSources) {
        this.updateRevenueSourceAdjustedAmount(sourceId);
      }

      // Signal update and recalculate totals
      this.lastUpdate = Date.now();
      this.recalculateTotals();
      
      // Update badges after tax expenditures are reset
      this.updateBadges();
      
      console.log('Reset all tax expenditures to 0');
    },

    updateBadges({ persist = true } = {}) {
      if (!FEATURES.BADGES) {
        this.badges = [];
        this.lastBadgeUpdate = Date.now();
        if (persist) this.syncToLocalStorage();
        return;
      }
      // Get the budget data in the format expected by the badge engine
      const budgetData = this.budgetDataForBadges;
      
      console.log('%c[STORE DEBUG] updateBadges called', 'background: #e74c3c; color: white; padding: 2px 5px; border-radius: 3px;');
      console.log('Active preset in store:', this.activePreset);
      console.log('Budget data for badges:', budgetData);
      
      // CRITICAL FIX: Ensure we're passing the activePreset correctly
      // The activePreset must be a string, not undefined or null
      const presetKey = this.activePreset || null;
      
      console.log('%c[STORE DEBUG] Calling getBudgetBadges with preset:', 'color: #e67e22;', presetKey);
      
      // Get the earned badges using the getBudgetBadges function, passing the active preset
      const earnedBadges = getBudgetBadges(budgetData, presetKey);
      
      console.log('%c[STORE DEBUG] Earned badges:', 'color: #2ecc71;', earnedBadges.map(b => b.title));
      
      // Update the badges state
      this.badges = [...earnedBadges]; // Use spread operator to ensure reactivity
      this.lastBadgeUpdate = Date.now();
      
      // Force a UI update by triggering a reactive property
      this.$patch({ lastBadgeUpdate: Date.now() });
      
      if (persist) this.syncToLocalStorage();
    },
    
    // Internal method that performs the actual recalculation
    _performRecalculation() {
      // Prevent recursive calls
      if (this._isRecalculating) {
        return;
      }
      
      this._isRecalculating = true;
      this._lastRecalculationTime = Date.now();
      
      try {
        // Update all revenue sources to reflect current tax expenditures
        Object.keys(this.revenueSources).forEach((id) => {
          this.updateRevenueSourceAdjustedAmount(id);
        });
        
        // Update the reactive triggers to force component updates
        this.lastTaxExpenditureUpdate = Date.now();
        this.lastRevenueSourceUpdate = Date.now();
        
        // Balance before computing status and saving the new totals.
        if (this.simpleAutoBalanceActive) this.autoBalanceBudget();

        // Update the goal status if goals are enabled
        if (this.budgetGoals.enabled) {
          this.updateGoalStatus();
        }
        
        // Update badges based on current budget
        this.updateBadges();
        
        // If auto-balance is active, attempt to balance the budget
        if (this.autoBalanceActive) {
          this.autoBalanceBudgetForGoal();
        }
        
        // Check for deficit/surplus limits
        const currentSurplus = this.surplus;
        if (currentSurplus > 50) {
          console.warn(`Surplus exceeds $50B limit: $${currentSurplus.toFixed(1)}B`);
        } else if (currentSurplus < -50) {
          console.warn(`Deficit exceeds $50B limit: $${-currentSurplus.toFixed(1)}B`);
        }
      } finally {
        this._isRecalculating = false;
      }
    },

    // Change tracking actions
    addBudgetChange(type, category, itemId, itemName, oldValue, newValue, description = null, dollarImpact = null) {
      console.log('%c[CHANGE DEBUG] addBudgetChange called:', 'background: #2ecc71; color: white; padding: 2px 5px;', {
        type,
        category,
        itemId,
        itemName,
        oldValue,
        newValue,
        dollarImpact,
        changeHistoryLength: this.changeHistory.length
      });

      // Deduplicate: keep only one entry per (type + itemId)
      const existingIndex = this.changeHistory.findIndex(
        (c) => c.type === type && c.itemId === itemId
      );
      if (existingIndex !== -1) {
        console.log('%c[CHANGE DEBUG] Dedup: removing existing change for same item', 'background: #f1c40f; color: black; padding: 2px 5px;', {
          removedId: this.changeHistory[existingIndex]?.id,
          removedType: this.changeHistory[existingIndex]?.type,
          removedItemId: this.changeHistory[existingIndex]?.itemId,
        });
        this.changeHistory.splice(existingIndex, 1);
      }

      const change = new ChangeRecord(type, category, itemId, itemName, oldValue, newValue, description, dollarImpact);

      console.log('%c[CHANGE DEBUG] Created ChangeRecord:', 'background: #9b59b6; color: white; padding: 2px 5px;', {
        id: change.id,
        type: change.type,
        category: change.category,
        description: change.description,
        amount: change.amount,
        dollarImpact: change.dollarImpact,
        hasGetDisplayAmount: typeof change.getDisplayAmount === 'function'
      });
      
      // Add to beginning of array
      this.changeHistory.unshift(change);
      
      // Maintain max history size
      if (this.changeHistory.length > this.maxChangeHistorySize) {
        this.changeHistory = this.changeHistory.slice(0, this.maxChangeHistorySize);
      }
      
      // Increment version for reactivity
      this.changeHistoryVersion++;
      
      console.log('%c[CHANGE DEBUG] Change added to history:', 'background: #34495e; color: white; padding: 2px 5px;', {
        newHistoryLength: this.changeHistory.length,
        newHistoryVersion: this.changeHistoryVersion
      });
      
      devLog(`Added budget change: ${change.description}`);
    },

    trackRevenueChange(sourceId, oldRate, newRate) {
      console.log('%c[CHANGE DEBUG] trackRevenueChange called:', 'background: #e74c3c; color: white; padding: 2px 5px;', {
        sourceId,
        oldRate,
        newRate,
        rateDiff: newRate - oldRate,
        threshold: 0.001,
        willTrack: Math.abs(newRate - oldRate) >= 0.001
      });
      
      const source = this.revenueSources[sourceId];
      if (!source) {
        console.warn('%c[CHANGE DEBUG] Revenue source not found:', 'background: #e67e22; color: white; padding: 2px 5px;', sourceId);
        return;
      }
      
      const category = REVENUE_CATEGORY_MAP[sourceId] || CHANGE_CATEGORIES.OTHER_REVENUE;
      const dollarImpact = source.base * (newRate - oldRate);
      
      console.log('%c[CHANGE DEBUG] Revenue change details:', 'background: #3498db; color: white; padding: 2px 5px;', {
        sourceName: source.name,
        category,
        base: source.base,
        dollarImpact,
        isBatchMode: this.isBatchUpdateInProgress,
        REVENUE_CATEGORY_MAP: REVENUE_CATEGORY_MAP[sourceId]
      });
      
      // FIXED: Pass rates for correct descriptions, but calculate dollar impact correctly
      this.addBudgetChange(
        CHANGE_TYPES.REVENUE,
        category,
        sourceId,
        source.name,
        oldRate * 100,  // Relative factor as a percentage of the official actual
        newRate * 100,
        null,           // Auto-generate description
        dollarImpact    // Dollar impact as separate field
      );
    },

    trackSpendingChange(categoryId, oldFactor, newFactor) {
      // Find the category name and base amount
      let categoryName = 'Unknown Category';
      let category = CHANGE_CATEGORIES.MAIN_SPENDING;
      let baseAmount = 0;
      
      // Search in main categories
      Object.values(this.spendingCategories).forEach((cat) => {
        if (cat.id === categoryId && !cat.isGroup) {
          categoryName = cat.displayNameEn || cat.name;
          baseAmount = cat.baseAmount || 0;  // Get base amount for dollar calculation
          category = SPENDING_CATEGORY_MAP[categoryId] || CHANGE_CATEGORIES.MAIN_SPENDING;
        }
      });
      
      // Search in group children
      Object.values(this.spendingCategories)
        .filter((cat) => cat.isGroup && cat.children)
        .forEach((group) => {
          const child = Object.values(group.children).find((c) => c.id === categoryId);
          if (child) {
            categoryName = child.displayNameEn || child.name;
            baseAmount = child.baseAmount || 0;  // Get base amount for dollar calculation
            category = SPENDING_CATEGORY_MAP[categoryId] || CHANGE_CATEGORIES.MAIN_SPENDING;
          }
        });
      
      // FIXED: Pass factors (for percentage description) and calculate dollar impact
      const dollarImpact = baseAmount * (newFactor - oldFactor);
      
      this.addBudgetChange(
        CHANGE_TYPES.SPENDING,
        category,
        categoryId,
        categoryName,
        oldFactor * 100,  // Convert to percentage for display
        newFactor * 100,  // Convert to percentage for display
        null,             // Auto-generate description
        dollarImpact      // Actual dollar impact
      );
    },

    trackTaxExpenditureChange(expenditureId, oldAdjustment, newAdjustment) {
      const expenditure = this.taxExpenditures[expenditureId];
      if (!expenditure) return;

      // Compute dollar impact on revenue: increasing tax expenditures reduces revenue
      const adjDelta = (newAdjustment || 0) - (oldAdjustment || 0);
      const base = Number(expenditure.netAmount) || 0;
      const dollarImpact = -1 * base * (adjDelta / 100);

      this.addBudgetChange(
        CHANGE_TYPES.TAX_EXPENDITURE,
        CHANGE_CATEGORIES.TAX_CREDITS,
        expenditureId,
        expenditure.name,
        oldAdjustment,
        newAdjustment,
        null,
        dollarImpact
      );
    },

    trackPresetApplication(presetKey, presetLabel) {
      this.addBudgetChange(
        CHANGE_TYPES.PRESET,
        CHANGE_CATEGORIES.SYSTEM_ACTIONS,
        presetKey,
        `Applied Preset: ${presetLabel}`,
        0,
        0,
        `Applied "${presetLabel}" preset configuration`
      );
    },

    trackEducationalScenario(request = {}) {
      const kind = request.kind || 'scenario';
      const label = kind === 'actual'
        ? 'Official actuals'
        : kind === 'balance'
          ? 'Educational balance scenario'
          : kind === 'singleLine'
            ? 'Educational single-line scenario'
            : 'Educational scenario';
      this.addBudgetChange(
        CHANGE_TYPES.PRESET,
        CHANGE_CATEGORIES.SYSTEM_ACTIONS,
        `educational_${kind}`,
        label,
        0,
        0,
        `Applied ${label.toLowerCase()} to the selected official actuals`,
      );
    },

    trackRestoredFactorChanges(previousInputs) {
      if (!previousInputs) return;
      for (const [id, source] of Object.entries(this.revenueSources)) {
        if (!source.adjustable) continue;
        const oldRate = previousInputs.revenueSources?.[id]?.rate;
        if (!Number.isFinite(oldRate) || Math.abs(source.rate - oldRate) < 0.001) continue;
        this.trackRevenueChange(id, oldRate, source.rate);
      }
      for (const category of Object.values(this.spendingCategories)) {
        const items = category.isGroup ? Object.values(category.children || {}) : [category];
        for (const item of items) {
          if (item.adjustable === false) continue;
          const previous = category.isGroup
            ? previousInputs.spendingCategories?.[category.id]?.children?.[item.id]?.adjustmentFactor
            : previousInputs.spendingCategories?.[item.id]?.adjustmentFactor;
          if (!Number.isFinite(previous) || Math.abs(item.adjustmentFactor - previous) < 0.001) continue;
          this.trackSpendingChange(item.id, previous, item.adjustmentFactor);
        }
      }
    },

    trackAutoBalance() {
      this.addBudgetChange(
        CHANGE_TYPES.AUTO_BALANCE,
        CHANGE_CATEGORIES.SYSTEM_ACTIONS,
        'auto_balance',
        'Auto-Balance Applied',
        0,
        0,
        'Budget automatically balanced'
      );
    },

    trackBudgetReset() {
      this.addBudgetChange(
        CHANGE_TYPES.RESET,
        CHANGE_CATEGORIES.SYSTEM_ACTIONS,
        'budget_reset',
        'Budget Reset',
        0,
        0,
        'Budget reset to default values'
      );
    },

    clearChangeHistory() {
      this.changeHistory = [];
      this.changeHistoryVersion++;
      devLog('Cleared change history');
    },

    getChangesByCategory() {
      console.log('%c[CHANGE DEBUG] getChangesByCategory called:', 'background: #16a085; color: white; padding: 2px 5px;', {
        totalChanges: this.changeHistory.length,
        historyVersion: this.changeHistoryVersion
      });
      
      const grouped = {};
      
      this.changeHistory.forEach(change => {
        if (!grouped[change.category]) {
          grouped[change.category] = [];
        }
        grouped[change.category].push(change);
      });
      
      console.log('%c[CHANGE DEBUG] Changes grouped by category:', 'background: #8e44ad; color: white; padding: 2px 5px;', {
        categories: Object.keys(grouped),
        categoryCounts: Object.entries(grouped).map(([cat, changes]) => ({
          category: cat,
          count: changes.length
        }))
      });
      
      return grouped;
    },

    getRecentChanges(count = 10) {
      return this.changeHistory.slice(0, count);
    },

    getChangesByType(type) {
      return this.changeHistory.filter(change => change.type === type);
    },

    getChangesSummary() {
      const revenueChanges = this.getChangesByType(CHANGE_TYPES.REVENUE);
      const spendingChanges = this.getChangesByType(CHANGE_TYPES.SPENDING);
      const taxExpenditureChanges = this.getChangesByType(CHANGE_TYPES.TAX_EXPENDITURE);
      
      return {
        totalRevenueChange: revenueChanges.reduce((sum, change) => sum + (change.dollarImpact || 0), 0),
        totalSpendingChange: spendingChanges.reduce((sum, change) => sum + (change.dollarImpact || 0), 0),
        totalTaxExpenditureChange: taxExpenditureChanges.reduce((sum, change) => sum + change.amount, 0),
        changeCount: this.changeHistory.length,
        lastChange: this.changeHistory[0] || null
      };
    },

    // Add debounced localStorage sync
    debouncedSyncToLocalStorage: debounce(function() {
      this.syncToLocalStorage();
    }, 500), // Longer delay for localStorage operations
  },
});
