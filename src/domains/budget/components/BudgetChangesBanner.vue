<template>
  <div 
    class="budget-changes-banner fi-banner"
    :class="{ 'banner-collapsed': isCollapsed, 'no-changes': !hasChanges }"
  >
    <!-- Banner Header -->
    <div
      class="banner-header"
      role="button"
      tabindex="0"
      :aria-expanded="(!isCollapsed).toString()"
      :aria-label="t('simulator.budgetChangesBanner.title')"
      @click="toggleCollapse"
      @keydown.enter.prevent="toggleCollapse"
      @keydown.space.prevent="toggleCollapse"
    >
      <div class="banner-title">
        <i class="material-icons">history</i>
        <span>{{ t('simulator.budgetChangesBanner.title') }}</span>
        <span class="change-count">({{ changeCount }})</span>
      </div>
      <div class="banner-controls">
        <button 
          class="clear-btn"
          type="button"
          :aria-label="t('simulator.budgetChangesBanner.tooltips.clearAll')"
          :title="t('simulator.budgetChangesBanner.tooltips.clearAll')"
          @click.stop="clearChanges"
        >
          <i class="material-icons">clear_all</i>
        </button>
        <button 
          class="collapse-btn"
          type="button"
          :aria-expanded="(!isCollapsed).toString()"
          :aria-label="isCollapsed ? t('simulator.common.expand') : t('simulator.common.collapse')"
          :title="isCollapsed ? t('simulator.common.expand') : t('simulator.common.collapse')"
          @click.stop="toggleCollapse"
        >
          <i class="material-icons">{{ isCollapsed ? 'expand_less' : 'expand_more' }}</i>
        </button>
      </div>
    </div>

    <!-- Change history can collapse; current totals stay visible. -->
    <div
      v-if="!isCollapsed"
      class="banner-content"
    >
      <!-- No Changes State -->
      <div
        v-if="!hasChanges"
        class="no-changes-content"
      >
        <div class="no-changes-icon">
          <i class="material-icons">timeline</i>
        </div>
        <div class="no-changes-message">
          <p>{{ t('simulator.budgetChangesBanner.empty.title') }}</p>
          <p class="no-changes-subtitle">
            {{ t('simulator.budgetChangesBanner.empty.subtitle') }}
          </p>
        </div>
      </div>

      <!-- Changes Content -->
      <div v-else>
        <!-- Category Tabs -->
        <div class="category-tabs">
          <button 
            v-for="(changes, category) in changesByCategory"
            :key="category"
            class="category-tab"
            :class="{ 'active': activeCategory === category }"
            @click="activeCategory = category"
          >
            {{ translateCategory(category) }}
            <span class="tab-count">({{ changes.length }})</span>
          </button>
        </div>

        <!-- Changes List -->
        <div class="changes-list">
          <div 
            v-for="change in recentChanges" 
            :key="change.id"
            class="change-item"
          >
            <div class="change-header">
              <i 
                class="material-icons change-icon"
                :style="{ color: change.getChangeColor() }"
              >
                {{ change.getChangeIcon() }}
              </i>
              <span class="change-name">{{ displayChangeName(change) }}</span>
              <span class="change-time">{{ formatTime(change.timestamp) }}</span>
            </div>
            <div class="change-details">
              <div class="change-description">
                {{ displayChangeDescription(change) }}
              </div>
              <div 
                class="change-amount"
                :class="change.getDisplayAmount() >= 0 ? 'positive-change' : 'negative-change'"
              >
                {{ change.getDisplayAmount() >= 0 ? '+' : '' }}${{ formatAmount(Math.abs(change.getDisplayAmount())) }}B
              </div>
            </div>
          </div>
        </div>

        <!-- Summary -->
        <div class="changes-summary">
          <div class="summary-item">
            <span class="summary-label">{{ t('simulator.budgetChangesBanner.summary.revenue') }}</span>
            <span 
              class="summary-value"
              :class="summary.totalRevenueChange >= 0 ? 'positive' : 'negative'"
            >
              {{ summary.totalRevenueChange >= 0 ? '+' : '' }}${{ formatAmount(Math.abs(summary.totalRevenueChange)) }}B
            </span>
          </div>
          <div class="summary-item">
            <span class="summary-label">{{ t('simulator.budgetChangesBanner.summary.spending') }}</span>
            <span 
              class="summary-value"
              :class="summary.totalSpendingChange >= 0 ? 'positive' : 'negative'"
            >
              {{ summary.totalSpendingChange >= 0 ? '+' : '' }}${{ formatAmount(Math.abs(summary.totalSpendingChange)) }}B
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Budget Totals Section -->
    <div class="budget-totals">
      <div class="totals-header">
        <i class="material-icons">analytics</i>
        <span>{{ t('simulator.budgetChangesBanner.totals.title') }}</span>
      </div>
      <div class="totals-grid">
        <div class="total-item">
          <span class="total-label">{{ t('simulator.common.totalRevenue') }}</span>
          <span class="total-value revenue">
            ${{ formatAmount(budgetStore.totalRevenue) }}B
          </span>
        </div>
        <div class="total-item">
          <span class="total-label">{{ t('simulator.common.totalSpending') }}</span>
          <span class="total-value spending">
            ${{ formatAmount(budgetStore.totalSpending) }}B
          </span>
        </div>
        <div class="total-item">
          <span class="total-label">
            {{ budgetStore.surplus >= 0 ? 'Surplus' : 'Deficit' }}
          </span>
          <span 
            class="total-value"
            :class="budgetStore.surplus >= 0 ? 'surplus' : 'deficit'"
          >
            {{ budgetStore.surplus >= 0 ? '+' : '' }}${{ formatAmount(Math.abs(budgetStore.surplus)) }}B
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useBudgetSimulatorStore } from '../store/budgetSimulator.js';
import { useI18n, getCategoryName } from '@/i18n';

