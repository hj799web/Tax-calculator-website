<template>
  <div
    class="year-selector"
    role="radiogroup"
    :aria-label="t('simulator.yearSelector.aria')"
  >
    <button
      v-for="year in years"
      :key="year.value"
      role="radio"
      :aria-checked="currentYear === year.value"
      class="year-button fi-button"
      :class="{ active: currentYear === year.value, 'fi-button--outline': currentYear !== year.value }"
      @click="selectYear(year.value)"
    >
      {{ year.label }}
    </button>
  </div>
</template>

<script setup>
import { useI18n } from '@/i18n'

const { t } = useI18n()

defineProps({
  years: {
    type: Array,
    required: true
  },
  currentYear: {
    type: Number,
    required: true
  }
});

const emit = defineEmits(['year-selected']);

function selectYear(year) {
  emit('year-selected', year);
}
</script>

<style scoped>
.year-selector {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.year-button {
  cursor: pointer;
}
</style>
