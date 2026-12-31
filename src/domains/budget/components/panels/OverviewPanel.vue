<template>
  <div class="overview">
    <section
      class="overview-balance"
      aria-labelledby="overview-balance-title"
    >
      <span
        id="overview-balance-title"
        class="label"
      >{{ balanceLabel }}</span>
      <strong class="fi-number">{{ fmtB(Math.abs(budget.surplus)) }}</strong>
      <p class="overview-note">
        {{ t('simulator.overview.simulatedNote', 'Simulated budget for the selected fiscal year. Amounts use the existing simulator totals.') }}
      </p>
    </section>

    <header class="kpi-header fi-metric-grid">
      <div class="kpi fi-metric">
        <span class="label fi-metric__label">{{ t('simulator.overview.labels.totalRevenue') }}</span>
        <strong class="fi-metric__value fi-number">{{ fmtB(budget.totalRevenue) }}</strong>
      </div>
      <div class="kpi fi-metric">
        <span class="label fi-metric__label">{{ t('simulator.overview.labels.totalSpending') }}</span>
        <strong class="fi-metric__value fi-number">{{ fmtB(budget.totalSpending) }}</strong>
      </div>
      <div class="kpi fi-metric">
        <span class="label fi-metric__label">{{ t('simulator.overview.labels.debtServicing') }}</span>
        <strong class="fi-metric__value fi-number">{{ fmtB(budget.debtServicing) }}</strong>
      </div>
      <div class="kpi fi-metric">
        <span class="label fi-metric__label">{{ t('simulator.overview.labels.surplusDeficit') }}</span>
        <strong
          class="fi-metric__value fi-number"
          :class="{ neg: deficit > 0, pos: deficit <= 0 }"
        >{{ fmtB(deficit) }}</strong>
      </div>
      <div class="kpi fi-metric">
        <span class="label fi-metric__label">{{ t('simulator.overview.labels.closingDebt', 'Closing accumulated deficit') }}</span>
        <strong class="fi-metric__value fi-number">{{ fmtB(budget.currentDebt) }}</strong>
      </div>
    </header>

    <section
      class="overview-compare fi-panel"
      aria-labelledby="overview-compare-title"
    >
      <h3 id="overview-compare-title">
        {{ t('simulator.overview.compareTitle', 'Official reference and simulated budget') }}
      </h3>
      <table>
        <thead>
          <tr>
            <th scope="col">
              {{ t('simulator.overview.columns.measure', 'Measure') }}
            </th>
            <th scope="col">
              {{ t('simulator.overview.columns.reference', 'Official reference') }}
            </th>
            <th scope="col">
              {{ t('simulator.overview.columns.simulated', 'Simulated budget') }}
            </th>
            <th scope="col">
              {{ t('simulator.overview.columns.change', 'Change') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              {{ t('simulator.overview.labels.totalRevenue') }}
            </th>
            <td :data-label="t('simulator.overview.columns.reference', 'Official reference')">
              {{ fmtB(budget.baselineRevenue) }}
            </td>
            <td :data-label="t('simulator.overview.columns.simulated', 'Simulated budget')">
              {{ fmtB(budget.totalRevenue) }}
            </td>
            <td :data-label="t('simulator.overview.columns.change', 'Change')">
              {{ fmtChange(budget.additionalRevenue) }}
            </td>
          </tr>
          <tr>
            <th scope="row">
              {{ t('simulator.overview.labels.budgetaryBalance', 'Budgetary balance') }}
            </th>
            <td :data-label="t('simulator.overview.columns.reference', 'Official reference')">
              {{ formatSignedBalance(referenceBalance) }}
            </td>
            <td :data-label="t('simulator.overview.columns.simulated', 'Simulated budget')">
              {{ formatSignedBalance(budget.surplus) }}
            </td>
            <td :data-label="t('simulator.overview.columns.change', 'Change')">
              {{ fmtChange(balanceChange) }}
            </td>
          </tr>
          <tr>
            <th scope="row">
              {{ t('simulator.overview.labels.closingDebt', 'Closing accumulated deficit') }}
            </th>
            <td :data-label="t('simulator.overview.columns.reference', 'Official reference')">
              {{ fmtB(referenceDebt) }}
            </td>
            <td :data-label="t('simulator.overview.columns.simulated', 'Simulated budget')">
              {{ fmtB(budget.currentDebt) }}
            </td>
            <td :data-label="t('simulator.overview.columns.change', 'Change')">
              {{ fmtChange(debtChange) }}
            </td>
          </tr>
          <tr>
            <th scope="row">
              {{ t('simulator.overview.labels.debtToGdp', 'Debt-to-GDP') }}
            </th>
            <td :data-label="t('simulator.overview.columns.reference', 'Official reference')">
              {{ publishedRatio }}
            </td>
            <td :data-label="t('simulator.overview.columns.simulated', 'Simulated budget')">
              {{ t('simulator.portfolioExplorer.unavailable', 'Unavailable') }}
            </td>
            <td :data-label="t('simulator.overview.columns.change', 'Change')">
              {{ t('simulator.portfolioExplorer.unavailable', 'Unavailable') }}
            </td>
          </tr>
        </tbody>
      </table>
      <p class="overview-note">
        {{ t('simulator.overview.referenceNote', 'The official reference is the published actual for the selected year. The simulated budget starts from those actuals. A simulated debt-to-GDP ratio is not published, so that comparison stays unavailable.') }}
      </p>
      <p class="overview-note">
        {{ t('simulator.overview.tradeoffNote', 'Raising one revenue or spending line changes the budgetary balance unless another line moves by the same amount. These figures describe the arithmetic of the selected actuals. They are not a forecast or a policy recommendation.') }}
      </p>
    </section>

    <section class="mini-projections fi-panel">
      <p class="kind">
        {{ t('simulator.referenceProjection.historicalTitle', 'Historical actual') }}
      </p>
      <p>
        {{ budget.formattedFiscalYear }}
        ·
        {{ t('simulator.referenceProjection.publishedRatio', 'Published debt-to-GDP') }}
        {{ publishedRatio }}
      </p>
      <p class="kind">
        {{ t('simulator.referenceProjection.forecastTitle', 'Published forecast') }}
      </p>
      <p>
        2026-27 {{ formatBalance(publishedFirst.signedBalance) }}
        ·
        2030-31 {{ t('simulator.referenceProjection.debt', 'Closing debt') }}
        {{ formatAmount(publishedLast.closingFederalDebt) }}
        ·
        {{ publishedLast.publishedDebtToGdpPercent.toFixed(1) }}%
      </p>
      <p
        v-if="planStore.hasEdits"
        class="kind"
      >
        {{ t('simulator.referenceProjection.planTitle', 'Illustrative plan') }}
      </p>
      <p v-if="planStore.hasEdits">
        2026-27 {{ formatBalance(planFirst.signedBalance) }}
        ·
        2030-31 {{ t('simulator.referenceProjection.debt', 'Closing debt') }}
        {{ formatAmount(planLast.closingFederalDebt) }}
        ·
        {{ planLast.debtToGdpPercent.toFixed(1) }}%
      </p>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { useI18n } from '@/i18n';
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator';
import { useProjectionPlanStore } from '@/domains/budget/store/projectionPlan.js';

const budget = useBudgetSimulatorStore();
const planStore = useProjectionPlanStore();
const { t } = useI18n();
onMounted(() => planStore.initialize());

const deficit = computed(() => Number(budget.totalSpending || 0) - Number(budget.totalRevenue || 0));
const publishedFirst = computed(() => planStore.publishedYears[0]);
const publishedLast = computed(() => planStore.publishedYears[4]);
const planFirst = computed(() => planStore.years[0]);
const planLast = computed(() => planStore.years[4]);
const referenceBalance = computed(() => Number(budget.fiscalIndicators?.actualSignedBalance) || 0);
const referenceDebt = computed(() => Number(budget.fiscalIndicators?.closingDebt) || 0);
const balanceChange = computed(() => Number(budget.surplus || 0) - referenceBalance.value);
const debtChange = computed(() => Number(budget.currentDebt || 0) - referenceDebt.value);
const publishedRatio = computed(() => {
  const ratio = budget.publishedDebtToGdpRatio;
  return Number.isFinite(ratio) ? `${Number(ratio).toFixed(1)}%` : t('simulator.portfolioExplorer.unavailable', 'Unavailable');
});
const balanceLabel = computed(() => (
  Number(budget.surplus) >= 0
    ? t('simulator.overview.labels.simulatedSurplus', 'Simulated surplus')
    : t('simulator.overview.labels.simulatedDeficit', 'Simulated deficit')
));

function fmtB(n) { return `$${Number(n || 0).toFixed(1)}B`; }
function formatAmount(value) { return `$${Number(value).toFixed(1)}B`; }
function fmtChange(value) {
  const amount = Number(value) || 0;
  const rounded = Number(amount.toFixed(1));
  if (rounded === 0) return '$0.0B';
  const sign = rounded > 0 ? '+' : '-';
  return `${sign}$${Math.abs(rounded).toFixed(1)}B`;
}
function formatSignedBalance(value) {
  const amount = Number(value) || 0;
  const label = amount >= 0
    ? t('simulator.referenceProjection.surplus', 'Surplus')
    : t('simulator.referenceProjection.deficit', 'Deficit');
  return `${label} $${Math.abs(amount).toFixed(1)}B`;
}
function formatBalance(value) {
  const amount = Number(value);
  const label = amount >= 0
    ? t('simulator.referenceProjection.surplus', 'Surplus')
    : t('simulator.referenceProjection.deficit', 'Deficit');
  return `${label} $${Math.abs(amount).toFixed(1)}B`;
}
</script>

<style scoped>
.overview { display: grid; gap: 14px; }
.kpi-header { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; }
.kpi { background: transparent; border: 0; border-bottom: 1px solid var(--fi-stone); border-radius: 0; padding: 10px 0; box-shadow: none; }
.kpi .label { display: block; font-size: .8rem; color: var(--fi-muted-text); margin-bottom: 4px; }
.kpi strong { font-size: 1.05rem; color: var(--fi-midnight); }
.neg { color: var(--fi-error); }
.pos { color: var(--fi-success); }
.mini-projections, .overview-compare { border: 1px solid var(--fi-stone); border-radius: var(--fi-radius); padding: 12px; background: var(--fi-surface); display: grid; gap: 6px; box-shadow: none; }
.mini-projections p, .overview-compare h3 { margin: 0; }
.overview-compare h3 { font-family: var(--fi-font-ui); font-size: 1rem; font-weight: 600; }
.kind { font-size: .8rem; color: var(--fi-muted-text); }
</style>