export default {
  name: 'BudgetChangesBanner',
  props: {
    maxRecentChanges: {
      type: Number,
      default: 10
    }
  },
  setup(props) {
    const budgetStore = useBudgetSimulatorStore();
    const { t, locale } = useI18n();
    const isCollapsed = ref(false);
    const activeCategory = ref('All');

    const categoryLabelKeys = {
      'All': 'simulator.budgetChangesBanner.categories.all',
      'Income Taxes': 'simulator.budgetChangesBanner.categories.incomeTaxes',
      'Consumption Taxes': 'simulator.budgetChangesBanner.categories.consumptionTaxes',
      'Other Revenue': 'simulator.budgetChangesBanner.categories.otherRevenue',
      'Main Spending': 'simulator.budgetChangesBanner.categories.mainSpending',
      'Loans & Investments': 'simulator.budgetChangesBanner.categories.loansInvestments',
      'Government Operations': 'simulator.budgetChangesBanner.categories.governmentOperations',
      'Tax Credits & Deductions': 'simulator.budgetChangesBanner.categories.taxCredits',
      'System Actions': 'simulator.budgetChangesBanner.categories.systemActions'
    };

    const translateCategory = (category) => {
      const key = categoryLabelKeys[category];
      return key ? t(key) : category;
    };

    const findSpendingItem = (itemId) => {
      for (const category of Object.values(budgetStore.spendingCategories || {})) {
        if (category.id === itemId) return category;
        const child = category.children?.[itemId]
          || Object.values(category.children || {}).find(entry => entry.id === itemId);
        if (child) return child;
      }
      return null;
    };

    const displayChangeName = (change) => {
      const categoryType = change.type === 'revenue' ? 'revenue' : 'spending';
      const translated = getCategoryName(change.itemId, categoryType);
      if (translated) return translated;
      const item = findSpendingItem(change.itemId);
      if (item?.displayNameEn || item?.displayNameFr) {
        return locale.value === 'fr'
          ? (item.displayNameFr || item.displayNameEn)
          : (item.displayNameEn || item.displayNameFr);
      }
      return change.itemName;
    };

    const displayChangeDescription = (change) => {
      const name = displayChangeName(change);
      if (change.itemName && change.description?.startsWith(change.itemName)) {
        return `${name}${change.description.slice(change.itemName.length)}`;
      }
      return change.description;
    };

    // Reactive computed properties
    const hasChanges = computed(() => {
      budgetStore.changeHistoryVersion; // Reactive dependency
      const result = budgetStore.changeHistory.length > 0;
      
      console.log('%c[BANNER DEBUG] hasChanges computed:', 'background: #d35400; color: white; padding: 2px 5px;', {
        hasChanges: result,
        historyLength: budgetStore.changeHistory.length,
        historyVersion: budgetStore.changeHistoryVersion
      });
      
      return result;
    });

    const changeCount = computed(() => {
      budgetStore.changeHistoryVersion; // Reactive dependency
      return budgetStore.changeHistory.length;
    });

    const recentChanges = computed(() => {
      // Reactive dependencies
      budgetStore.changeHistoryVersion; 
      const selected = activeCategory.value;

      // Filter by active category (or show all)
      let list = budgetStore.changeHistory;
      if (selected && selected !== 'All') {
        list = list.filter(c => c.category === selected);
      }

      const pinned = list.filter(change => change.itemId?.startsWith('priorities_quiz_'));
      const regular = list.filter(change => !change.itemId?.startsWith('priorities_quiz_'));
      const ordered = [...pinned, ...regular];

      const limited = ordered.slice(0, props.maxRecentChanges);

      console.log('%c[BANNER DEBUG] Recent changes computed (filtered):', 'background: #1abc9c; color: white; padding: 2px 5px;', {
        activeCategory: selected,
        shownCount: limited.length,
        historyVersion: budgetStore.changeHistoryVersion,
        totalHistory: budgetStore.changeHistory.length
      });

      return limited;
    });

    const changesByCategory = computed(() => {
      budgetStore.changeHistoryVersion; // Reactive dependency
      const grouped = budgetStore.getChangesByCategory();
      const result = { 'All': budgetStore.changeHistory, ...grouped };
      
      console.log('%c[BANNER DEBUG] Changes by category computed:', 'background: #8e44ad; color: white; padding: 2px 5px;', {
        categories: Object.keys(result),
        categoryCounts: Object.entries(result).map(([cat, changes]) => ({
          category: cat,
          count: changes.length
        }))
      });
      
      return result;
    });

    const summary = computed(() => {
      budgetStore.changeHistoryVersion; // Reactive dependency
      return budgetStore.getChangesSummary();
    });

    // Methods
    const toggleCollapse = () => {
      isCollapsed.value = !isCollapsed.value;
    };

    const clearChanges = () => {
      budgetStore.clearChangeHistory();
    };

    const formatTime = (timestamp) => {
      const now = Date.now();
      const diff = now - timestamp;
      
      if (diff < 60000) return 'Just now';
      if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
      if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
      return `${Math.floor(diff / 86400000)}d ago`;
    };

    const formatAmount = (amount) => amount.toFixed(1);

    // Lifecycle
    onMounted(() => {
      console.log('%c[BANNER DEBUG] BudgetChangesBanner mounted:', 'background: #2c3e50; color: white; padding: 2px 5px;', {
        budgetStoreExists: !!budgetStore,
        initialHistoryLength: budgetStore.changeHistory.length,
        initialHistoryVersion: budgetStore.changeHistoryVersion
      });
      
      // Set initial active category
      if (Object.keys(changesByCategory.value).length > 0) {
        activeCategory.value = 'All';
      }
    });

    onUnmounted(() => {
      // Cleanup if needed
    });

    return {
      budgetStore,
      t,
      isCollapsed,
      activeCategory,
      hasChanges,
      changeCount,
      recentChanges,
      changesByCategory,
      summary,
      toggleCollapse,
      clearChanges,
      formatTime,
      formatAmount,
      translateCategory,
      displayChangeName,
      displayChangeDescription
    };
  }
};
</script>

