<template>
  <div class="analysis">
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
import HistoricalPortfolioExplorer from '@/domains/budget/components/HistoricalPortfolioExplorer.vue';

const AsyncChartsPanel = defineAsyncComponent({
  loader: () => import('@/domains/budget/components/BudgetChartsPanel.vue'),
  loadingComponent: { template: '<div style="padding:12px">Loading charts…</div>' },
  errorComponent: { template: '<div style="padding:12px;color:#b91c1c">Failed to load charts</div>' },
});
</script>

<style scoped>
.analysis { display: grid; gap: 12px; }
.charts, .projections, .explorer { border: 1px solid var(--fi-stone); border-radius: var(--fi-radius); padding: 12px; background: var(--fi-surface); }
</style>
