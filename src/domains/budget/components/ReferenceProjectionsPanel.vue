<template>
  <div class="panel-container reference-projections">
    <h3>{{ t('simulator.referenceProjection.title', 'Five-year outlook') }}</h3>
    <p class="note">
      {{ t('simulator.referenceProjection.intro', 'Historical actuals, the published Budget 2026 forecast, and an illustrative plan are shown separately. Editing a historical year does not rewrite the official opening debt or the published forecast.') }}
    </p>

    <section class="kind-block">
      <h4>{{ t('simulator.referenceProjection.historicalTitle', 'Historical actual') }}</h4>
      <p>
        {{ t('simulator.referenceProjection.historicalBody', '2025-26 closing accumulated deficit') }}:
        <strong>${{ historicalClose.toFixed(3) }}B</strong>
        ·
        {{ t('simulator.referenceProjection.publishedRatio', 'Published debt-to-GDP') }}
        <strong>{{ historicalRatio.toFixed(1) }}%</strong>
      </p>
      <p class="note">
        {{ t('simulator.referenceProjection.gdpVintageNote', 'Published Fiscal Reference Table ratios stay official. The later Statistics Canada GDP extract is stored separately and is not used to replace those ratios.') }}
      </p>
    </section>

    <section class="kind-block">
      <h4>
        {{ planStore.hasEdits
          ? t('simulator.referenceProjection.planTitle', 'Illustrative plan')
          : t('simulator.referenceProjection.forecastTitle', 'Published forecast') }}
      </h4>
      <p class="note">
        {{ t('simulator.referenceProjection.interestNote', 'Additional borrowing interest is not included. Public debt charges follow the published path.') }}
      </p>
      <table class="reference-proj-table">
        <thead>
          <tr>
            <th>{{ t('simulator.referenceProjection.fiscalYear', 'Fiscal year') }}</th>
            <th>{{ t('simulator.referenceProjection.kind', 'Kind') }}</th>
            <th>{{ t('simulator.referenceProjection.revenue', 'Revenue') }}</th>
            <th>{{ t('simulator.referenceProjection.expense', 'Expense') }}</th>
            <th>{{ t('simulator.referenceProjection.balance', 'Balance') }}</th>
            <th>{{ t('simulator.referenceProjection.debt', 'Closing debt') }}</th>
            <th>{{ t('simulator.referenceProjection.gdp', 'GDP') }}</th>
            <th>{{ t('simulator.referenceProjection.ratio', 'Debt/GDP') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="year in planStore.years"
            :key="year.fiscalYearEnd"
          >
            <td>{{ label(year.fiscalYearEnd) }}</td>
            <td>{{ kindLabel(year.kind) }}</td>
            <td>{{ formatAmount(year.revenue) }}</td>
            <td>{{ formatAmount(year.totalExpense) }}</td>
            <td>{{ formatBalance(year.signedBalance) }}</td>
            <td>{{ formatAmount(year.closingFederalDebt) }}</td>
            <td>${{ year.nominalGdp }}B</td>
            <td>{{ year.debtToGdpPercent.toFixed(1) }}%</td>
          </tr>
        </tbody>
      </table>
      <p class="note">
        {{ t('simulator.referenceProjection.roundingNote', 'Published rounded totals can differ from the signed balance by 0.1 billion. The published balance is preserved.') }}
      </p>
    </section>

    <section class="kind-block">
      <h4>{{ t('simulator.referenceProjection.controlsTitle', 'Illustrative plan controls') }}</h4>
      <p class="note">
        {{ t('simulator.referenceProjection.controlsIntro', 'Enter constant nominal dollar changes. A recurring amount applies every year unless a year override, including zero, replaces it.') }}
      </p>
      <div class="control-grid">
        <label>
          {{ t('simulator.referenceProjection.line', 'Line') }}
          <select v-model="selectedLine">
            <option
              v-for="line in lines"
              :key="line.id"
              :value="line.id"
            >
              {{ line.label }}
            </option>
          </select>
        </label>
        <label>
          {{ t('simulator.referenceProjection.scope', 'Scope') }}
          <select v-model="scope">
            <option value="recurring">{{ t('simulator.referenceProjection.recurring', 'Recurring') }}</option>
            <option value="annual">{{ t('simulator.referenceProjection.oneOff', 'One year') }}</option>
          </select>
        </label>
        <label v-if="scope === 'annual'">
          {{ t('simulator.referenceProjection.fiscalYear', 'Fiscal year') }}
          <select v-model="selectedYear">
            <option
              v-for="year in forecastYears"
              :key="year"
              :value="year"
            >
              {{ label(year) }}
            </option>
          </select>
        </label>
        <label>
          {{ t('simulator.referenceProjection.delta', 'Change, CAD billions') }}
          <input
            v-model="deltaInput"
            type="number"
            step="0.1"
          >
        </label>
      </div>
      <div class="actions">
        <button
          type="button"
          @click="applyDelta"
        >
          {{ t('simulator.referenceProjection.apply', 'Apply change') }}
        </button>
        <button
          type="button"
          @click="clearYear"
        >
          {{ t('simulator.referenceProjection.clearYear', 'Clear year override') }}
        </button>
        <button
          type="button"
          @click="planStore.clearPlan()"
        >
          {{ t('simulator.referenceProjection.clearPlan', 'Clear plan') }}
        </button>
      </div>
      <p
        v-if="planStore.notice"
        class="error"
        role="status"
      >
        {{ noticeText }}
      </p>
    </section>

    <section class="kind-block">
      <h4>{{ t('simulator.referenceProjection.carryTitle', 'Carry historical edits') }}</h4>
      <p class="note">
        {{ t('simulator.referenceProjection.carryIntro', 'Historical 2025-26 edits stay in that year unless you confirm a carry-forward. Official opening debt remains the published 2025-26 close.') }}
      </p>
      <button
        type="button"
        :disabled="budgetStore.currentYear !== 2026"
        @click="carryForward"
      >
        {{ t('simulator.referenceProjection.carryAction', 'Preview and carry 2025-26 edits') }}
      </button>
      <p
        v-if="budgetStore.currentYear !== 2026"
        class="note"
      >
        {{ t('simulator.referenceProjection.carryYearNote', 'Select 2025-26 to carry historical edits. Earlier years remain historical exercises.') }}
      </p>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from '@/i18n';
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator.js';
import { useProjectionPlanStore } from '@/domains/budget/store/projectionPlan.js';
import {
  ADJUSTABLE_PROGRAM_LINES,
  ADJUSTABLE_REVENUE_LINES,
  FORECAST_YEARS,
  fiscalYearLabel,
} from '@/domains/budget/data/projectionModel.js';
import economicReference from '@/domains/budget/data/economicReference2026.json';

const { t } = useI18n();
const budgetStore = useBudgetSimulatorStore();
const planStore = useProjectionPlanStore();
onMounted(() => planStore.initialize());

const historical = economicReference.historical.find(year => year.fiscalYearEnd === 2026);
const historicalClose = historical.closingFederalDebtMillions / 1000;
const historicalRatio = historical.publishedDebtToGdpPercent;
const forecastYears = FORECAST_YEARS;
const selectedLine = ref('revenue:personalIncomeTax');
const scope = ref('recurring');
const selectedYear = ref(2027);
const deltaInput = ref('0');

const lines = computed(() => [
  ...ADJUSTABLE_REVENUE_LINES.map(id => ({
    id: `revenue:${id}`,
    type: 'revenue',
    lineId: id,
    label: t(`simulator.referenceProjection.lines.${id}`, id),
  })),
  ...ADJUSTABLE_PROGRAM_LINES.map(id => ({
    id: `program:${id}`,
    type: 'program',
    lineId: id,
    label: t(`simulator.referenceProjection.lines.${id}`, id),
  })),
]);

const noticeText = computed(() => {
  if (planStore.notice === 'unsupported') {
    return t('simulator.referenceProjection.unsupportedCarry', 'Some historical edits cannot be mapped to a forecast line.');
  }
  if (planStore.notice === 'historicalYear') {
    return t('simulator.referenceProjection.carryYearNote', 'Select 2025-26 to carry historical edits. Earlier years remain historical exercises.');
  }
  return planStore.notice;
});

function currentLine() {
  return lines.value.find(line => line.id === selectedLine.value) || lines.value[0];
}
function label(year) {
  return fiscalYearLabel(year);
}
function kindLabel(kind) {
  return kind === 'illustrativePlan'
    ? t('simulator.referenceProjection.planTitle', 'Illustrative plan')
    : t('simulator.referenceProjection.forecastTitle', 'Published forecast');
}
function formatAmount(value) {
  return `$${Number(value).toFixed(1)}B`;
}
function formatBalance(value) {
  const amount = Number(value);
  const labelText = amount >= 0
    ? t('simulator.referenceProjection.surplus', 'Surplus')
    : t('simulator.referenceProjection.deficit', 'Deficit');
  return `${labelText} $${Math.abs(amount).toFixed(1)}B`;
}
function applyDelta() {
  const line = currentLine();
  planStore.updateDelta({
    scope: scope.value,
    year: selectedYear.value,
    type: line.type,
    id: line.lineId,
    value: deltaInput.value,
  });
}
function clearYear() {
  const line = currentLine();
  planStore.updateDelta({
    scope: 'annual',
    year: selectedYear.value,
    type: line.type,
    id: line.lineId,
    value: null,
  });
}
function carryForward() {
  const preview = planStore.previewCarryForward(budgetStore);
  if (!preview.allowed) {
    planStore.notice = preview.reason;
    return;
  }
  if (preview.unsupported.length) {
    const omit = window.confirm(t(
      'simulator.referenceProjection.omitUnsupported',
      'Some historical edits cannot be mapped. Carry only the supported dollar changes?',
    ));
    if (!omit) {
      planStore.notice = 'unsupported';
      return;
    }
  }
  const confirmed = window.confirm(t(
    'simulator.referenceProjection.carryConfirm',
    'Carry the selected 2025-26 dollar changes into the illustrative plan? Official opening debt will stay unchanged.',
  ));
  if (!confirmed) return;
  planStore.applyCarryForward(budgetStore, { omitUnsupported: true });
}
</script>

<style scoped>
.panel-container { display: grid; gap: 14px; }
.kind-block { display: grid; gap: 8px; padding: 12px; border: 1px solid #e5e7eb; border-radius: 12px; background: #fff; overflow-x: auto; }
h3, h4 { margin: 0; color: #111827; }
h3 { font-size: 1rem; }
h4 { font-size: 0.95rem; }
.note { margin: 0; color: #4b5563; line-height: 1.5; }
.reference-proj-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
.reference-proj-table th, .reference-proj-table td { padding: 8px 10px; text-align: left; border-bottom: 1px solid #e5e7eb; }
.control-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
label { display: grid; gap: 4px; font-size: 0.85rem; color: #374151; }
select, input { padding: 6px 8px; border: 1px solid #d1d5db; border-radius: 8px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
button { padding: 6px 10px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; color: #111827; }
button:hover { background: #f3f4f6; color: #111827; }
button:disabled { color: #6b7280; background: #f9fafb; }
.error { margin: 0; color: #b91c1c; }
</style>