<style scoped>
.budget-changes-banner {
  position: relative;
  top: auto;
  bottom: auto;
  right: auto;
  left: auto;
  transform: none;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto 12px;
  max-height: none;
  background: var(--fi-surface);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  box-shadow: none;
  /* Stay below the sticky panel tabs so a tall in-flow banner cannot cover them. */
  z-index: 1;
  transition: all 0.3s ease;
  overflow: hidden;
}

.banner-collapsed {
  max-height: none;
}

.banner-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  color: var(--fg);
  cursor: pointer;
  user-select: none;
}

.banner-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 14px;
}

.banner-title i {
  font-size: 18px;
}

.change-count {
  opacity: 0.8;
  font-size: 12px;
}

.banner-controls {
  display: flex;
  gap: 8px;
}

.clear-btn,
.collapse-btn {
  background: none;
  border: none;
  color: var(--fg);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: background-color 0.2s ease;
}

.clear-btn:hover,
.collapse-btn:hover {
  background: rgba(34, 211, 238, 0.12);
}

.banner-content {
  height: 280px;
  max-height: 280px;
  overflow-y: auto;
}

.category-tabs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
  gap: 6px;
  padding: 12px 16px 8px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  max-height: 160px;
  overflow-y: auto;
}

.category-tab {
  background: none;
  border: none;
  padding: 4px 10px;
  border-radius: 16px;
  font-size: 10px;
  font-weight: 500;
  color: #666;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
  min-height: 24px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.category-tab:hover {
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.category-tab.active {
  background: var(--accent);
  color: #001018;
}

.tab-count {
  opacity: 0.7;
  font-size: 9px;
  margin-left: 3px;
}

.changes-list {
  padding: 8px 16px;
}

.change-item {
  padding: 12px;
  margin-bottom: 8px;
  background: rgba(0, 0, 0, 0.02);
  border-radius: 8px;
  border-left: 3px solid #667eea;
}

.change-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.change-icon {
  font-size: 16px;
}

.change-name {
  font-weight: 600;
  font-size: 13px;
  color: #333;
  flex: 1;
}

.change-time {
  font-size: 11px;
  color: #999;
}

.change-details {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.change-description {
  font-size: 12px;
  color: #666;
  flex: 1;
}

.change-amount {
  font-weight: 600;
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 4px;
}

.positive-change {
  color: #27ae60;
  background: rgba(39, 174, 96, 0.1);
}

.negative-change {
  color: #e74c3c;
  background: rgba(231, 76, 60, 0.1);
}

.changes-summary {
  padding: 12px 16px;
  border-top: 1px solid rgba(0, 0, 0, 0.1);
  background: rgba(0, 0, 0, 0.02);
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.summary-item:last-child {
  margin-bottom: 0;
}

.summary-label {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.summary-value {
  font-size: 12px;
  font-weight: 600;
}

.summary-value.positive {
  color: #27ae60;
}

.summary-value.negative {
  color: #e74c3c;
}

/* Scrollbar styling */
.banner-content::-webkit-scrollbar {
  width: 6px;
}

.banner-content::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 3px;
}

.banner-content::-webkit-scrollbar-thumb {
  background: rgba(102, 126, 234, 0.3);
  border-radius: 3px;
}

.banner-content::-webkit-scrollbar-thumb:hover {
  background: rgba(102, 126, 234, 0.5);
}

/* No Changes State */
.no-changes-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 280px;
  padding: 40px 20px;
  text-align: center;
  color: #666;
}

.no-changes-icon {
  margin-bottom: 16px;
}

.no-changes-icon i {
  font-size: 48px;
  color: #ddd;
}

.no-changes-message p {
  margin: 0 0 8px 0;
  font-size: 14px;
  font-weight: 500;
}

.no-changes-subtitle {
  font-size: 12px !important;
  color: #999 !important;
  font-weight: 400 !important;
}

/* Banner state classes */
.no-changes {
  opacity: 0.8;
}

/* Budget Totals Section */
.budget-totals {
  border-top: 1px solid rgba(0, 0, 0, 0.1);
  padding: 16px;
  background: rgba(248, 250, 252, 0.8);
}

.totals-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-weight: 600;
  font-size: 12px;
  color: #374151;
}

.totals-header i {
  font-size: 16px;
  color: #6b7280;
}

.totals-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}

.total-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 6px;
  border: 1px solid rgba(0, 0, 0, 0.05);
}

