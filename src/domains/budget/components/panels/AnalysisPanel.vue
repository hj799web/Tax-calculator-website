<template>
  <div class="analysis">
    <p class="analysis-note">
      {{ t('simulator.analysis.note', 'Charts compare the simulated budget with the selected year’s official actuals. Historical observations, published projections, and hypothetical simulations stay labelled separately. Signed amounts and missing values keep their existing definitions.') }}
    </p>
    <section class="charts">
      <AsyncChartsPanel />
    </section>
    <section class="explorer">
      <HistoricalPortfolioExplorer />
    </section>
    <!-- Multi-year projections moved to Projections and Assumptions tabs -->
  </div>
</template>

<script setup>
import { defineAsyncComponent } from 'vue';
import { useI18n } from '@/i18n';
import HistoricalPortfolioExplorer from '@/domains/budget/components/HistoricalPortfolioExplorer.vue';

const { t } = useI18n();

const AsyncChartsPanel = defineAsyncComponent({
  loader: () => import('@/domains/budget/components/BudgetChartsPanel.vue'),
  loadingComponent: { template: '<div style="padding:12px">Loading charts…</div>' },
  errorComponent: { template: '<div style="padding:12px;color:#b91c1c">Failed to load charts</div>' },
});
</script>

<style scoped>
.analysis { display: grid; gap: 12px; min-width: 0; max-width: 100%; }
.charts, .projections, .explorer { min-width: 0; max-width: 100%; border: 1px solid var(--fi-stone); border-radius: var(--fi-radius); padding: 12px; background: var(--fi-surface); }
@media (max-width: 600px) {
  .charts, .projections, .explorer { padding: 4px; }
}
</style>
