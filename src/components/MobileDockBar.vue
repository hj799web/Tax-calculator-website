<template>
  <div
    v-if="isMobile"
    class="dockbar"
  >
    <p
      class="fiscal-balance"
      aria-live="polite"
    >
      {{ balanceText }}
    </p>
    <button
      class="pill fi-button fi-button--outline"
      type="button"
      @click="openChanges"
    >
      <span
        class="material-icons"
        aria-hidden="true"
      >history</span>
      <span class="label">{{ t('mobileDock.label') }}</span>
      <span
        v-if="count"
        class="count"
      >({{ count }})</span>
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useMobileDock } from '@/composables/useMobileDock'
import { useBudgetSimulatorStore } from '@/domains/budget'
import { useI18n } from '@/i18n'
import { fiscalBalanceKind, formatFiscalAmount } from '@/domains/budget/utils/overviewDisplay.js'

const { t } = useI18n()
const { isMobile, openChanges } = useMobileDock()
const budget = useBudgetSimulatorStore()
const count = computed(() => budget.changeHistory?.length || 0)
const balanceText = computed(() => {
  const unavailable = t('simulator.portfolioExplorer.unavailable', 'Unavailable')
  const value = Number.isFinite(budget.totalRevenue) && Number.isFinite(budget.totalSpending) ? budget.surplus : null
  const kind = fiscalBalanceKind(value)
  if (kind === 'unavailable') return unavailable
  const label = kind === 'balanced'
    ? t('simulator.overview.labels.balanced', 'Balanced')
    : kind === 'surplus'
      ? t('mobileDock.surplus', 'Surplus')
      : t('mobileDock.deficit', 'Deficit')
  return `${label} ${formatFiscalAmount(value, unavailable, true)}`
})
</script>

<style scoped>
.dockbar {
  position: fixed; left: 8px; right: 8px;
  bottom: calc(env(safe-area-inset-bottom) + 8px);
  display: flex; gap: 8px; justify-content: center; align-items: center;
  z-index: 2000;
}
.pill {
  min-width: 0;
  min-height: 44px;
  max-width: 100%;
}
.pill .material-icons { font-size: 18px; }
.label { white-space: normal; }
.count { color: var(--fi-muted-text, #505D68); }
@media (min-width: 1025px) {
  .dockbar { display: none; }
}
</style>