.total-label {
  font-size: 11px;
  font-weight: 500;
  color: #6b7280;
}

.total-value {
  font-size: 12px;
  font-weight: 600;
}

.total-value.revenue {
  color: #059669;
}

.total-value.spending {
  color: #dc2626;
}

.total-value.surplus {
  color: #059669;
}

.total-value.deficit {
  color: #dc2626;
}

/* Responsive design */
@media (max-width: 768px) {
  .budget-changes-banner {
    width: 100%;
    left: auto;
    right: auto;
    top: auto;
    bottom: auto;
    transform: none;
    position: relative;
  }
  
  .category-tabs {
    padding: 8px 12px 6px;
    max-height: 120px;
    grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
    gap: 4px;
  }
  
  .category-tab {
    font-size: 9px;
    padding: 3px 8px;
    min-height: 20px;
  }
  
  .tab-count {
    font-size: 8px;
    margin-left: 2px;
  }
  
  .changes-list {
    padding: 6px 12px;
  }
  
  .change-item {
    padding: 10px;
  }

  .budget-totals {
    padding: 12px;
  }

  .totals-header {
    font-size: 11px;
    margin-bottom: 10px;
  }

  .total-item {
    padding: 6px 10px;
  }

  .total-label {
    font-size: 10px;
  }

  .total-value {
    font-size: 11px;
  }
}
</style>
