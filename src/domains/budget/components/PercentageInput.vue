<template>
  <div class="w-full">
    <div class="slider-labels">
      <span>{{ min }}%</span>
      <span class="current-rate">{{ currentLabel }} {{ displayedPercent }}%</span>
      <span>{{ max }}%</span>
    </div>
    <input 
      :id="id" 
      type="range" 
      :value="modelValue" 
      :min="min"
      :max="max" 
      :step="step" 
      class="slider fi-slider"
      :disabled="disabled"
      :aria-label="sliderLabel"
      @input="onSliderInput($event.target.value)"
    >
    <div class="input-controls">
      <div class="input-group">
        <input 
          v-model="pct"
          type="number"
          :min="min"
          :max="max"
          :step="step"
          class="percentage-input fi-input fi-input-numeric"
          :disabled="disabled"
          inputmode="decimal"
          @input="editing = 'pct'"
          @blur="commitEdit"
          @keyup.enter="commitEdit"
          @wheel.prevent
        >
        <span class="input-suffix">%</span>
      </div>
      <div class="input-group">
        <input 
          v-model="amount"
          type="number"
          class="amount-input fi-input fi-input-numeric"
          :step="0.1"
          :disabled="disabled"
          inputmode="decimal"
          @input="editing = 'amount'"
          @blur="commitEdit"
          @keyup.enter="commitEdit"
          @wheel.prevent
        >
        <span class="input-suffix">B</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from '@/i18n';

const props = defineProps({
  modelValue: {
    type: Number,
    required: true
  },
  min: {
    type: Number,
    default: 0
  },
  max: {
    type: Number,
    default: 200
  },
  step: {
    type: Number,
    default: 1
  },
  id: {
    type: String,
    default: ''
  },
  disabled: {
    type: Boolean,
    default: false
  },
  baseAmount: {
    type: Number,
    default: 0
  },
  label: {
    type: String,
    default: ''
  }
});

const { t } = useI18n();
const currentLabel = computed(() => {
  const value = t('simulator.controls.common.current');
  return value === 'simulator.controls.common.current' ? 'Current:' : value;
});
const sliderLabel = computed(() => props.label || undefined);

const emit = defineEmits(['update:modelValue']);

const pct = ref();
const amount = ref();
const editing = ref(null);
const displayedPercent = computed(() => formatPercent(props.modelValue));

function formatPercent(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return value;
  return Number(number.toFixed(1)).toString();
}

// Tabbing into the other field can precede the parent's debounced update.
// Protect only an actual draft; an untouched field must track the new value.
function syncInputs(value) {
  if (editing.value !== 'pct') pct.value = value;
  if (editing.value !== 'amount') {
    amount.value = props.baseAmount ? (props.baseAmount * value) / 100 : '';
  }
}

watch([() => props.modelValue, () => props.baseAmount], () => syncInputs(props.modelValue), { immediate: true });

function onSliderInput(value) {
  const numValue = Number(value);
  if (!Number.isFinite(numValue)) return;
  const clamped = Math.min(props.max, Math.max(props.min, numValue));
  emit('update:modelValue', clamped);
}

function commitEdit() {
  if (!editing.value) return;
  const fromAmount = editing.value === 'amount';
  const input = fromAmount ? amount.value : pct.value;
  editing.value = null;
  if (!Number.isFinite(input) || (fromAmount && props.baseAmount <= 0)) {
    syncInputs(props.modelValue);
    return;
  }
  const percent = fromAmount ? (input / props.baseAmount) * 100 : input;
  const clamped = Math.min(props.max, Math.max(props.min, percent));
  syncInputs(clamped);
  emit('update:modelValue', clamped);
}
</script>

<style scoped>
.slider-labels {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
  font-size: 0.7rem;
  color: #718096;
  margin-bottom: 2px;
}

.slider {
  width: 100%;
  -webkit-appearance: none;
  appearance: none;
  height: 6px;
  border-radius: 3px;
  background: #e2e8f0;
  outline: none;
  margin: 5px 0;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--tile-color, #4299E1);
  cursor: pointer;
  transition: all 0.2s ease;
}

.slider::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--tile-color, #4299E1);
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.slider::-webkit-slider-thumb:hover {
  transform: scale(1.2);
}

.slider::-moz-range-thumb:hover {
  transform: scale(1.2);
}

.input-controls {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  gap: 8px;
}

.input-group {
  display: flex;
  align-items: center;
  position: relative;
  flex: 1;
}

.percentage-input, .amount-input {
  width: 100%;
}

.input-suffix {
  position: absolute;
  right: 8px;
  color: #718096;
  font-size: 0.75rem;
  pointer-events: none;
}

.current-rate {
  flex: 1 1 auto;
  min-width: 0;
  text-align: center;
  font-weight: 500;
}

/* Disabled state */
.slider:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.percentage-input:disabled, .amount-input:disabled {
  cursor: not-allowed;
}

@media (max-width: 600px) {
  .card-title, .card-content, .summary-card, .main-category-header, .other-category-header, .subcategory-header, .gov-ops-header, .tax-expenditure-header, .tile-title, .tile-amount {
    writing-mode: initial !important;
    text-orientation: initial !important;
    transform: none !important;
    display: block !important;
    white-space: normal !important;
    word-break: break-word !important;
  }

  .slider-labels {
    display: flex !important;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.5rem;
    writing-mode: initial !important;
    text-orientation: initial !important;
    transform: none !important;
    white-space: normal !important;
  }
}
</style>
