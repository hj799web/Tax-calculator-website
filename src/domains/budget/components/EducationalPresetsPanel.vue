<template>
  <div class="panel-container educational-presets fi-panel">
    <h3>
      {{ t('simulator.educationalPresets.title', 'Educational scenarios') }}
    </h3>
    <p class="note">
      {{ t('simulator.educationalPresets.intro', 'These single-year scenarios change the selected official actuals. They are illustrative arithmetic, not tax rates, forecasts, political platforms, or estimates of economic effects.') }}
    </p>
    <p class="note">
      {{ t('simulator.educationalPresets.actualsNote', 'Official historical amounts stay unchanged. A preview starts from those actuals and replaces current historical adjustments only after confirmation.') }}
    </p>

    <div
      class="scenario-grid"
      role="group"
      :aria-label="t('simulator.educationalPresets.ariaGroup', 'Educational budget scenarios')"
    >
      <button
        v-for="scenario in scenarios"
        :key="scenario.id"
        type="button"
        class="scenario-button fi-button"
        :class="{ active: selectedId === scenario.id, 'fi-button--outline': selectedId !== scenario.id }"
        :aria-pressed="selectedId === scenario.id"
        @click="selectScenario(scenario.id)"
      >
        {{ t(`simulator.educationalPresets.scenarios.${scenario.id}`, scenario.fallback) }}
      </button>
    </div>

    <div
      v-if="selectedId === 'mixedBalance' || selectedId === 'surplusTarget'"
      class="control-grid"
    >
      <label>
        {{ t('simulator.educationalPresets.revenueShare', 'Revenue share of the balance change (%)') }}
        <input
          v-model="revenueSharePercent"
          class="fi-input fi-input-numeric"
          type="text"
          inputmode="decimal"
          autocomplete="off"
        >
      </label>
      <label v-if="selectedId === 'surplusTarget'">
        {{ t('simulator.educationalPresets.surplusTarget', 'Target signed balance (CAD billions)') }}
        <input
          v-model="surplusTarget"
          class="fi-input fi-input-numeric"
          type="text"
          inputmode="decimal"
          autocomplete="off"
        >
      </label>
    </div>

    <div
      v-if="selectedId === 'pitReduction' || selectedId === 'chtExpansion'"
      class="control-grid"
    >
      <label v-if="selectedId === 'pitReduction'">
        {{ t('simulator.educationalPresets.pitReduction', 'Personal income tax receipt reduction (CAD billions)') }}
        <input
          v-model="pitReduction"
          class="fi-input fi-input-numeric"
          type="text"
          inputmode="decimal"
          autocomplete="off"
        >
      </label>
      <label v-else>
        {{ t('simulator.educationalPresets.chtExpansion', 'Canada Health Transfer expansion (CAD billions)') }}
        <input
          v-model="chtExpansion"
          class="fi-input fi-input-numeric"
          type="text"
          inputmode="decimal"
          autocomplete="off"
        >
      </label>
    </div>

    <p
      v-if="selectedId === 'pitReduction' || selectedId === 'chtExpansion'"
      class="note"
    >
      {{ t('simulator.educationalPresets.unfundedNote', 'This change is unfunded. No compensating revenue or spending adjustment is applied.') }}
    </p>

    <div class="actions">
      <button
        type="button"
        class="fi-button"
        @click="showPreview"
      >
        {{ t('simulator.educationalPresets.previewAction', 'Preview scenario') }}
      </button>
      <button
        type="button"
        class="fi-button fi-button--outline"
        @click="resetOfficial"
      >
        {{ t('simulator.educationalPresets.resetAction', 'Reset to official actuals') }}
      </button>
    </div>

    <p
      v-if="notice"
      class="error"
      role="status"
    >
      {{ noticeText }}
    </p>

    <div
      v-if="preview"
      class="preset-preview fi-consent"
    >
      <h4>{{ t('simulator.educationalPresets.previewTitle', 'Scenario preview') }}</h4>
      <p class="note">
        {{ t('simulator.educationalPresets.previewStartsFromActuals', 'This preview starts from the selected year’s official actuals.') }}
      </p>
      <dl class="preview-totals">
        <div>
          <dt>{{ t('simulator.educationalPresets.revenue', 'Revenue') }}</dt>
          <dd>${{ preview.revenue.toFixed(3) }}B</dd>
        </div>
        <div>
          <dt>{{ t('simulator.educationalPresets.expense', 'Expense') }}</dt>
          <dd>${{ preview.spending.toFixed(3) }}B</dd>
        </div>
        <div>
          <dt>{{ t('simulator.educationalPresets.balance', 'Signed balance') }}</dt>
          <dd>{{ formatBalance(preview.balance) }}</dd>
        </div>
        <div>
          <dt>{{ t('simulator.educationalPresets.closingDebt', 'Hypothetical closing accumulated deficit') }}</dt>
          <dd>${{ preview.closingDebt.toFixed(3) }}B</dd>
        </div>
      </dl>

      <h4>{{ t('simulator.educationalPresets.changedLines', 'Changed lines') }}</h4>
      <p v-if="!preview.changedLines.length">
        {{ t('simulator.educationalPresets.noChangedLines', 'No adjustable lines change in this scenario.') }}
      </p>
      <table
        v-else
        class="preset-preview-table fi-table"
      >
        <thead>
          <tr>
            <th>{{ t('simulator.educationalPresets.line', 'Line') }}</th>
            <th class="fi-num">
              {{ t('simulator.educationalPresets.actual', 'Official actual') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.educationalPresets.factor', 'Factor') }}
            </th>
            <th class="fi-num">
              {{ t('simulator.educationalPresets.scenarioAmount', 'Scenario amount') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="line in preview.changedLines"
            :key="`${line.side}:${line.id}`"
          >
            <td>{{ lineLabel(line) }}</td>
            <td class="fi-num">
              ${{ line.actualAmount.toFixed(3) }}B
            </td>
            <td class="fi-num">
              {{ (line.factor * 100).toFixed(2) }}%
            </td>
            <td class="fi-num">
              ${{ line.simulatedAmount.toFixed(3) }}B
            </td>
          </tr>
        </tbody>
      </table>

      <h4>{{ t('simulator.educationalPresets.unchangedLines', 'Unchanged and fixed lines') }}</h4>
      <ul class="unchanged-lines">
        <li
          v-for="line in preview.unchangedLines"
          :key="`${line.side}:${line.id}`"
        >
          {{ lineLabel(line) }}
          ·
          ${{ line.actualAmount.toFixed(3) }}B
        </li>
      </ul>

      <p
        v-if="preview.requiresReplacement"
        class="note"
      >
        {{ t('simulator.educationalPresets.replaceWarning', 'Confirming this scenario will replace the current historical adjustments.') }}
      </p>
      <p
        v-if="budgetStore.legacySavePreserved"
        class="note"
      >
        {{ t('simulator.educationalPresets.legacyWarning', 'A saved budget from the previous simulator model is still stored. Confirming will replace that save.') }}
      </p>
      <label
        v-if="preview.requiresReplacement"
        class="consent-toggle"
      >
        <input
          v-model="replaceExisting"
          class="fi-check-input"
          type="checkbox"
        >
        {{ t('simulator.educationalPresets.replaceChoice', 'Replace the current historical adjustments with this scenario') }}
      </label>

      <div class="actions">
        <button
          type="button"
          class="fi-button"
          :disabled="!canConfirm"
          @click="confirmPreview"
        >
          {{ t('simulator.educationalPresets.confirmAction', 'Confirm scenario') }}
        </button>
        <button
          type="button"
          class="fi-button fi-button--outline"
          @click="cancelPreview"
        >
          {{ t('simulator.educationalPresets.cancelAction', 'Cancel') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from '@/i18n';
import { useBudgetSimulatorStore } from '@/domains/budget/store/budgetSimulator.js';
import {
  educationalPresetFingerprint,
  educationalPreviewIsCurrent,
  parseEducationalScenarioRequest,
} from '@/domains/budget/utils/educationalPresets.js';
import {
  applyEducationalPreset,
  previewEducationalPreset,
} from '@/domains/budget/utils/educationalPresetPreview.js';

const budgetStore = useBudgetSimulatorStore();
const { t, locale } = useI18n();

const scenarios = [
  { id: 'actual', fallback: 'Official actual' },
  { id: 'revenueBalance', fallback: 'Balance with revenue only' },
  { id: 'spendingBalance', fallback: 'Balance with spending only' },
  { id: 'mixedBalance', fallback: 'Balance with a mixed approach' },
  { id: 'surplusTarget', fallback: 'Target surplus' },
  { id: 'pitReduction', fallback: 'Illustrative receipt reduction' },
  { id: 'chtExpansion', fallback: 'Illustrative transfer expansion' },
];

const selectedId = ref('actual');
const revenueSharePercent = ref('50');
const surplusTarget = ref('10');
const pitReduction = ref('10');
const chtExpansion = ref('10');
const preview = ref(null);
const notice = ref('');
const replaceExisting = ref(false);

const canConfirm = computed(() => {
  const parsed = currentRequest();
  if (!parsed.ok) return false;
  if (!educationalPreviewIsCurrent(preview.value, budgetStore, parsed.request)) return false;
  if (preview.value.requiresReplacement && !replaceExisting.value) return false;
  return true;
});

const noticeText = computed(() => {
  const messages = {
    stalePreview: t('simulator.educationalPresets.stalePreview', 'The selected year or historical inputs changed after the preview. Preview the scenario again before confirming.'),
    replaceExisting: t('simulator.educationalPresets.replaceWarning', 'Confirming this scenario will replace the current historical adjustments.'),
    infeasible: t('simulator.educationalPresets.infeasible', 'That objective is outside the 0–200% adjustment bounds for the eligible lines.'),
    targetBelowActual: t('simulator.educationalPresets.targetBelowActual', 'That balance target is below the official actual balance. Use a separate illustrative scenario instead.'),
    invalidTarget: t('simulator.educationalPresets.invalidTarget', 'Enter a finite balance target in CAD billions.'),
    blankTarget: t('simulator.educationalPresets.blankTarget', 'Enter a balance target. A blank value is not treated as zero.'),
    negativeTarget: t('simulator.educationalPresets.negativeTarget', 'A surplus target cannot be negative.'),
    invalidShare: t('simulator.educationalPresets.invalidShare', 'Enter a revenue share between 0% and 100%.'),
    blankShare: t('simulator.educationalPresets.blankShare', 'Enter a revenue share. A blank value is not treated as zero.'),
    invalidSingleLine: t('simulator.educationalPresets.invalidSingleLine', 'Enter a finite dollar change for an adjustable line.'),
    blankSingleLine: t('simulator.educationalPresets.blankSingleLine', 'Enter a dollar amount. A blank value is not treated as zero.'),
    receiptIncrease: t('simulator.educationalPresets.receiptIncrease', 'A receipt reduction cannot be negative.'),
    transferCut: t('simulator.educationalPresets.transferCut', 'A transfer expansion cannot be negative.'),
    invalidRequest: t('simulator.educationalPresets.invalidRequest', 'The scenario request is incomplete or invalid.'),
    unknownField: t('simulator.educationalPresets.invalidRequest', 'The scenario request is incomplete or invalid.'),
    unknownPreset: t('simulator.educationalPresets.invalidRequest', 'The scenario request is incomplete or invalid.'),
    fixedLeaf: t('simulator.educationalPresets.fixedLeaf', 'Fixed and signed lines cannot be changed by these scenarios.'),
    invalidInputs: t('simulator.educationalPresets.invalidRequest', 'The scenario request is incomplete or invalid.'),
    unsupportedYear: t('simulator.educationalPresets.invalidRequest', 'The scenario request is incomplete or invalid.'),
    targetNotAttained: t('simulator.educationalPresets.infeasible', 'That objective is outside the 0–200% adjustment bounds for the eligible lines.'),
    invalidDelta: t('simulator.educationalPresets.invalidSingleLine', 'Enter a finite dollar change for an adjustable line.'),
  };
  return messages[notice.value] || notice.value;
});

function invalidatePreview() {
  if (!preview.value) return;
  preview.value = null;
  replaceExisting.value = false;
  notice.value = 'stalePreview';
}

watch(
  () => educationalPresetFingerprint(budgetStore),
  () => {
    const parsed = currentRequest();
    if (preview.value && (!parsed.ok || !educationalPreviewIsCurrent(preview.value, budgetStore, parsed.request))) {
      invalidatePreview();
    }
  },
);

watch(
  [selectedId, revenueSharePercent, surplusTarget, pitReduction, chtExpansion],
  () => {
    const parsed = currentRequest();
    if (preview.value && (!parsed.ok || !educationalPreviewIsCurrent(preview.value, budgetStore, parsed.request))) {
      invalidatePreview();
    }
  },
);

function selectScenario(id) {
  selectedId.value = id;
  preview.value = null;
  notice.value = '';
  replaceExisting.value = false;
}

function currentRequest() {
  return parseEducationalScenarioRequest(selectedId.value, {
    revenueSharePercent: revenueSharePercent.value,
    surplusTarget: surplusTarget.value,
    pitReduction: pitReduction.value,
    chtExpansion: chtExpansion.value,
  });
}

function showPreview() {
  const parsed = currentRequest();
  replaceExisting.value = false;
  if (!parsed.ok) {
    preview.value = null;
    notice.value = parsed.reason;
    return;
  }
  const next = previewEducationalPreset(budgetStore, parsed.request);
  if (!next.ok) {
    preview.value = null;
    notice.value = next.reason;
    return;
  }
  preview.value = next;
  notice.value = '';
}

function confirmPreview() {
  if (!canConfirm.value) return;
  const result = applyEducationalPreset(budgetStore, preview.value, {
    replaceExisting: replaceExisting.value || !preview.value.requiresReplacement,
  });
  if (!result.ok) {
    notice.value = result.reason;
    if (result.reason === 'stalePreview') preview.value = null;
    return;
  }
  preview.value = null;
  replaceExisting.value = false;
  notice.value = '';
}

function cancelPreview() {
  preview.value = null;
  replaceExisting.value = false;
  notice.value = '';
}

function resetOfficial() {
  selectedId.value = 'actual';
  showPreview();
}

function lineLabel(line) {
  if (line.side === 'revenue') {
    return t(`simulator.categories.revenue.${line.id}`, line.displayNameEn || line.id);
  }
  if (locale.value === 'fr' && line.displayNameFr) return line.displayNameFr;
  if (line.displayNameEn && line.id.startsWith('ops_')) return line.displayNameEn;
  return t(`simulator.categories.spending.${line.id}`, line.displayNameEn || line.id);
}

function formatBalance(value) {
  const rounded = Number(Number(value).toFixed(3));
  const amount = Math.abs(rounded).toFixed(3);
  if (rounded > 0) return `${t('simulator.educationalPresets.surplus', 'Surplus')} $${amount}B`;
  if (rounded < 0) return `${t('simulator.educationalPresets.deficit', 'Deficit')} $${amount}B`;
  return `${t('simulator.educationalPresets.balanced', 'Balanced')} $0.000B`;
}
</script>

<style scoped>
.panel-container { display: grid; gap: 12px; padding: 12px; background: var(--fi-surface); border: 1px solid var(--fi-stone); border-radius: var(--fi-radius); }
h3, h4 { margin: 0; color: var(--fi-midnight); font-family: var(--fi-font-ui); font-weight: 600; }
h3 { font-size: var(--fi-text-lg); }
h4 { font-size: var(--fi-text-md); }
.note { margin: 0; color: #4b5563; line-height: 1.5; }
.scenario-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; }
.scenario-button, .actions button { cursor: pointer; }
.control-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
label { display: grid; gap: 4px; font-size: 0.85rem; color: #374151; }
.consent-toggle { display: flex; align-items: center; gap: 8px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.error { margin: 0; color: #b91c1c; }
.preset-preview { display: grid; gap: 8px; }
.preview-totals { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 8px; margin: 0; }
.preview-totals div { padding: 8px; border: 1px solid var(--fi-stone); border-radius: var(--fi-radius); }
.preview-totals dt { color: #4b5563; font-size: 0.8rem; }
.preview-totals dd { margin: 4px 0 0; font-weight: 600; }
.preset-preview-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
.preset-preview-table th, .preset-preview-table td { padding: 8px 10px; text-align: left; border-bottom: 1px solid var(--fi-stone); }
.unchanged-lines { margin: 0; padding-left: 18px; max-height: 180px; overflow: auto; color: #4b5563; }
</style>
