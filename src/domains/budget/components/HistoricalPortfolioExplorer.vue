<template>
  <section class="portfolio-explorer fi-panel">
    <h3>
      {{ i18nText('simulator.portfolioExplorer.title', 'Historical portfolio spending') }}
    </h3>
    <p>
      {{ i18nText('simulator.portfolioExplorer.intro', 'These official portfolio totals are a historical view of the same spending. They are not added to the simulated budget.') }}
    </p>
    <p class="explorer-note">
      {{ i18nText('simulator.portfolioExplorer.comparability', 'Portfolio names and boundaries change by year, so these figures are not a constant-scope time series.') }}
    </p>
    <p
      v-if="!yearRecord"
      class="explorer-note"
    >
      {{ i18nText('simulator.portfolioExplorer.unavailable', 'Portfolio detail is unavailable for this year.') }}
    </p>
    <div
      v-else
      class="explorer-table-wrap fi-table-wrap"
    >
      <table class="fi-table">
        <thead>
          <tr>
            <th>{{ i18nText('simulator.portfolioExplorer.portfolio', 'Portfolio') }}</th>
            <th class="fi-num">
              {{ i18nText('simulator.portfolioExplorer.total', 'Total historical spending') }}
            </th>
            <th class="fi-num">
              {{ i18nText('simulator.portfolioExplorer.otherExpenses', 'Other program expenses') }}
            </th>
            <th class="fi-num">
              {{ i18nText('simulator.portfolioExplorer.majorTransfers', 'Major transfers') }}
            </th>
            <th class="fi-num">
              {{ i18nText('simulator.portfolioExplorer.otherTransfers', 'Other transfers') }}
            </th>
            <th class="fi-num">
              {{ i18nText('simulator.portfolioExplorer.debtCharges', 'Debt charges') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in yearRecord.ministries"
            :key="row.id"
          >
            <td>{{ locale === 'fr' ? row.nameFr : row.name }}</td>
            <td class="fi-num">
              {{ formatMillions(row.totalExpenses) }}
            </td>
            <td class="fi-num">
              {{ formatMillions(row.otherExpenses) }}
            </td>
            <td class="fi-num">
              {{ formatMillions(row.majorTransfers) }}
            </td>
            <td class="fi-num">
              {{ formatMillions(row.otherTransfersAsPublished) }}
            </td>
            <td class="fi-num">
              {{ formatMillions(row.publicDebtCharges) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="explorer-note">
      {{ i18nText('simulator.portfolioExplorer.transferNote', 'Other transfers in this table can overlap amounts already counted elsewhere. They are shown for historical context only.') }}
    </p>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from '@/i18n';
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator';
import { getPortfolioYear } from '@/domains/budget/data/fiscalModel.js';

const budget = useBudgetSimulatorStore();
const { t, locale } = useI18n();
const i18nText = (key, fallback = '') => {
  const value = t(key);
  return value === key ? fallback : value;
};

const yearRecord = computed(() => getPortfolioYear(budget.currentYear));

function formatMillions(value) {
  if (value === null || value === undefined) {
    return i18nText('simulator.portfolioExplorer.unavailable', 'Unavailable');
  }
  const billions = Number(value) / 1000;
  const oneDecimal = Number(billions.toFixed(1));
  const decimals = (Math.abs(billions) < 0.05 && billions !== 0)
    || (Math.abs(billions) < 1 && Math.abs(billions - oneDecimal) >= 0.0005)
    ? 3
    : 1;
  const formatted = Math.abs(billions).toFixed(decimals);
  return billions < 0 ? `$-${formatted}B` : `$${formatted}B`;
}
</script>

<style scoped>
.portfolio-explorer {
  display: grid;
  gap: 8px;
}
.portfolio-explorer h3 {
  margin: 0;
  font-family: var(--fi-font-ui);
  font-size: var(--fi-text-lg);
  font-weight: 600;
  color: var(--fi-midnight);
}
.portfolio-explorer p {
  margin: 0;
  color: #4a5568;
  font-size: 0.9rem;
  line-height: 1.45;
}
.explorer-note {
  font-size: 0.85rem;
}
.explorer-table-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}
th, td {
  padding: 0.4rem 0.5rem;
  border-bottom: 1px solid var(--fi-stone);
  text-align: right;
  white-space: nowrap;
}
th:first-child, td:first-child {
  text-align: left;
  white-space: normal;
}
</style>
