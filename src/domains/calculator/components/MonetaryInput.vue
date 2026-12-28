<template>
  <div class="input-subgroup">
    <label
      class="input-label"
      :for="inputId"
    >
      {{ label }}
    </label>
    <input
      :id="inputId"
      :value="displayValue"
      type="text"
      inputmode="decimal"
      class="input-field fi-input fi-input-numeric"
      :class="{ 'input-error-field': error }"
      :placeholder="placeholder"
      :aria-label="ariaLabel"
      :aria-invalid="!!error"
      :aria-describedby="descriptionIds"
      autocomplete="off"
      @input="updateValue"
    >
    <slot />
    <p
      v-if="error"
      :id="errorId"
      class="input-error"
      role="alert"
    >
      {{ t(`calculator.validation.${error}`) }}
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useCalculatorStore } from '../store/calculator.js'
import { useI18n } from '@/i18n'

const props = defineProps({
  field: { type: String, required: true },
  id: { type: String, default: undefined },
  label: { type: String, required: true },
  placeholder: { type: String, default: undefined },
  ariaLabel: { type: String, default: undefined },
  describedBy: { type: String, default: undefined },
})
const { t, locale } = useI18n()
const store = useCalculatorStore()
const inputId = computed(() => props.id ?? props.field)
const errorId = computed(() => `${inputId.value}-error`)
const draft = computed(() => store.monetaryDrafts[props.field])
const error = computed(() => draft.value?.error)
const descriptionIds = computed(() =>
  [props.describedBy, error.value ? errorId.value : null].filter(Boolean).join(' ') || undefined)
const displayValue = computed(() => {
  if (draft.value && (error.value || draft.value.locale === locale.value)) return draft.value.text
  const amount = store[props.field]
  if (amount === undefined) return ''
  return new Intl.NumberFormat(locale.value, { useGrouping: false, maximumFractionDigits: 2 }).format(amount)
})
const updateValue = event => store.setMonetaryInput(props.field, event.target.value, locale.value)
</script>

<style scoped>
.input-subgroup { margin-bottom: 1.5rem; }
.input-label {
  display: block;
  margin-bottom: 0.75rem;
  font-weight: 500;
  color: #2c3e50;
  font-size: 1.1rem;
}
.input-field {
  width: 100%;
  padding: 0.875rem;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 0.75rem;
  font-size: 1rem;
  background: rgba(255, 255, 255, 0.7);
  color: #2c3e50;
}
.input-field:focus { border-color: #3498db; }
.input-field.input-error-field { border-color: #e53e3e; }
.input-error {
  margin-top: 0.5rem;
  color: #972b2b;
  font-size: 0.875rem;
  padding: 0.5rem;
  background: rgba(229, 62, 62, 0.1);
  border-radius: 0.5rem;
}
</style>
