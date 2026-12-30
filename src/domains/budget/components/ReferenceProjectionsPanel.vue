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
      <h4>{{ t('simulator.referenceProjection.statcanTitle', 'Revised Statistics Canada GDP') }}</h4>
      <p class="note">
        {{ t('simulator.referenceProjection.statcanIntro', 'These recomputed ratios use the 2026-11-30 Statistics Canada GDP extract. They are shown beside the official Fiscal Reference Table ratios and do not replace them.') }}
      </p>
      <table class="statcan-gdp-table fi-table">
        <thead>
          <tr>
            <th>{{ t('simulator.referenceProjection.fiscalYear', 'Fiscal year') }}</th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.calendarYear', 'Calendar year') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.revisedGdp', 'Revised GDP') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.publishedRatio', 'Published debt-to-GDP') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.recomputedRatio', 'Recomputed debt-to-GDP') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="year in gdpComparison"
            :key="year.fiscalYearEnd"
          >
            <td>{{ year.fiscalYear }}</td>
            <td class="fi-num">
              {{ year.calendarYear }}
            </td>
            <td class="fi-num">
              ${{ (year.revisedNominalGdpMillions / 1000).toFixed(3) }}B
            </td>
            <td class="fi-num">
              {{ year.publishedDebtToGdpPercent.toFixed(1) }}%
            </td>
            <td class="fi-num">
              {{ year.recomputedDebtToGdpPercent.toFixed(4) }}% ({{ year.recomputedDebtToGdpPercent.toFixed(1) }}%)
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="kind-block">
      <h4>{{ t('simulator.referenceProjection.forecastTitle', 'Published forecast') }}</h4>
      <p class="note">
        {{ t('simulator.referenceProjection.interestNote', 'Additional borrowing interest is not included. Public debt charges follow the published path.') }}
      </p>
      <table class="reference-proj-table fi-table">
        <thead>
          <tr>
            <th>{{ t('simulator.referenceProjection.fiscalYear', 'Fiscal year') }}</th>
            <th>{{ t('simulator.referenceProjection.kind', 'Kind') }}</th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.revenue', 'Revenue') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.expense', 'Expense') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.balance', 'Balance') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.debt', 'Closing debt') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.gdp', 'GDP') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.ratio', 'Debt/GDP') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="year in planStore.publishedYears"
            :key="year.fiscalYearEnd"
          >
            <td>{{ label(year.fiscalYearEnd) }}</td>
            <td>{{ kindLabel(year.kind) }}</td>
            <td class="fi-num">
              {{ formatAmount(year.revenue) }}
            </td>
            <td class="fi-num">
              {{ formatAmount(year.totalExpense) }}
            </td>
            <td class="fi-num">
              {{ formatBalance(year.signedBalance) }}
            </td>
            <td class="fi-num">
              {{ formatAmount(year.closingFederalDebt) }}
            </td>
            <td class="fi-num">
              ${{ year.nominalGdp }}B
            </td>
            <td class="fi-num">
              {{ year.debtToGdpPercent.toFixed(1) }}%
            </td>
          </tr>
        </tbody>
      </table>
      <p class="note">
        {{ t('simulator.referenceProjection.roundingNote', 'Published rounded totals can differ from the signed balance by 0.1 billion. The published balance is preserved.') }}
      </p>
    </section>

    <section
      v-if="planStore.hasEdits"
      class="kind-block"
    >
      <h4>{{ t('simulator.referenceProjection.planTitle', 'Illustrative plan') }}</h4>
      <p class="note">
        {{ planStore.plan.interestMode === 'incrementalProxy'
          ? t('simulator.referenceProjection.proxyLimitation', 'The optional incremental interest proxy is an illustrative sensitivity. Existing public debt charges stay on the published path. Only opening cumulative incremental debt bears the published 10-year rate. There is no same-year feedback, and maturity structure is omitted.')
          : t('simulator.referenceProjection.interestNote', 'Additional borrowing interest is not included. Public debt charges follow the published path.') }}
      </p>
      <table class="plan-proj-table fi-table">
        <thead>
          <tr>
            <th>{{ t('simulator.referenceProjection.fiscalYear', 'Fiscal year') }}</th>
            <th>{{ t('simulator.referenceProjection.kind', 'Kind') }}</th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.revenue', 'Revenue') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.expense', 'Expense') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.balance', 'Balance') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.debt', 'Closing debt') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.gdp', 'GDP') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.referenceProjection.ratio', 'Debt/GDP') }}
            </th>
            <th
              v-if="planStore.plan.interestMode === 'incrementalProxy'"
              class="fi-num"
            >
              {{ t('simulator.referenceProjection.incrementalInterest', 'Incremental interest') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="year in planStore.years"
            :key="year.fiscalYearEnd"
          >
            <td>{{ label(year.fiscalYearEnd) }}</td>
            <td>{{ kindLabel(year.kind) }}</td>
            <td class="fi-num">
              {{ formatAmount(year.revenue) }}
            </td>
            <td class="fi-num">
              {{ formatAmount(year.totalExpense) }}
            </td>
            <td class="fi-num">
              {{ formatBalance(year.signedBalance) }}
            </td>
            <td class="fi-num">
              {{ formatAmount(year.closingFederalDebt) }}
            </td>
            <td class="fi-num">
              ${{ year.nominalGdp }}B
            </td>
            <td class="fi-num">
              {{ year.debtToGdpPercent.toFixed(1) }}%
            </td>
            <td
              v-if="planStore.plan.interestMode === 'incrementalProxy'"
              class="fi-num"
            >
              {{ formatAmount(year.incrementalInterest) }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="kind-block">
      <h4>{{ t('simulator.referenceProjection.controlsTitle', 'Illustrative plan controls') }}</h4>
      <p class="note">
        {{ t('simulator.referenceProjection.controlsIntro', 'Enter constant nominal dollar changes. A recurring amount applies every year unless a year override, including zero, replaces it.') }}
      </p>
      <label class="proxy-toggle">
        <input
          class="fi-check-input"
          type="checkbox"
          :checked="planStore.plan.interestMode === 'incrementalProxy'"
          @change="toggleProxy"
        >
        {{ t('simulator.referenceProjection.proxyToggle', 'Include the optional incremental interest proxy') }}
      </label>
      <p class="note">
        {{ t('simulator.referenceProjection.proxyLimitation', 'The optional incremental interest proxy is an illustrative sensitivity. Existing public debt charges stay on the published path. Only opening cumulative incremental debt bears the published 10-year rate. There is no same-year feedback, and maturity structure is omitted.') }}
      </p>
      <div class="control-grid">
        <label>
          {{ t('simulator.referenceProjection.line', 'Line') }}
          <select
            v-model="selectedLine"
            class="fi-select"
          >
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
          <select
            v-model="scope"
            class="fi-select"
          >
            <option value="recurring">{{ t('simulator.referenceProjection.recurring', 'Recurring') }}</option>
            <option value="annual">{{ t('simulator.referenceProjection.oneOff', 'One year') }}</option>
          </select>
        </label>
        <label v-if="scope === 'annual'">
          {{ t('simulator.referenceProjection.fiscalYear', 'Fiscal year') }}
          <select
            v-model="selectedYear"
            class="fi-select"
          >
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
            class="fi-input fi-input-numeric"
            type="number"
            step="0.1"
          >
        </label>
      </div>
      <div class="actions">
        <button
          type="button"
          class="fi-button"
          @click="applyDelta"
        >
          {{ t('simulator.referenceProjection.apply', 'Apply change') }}
        </button>
        <button
          type="button"
          class="fi-button fi-button--outline"
          @click="clearYear"
        >
          {{ t('simulator.referenceProjection.clearYear', 'Clear year override') }}
        </button>
        <button
          type="button"
          class="fi-button fi-button--danger"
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
        class="fi-button fi-button--outline"
        :disabled="budgetStore.currentYear !== 2026"
        @click="showCarryPreview"
      >
        {{ t('simulator.referenceProjection.carryAction', 'Preview and carry 2025-26 edits') }}
      </button>
      <p
        v-if="budgetStore.currentYear !== 2026"
        class="note"
      >
        {{ t('simulator.referenceProjection.carryYearNote', 'Select 2025-26 to carry historical edits. Earlier years remain historical exercises.') }}
      </p>
      <div
        v-if="planStore.carryPreview"
        class="carry-preview fi-consent"
      >
        <h4>{{ t('simulator.referenceProjection.carryPreviewTitle', 'Carry-forward preview') }}</h4>
        <p>
          {{ t('simulator.referenceProjection.openingDebtUnchanged', 'Official opening debt stays') }}
          ${{ planStore.carryPreview.openingDebtUnchanged.toFixed(3) }}B
        </p>
        <p v-if="!planStore.carryPreview.lines.length">
          {{ t('simulator.referenceProjection.noMappedCarry', 'No supported 2025-26 dollar changes are available to carry.') }}
        </p>
        <ul v-else>
          <li
            v-for="line in planStore.carryPreview.lines"
            :key="`${line.type}:${line.id}`"
          >
            {{ t(`simulator.referenceProjection.lines.${line.id}`, line.id) }}:
            {{ formatDelta(line.delta) }}
          </li>
        </ul>
        <p v-if="planStore.carryPreview.unsupported.length">
          {{ t('simulator.referenceProjection.unsupportedCarry', 'Some historical edits cannot be mapped to a forecast line.') }}
          {{ planStore.carryPreview.unsupported.join(', ') }}
        </p>
        <label
          v-if="planStore.carryPreview.unsupported.length"
          class="proxy-toggle"
        >
          <input
            v-model="omitUnsupported"
            class="fi-check-input"
            type="checkbox"
          >
          {{ t('simulator.referenceProjection.omitUnsupportedChoice', 'Omit the unsupported historical edits and carry only the mapped dollar changes') }}
        </label>
        <p
          v-if="!planStore.carryPreview.valid"
          class="error"
        >
          {{ planStore.carryPreview.error }}
        </p>
        <p
          v-if="planStore.hasEdits"
          class="note"
        >
          {{ t('simulator.referenceProjection.replacePlanWarning', 'Confirming carry-forward will replace the current illustrative plan.') }}
        </p>
        <label
          v-if="planStore.hasEdits"
          class="proxy-toggle"
        >
          <input
            v-model="replaceExisting"
            class="fi-check-input"
            type="checkbox"
          >
          {{ t('simulator.referenceProjection.replacePlanChoice', 'Replace the current illustrative plan with this carry-forward') }}
        </label>
        <table
          v-if="planStore.carryPreview.years.length"
          class="carry-preview-table fi-table"
        >
          <thead>
            <tr>
              <th>{{ t('simulator.referenceProjection.fiscalYear', 'Fiscal year') }}</th>
              <th>{{ t('simulator.referenceProjection.kind', 'Kind') }}</th>
              <th class="fi-num">
                {{ t('simulator.referenceProjection.balance', 'Balance') }}
              </th>
              <th class="fi-num">
                {{ t('simulator.referenceProjection.debt', 'Closing debt') }}
              </th>
              <th class="fi-num">
                {{ t('simulator.referenceProjection.ratio', 'Debt/GDP') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="year in planStore.carryPreview.years"
              :key="year.fiscalYearEnd"
            >
              <td>{{ label(year.fiscalYearEnd) }}</td>
              <td>{{ kindLabel(year.kind) }}</td>
              <td class="fi-num">
                {{ formatBalance(year.signedBalance) }}
              </td>
              <td class="fi-num">
                {{ formatAmount(year.closingFederalDebt) }}
              </td>
              <td class="fi-num">
                {{ year.debtToGdpPercent.toFixed(1) }}%
              </td>
            </tr>
          </tbody>
        </table>
        <div class="actions">
          <button
            type="button"
            class="fi-button"
            :disabled="!canConfirmCarry"
            @click="confirmCarry"
          >
            {{ t('simulator.referenceProjection.carryConfirmAction', 'Confirm carry-forward') }}
          </button>
          <button
            type="button"
            class="fi-button fi-button--outline"
            @click="cancelCarry"
          >
            {{ t('simulator.referenceProjection.carryCancel', 'Cancel') }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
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
import federalActuals from '@/domains/budget/data/federalActuals2026.json';
import statcanGdp from '@/domains/budget/data/statcanNominalGdp20261130.json';
import { historicalGdpComparison } from '@/domains/budget/utils/gdpComparison.js';
import { carryPreviewIsCurrent } from '@/domains/budget/utils/projectionPlan.js';

const { t } = useI18n();
const budgetStore = useBudgetSimulatorStore();
const planStore = useProjectionPlanStore();
onMounted(() => {
  planStore.initialize();
  planStore.invalidateStaleCarryPreview(budgetStore);
});

const historical = economicReference.historical.find(year => year.fiscalYearEnd === 2026);
const historicalClose = historical.closingFederalDebtMillions / 1000;
const historicalRatio = historical.publishedDebtToGdpPercent;
const gdpComparison = historicalGdpComparison(federalActuals.years, statcanGdp.years);
const forecastYears = FORECAST_YEARS;
const selectedLine = ref('revenue:personalIncomeTax');
const scope = ref('recurring');
const selectedYear = ref(2027);
const deltaInput = ref('0');
const omitUnsupported = ref(false);
const replaceExisting = ref(false);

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
  if (planStore.notice === 'staleCarry') {
    return t('simulator.referenceProjection.staleCarry', 'Historical edits changed after the preview. Preview the carry-forward again before confirming.');
  }
  if (planStore.notice === 'replacePlan') {
    return t('simulator.referenceProjection.replacePlanWarning', 'Confirming carry-forward will replace the current illustrative plan.');
  }
  return planStore.notice;
});

const canConfirmCarry = computed(() => {
  const preview = planStore.carryPreview;
  if (!preview?.allowed || !preview.valid) return false;
  if (!carryPreviewIsCurrent(preview, budgetStore, planStore.plan.interestMode)) return false;
  if (preview.unsupported.length && !omitUnsupported.value) return false;
  if (planStore.hasEdits && !replaceExisting.value) return false;
  return preview.lines.length > 0;
});

watch(
  () => [
    budgetStore.currentYear,
    planStore.plan.interestMode,
    budgetStore.revenueSources,
    budgetStore.spendingCategories,
  ],
  () => {
    if (planStore.invalidateStaleCarryPreview(budgetStore)) {
      omitUnsupported.value = false;
      replaceExisting.value = false;
    }
  },
  { deep: true },
);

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
function formatDelta(value) {
  const amount = Number(value);
  const sign = amount > 0 ? '+' : '';
  return `${sign}$${amount.toFixed(3)}B`;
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
function toggleProxy(event) {
  const enabled = event.target.checked;
  if (!planStore.setInterestMode(enabled)) {
    event.target.checked = planStore.plan.interestMode === 'incrementalProxy';
  }
}
function showCarryPreview() {
  const preview = planStore.previewCarryForward(budgetStore);
  if (!preview.allowed) {
    planStore.notice = preview.reason;
    planStore.clearCarryPreview();
    return;
  }
  omitUnsupported.value = false;
  replaceExisting.value = false;
  planStore.notice = '';
}
function confirmCarry() {
  if (!canConfirmCarry.value) return;
  const applied = planStore.applyCarryForward(budgetStore, planStore.carryPreview, {
    omitUnsupported: omitUnsupported.value || !planStore.carryPreview.unsupported.length,
    replaceExisting: replaceExisting.value || !planStore.hasEdits,
  });
  if (!applied) return;
  replaceExisting.value = false;
}
function cancelCarry() {
  planStore.clearCarryPreview();
  omitUnsupported.value = false;
  replaceExisting.value = false;
}
</script>

<style scoped>
.panel-container { display: grid; gap: 14px; }
.kind-block { display: grid; gap: 8px; padding: 12px; border: 1px solid var(--fi-stone); border-radius: var(--fi-radius); background: var(--fi-surface); overflow-x: auto; box-shadow: none; }
h3, h4 { margin: 0; color: var(--fi-midnight); font-family: var(--fi-font-ui); font-weight: 600; }
h3 { font-size: var(--fi-text-lg); }
h4 { font-size: var(--fi-text-md); }
.note { margin: 0; color: #4b5563; line-height: 1.5; }
.reference-proj-table, .plan-proj-table, .statcan-gdp-table, .carry-preview-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
.reference-proj-table th, .reference-proj-table td,
.plan-proj-table th, .plan-proj-table td,
.statcan-gdp-table th, .statcan-gdp-table td,
.carry-preview-table th, .carry-preview-table td { padding: 8px 10px; text-align: left; border-bottom: 1px solid var(--fi-stone); }
.control-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
label { display: grid; gap: 4px; font-size: 0.85rem; color: #374151; }
.proxy-toggle { display: flex; align-items: center; gap: 8px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.error { margin: 0; color: #b91c1c; }
.carry-preview { display: grid; gap: 8px; }
.carry-preview ul { margin: 0; padding-left: 18px; }
</style>
