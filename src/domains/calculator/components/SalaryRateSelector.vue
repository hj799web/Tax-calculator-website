<template>
  <section class="salary-selector-section">
    <h3 class="section-title">
      {{ t('calculator.salary.title') }}
    </h3>
    <div class="salary-selector-wrapper">
      <div class="salary-selector">
        <div
          v-for="option in localizedSalaryOptions"
          :key="option.value"
          :class="['salary-option', 'fi-button', { active: selectedSalaryRate === option.value, 'fi-button--outline': selectedSalaryRate !== option.value }]"
          role="button"
          tabindex="0"
          :aria-pressed="selectedSalaryRate === option.value"
          :aria-label="t('calculator.salary.aria', { label: t(`calculator.salary.options.${option.key}`) })"
          @click="selectSalaryRate(option.value)"
          @keydown.enter.prevent="selectSalaryRate(option.value)"
          @keydown.space.prevent="selectSalaryRate(option.value)"
        >
          {{ t(`calculator.salary.options.${option.key}`) }}
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
/* eslint-disable */
import { useSalaryStore } from '@/domains/calculator/store/salary.js'
import { salaryOptions as salaryOptionsRaw } from '@/domains/calculator/constants/taxData.js'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useI18n } from '@/i18n'

const salaryStore = useSalaryStore()
const { selectSalaryRate } = salaryStore
const { selectedSalaryRate } = storeToRefs(salaryStore)
const { t } = useI18n()

const optionKeyMap = {
  Annual: 'annual',
  Monthly: 'monthly',
  'Bi-weekly': 'biweekly',
  Weekly: 'weekly',
  Daily: 'daily',
  Hourly: 'hourly'
}

const localizedSalaryOptions = computed(() =>
  salaryOptionsRaw.map((option) => ({
    ...option,
    key: optionKeyMap[option.value] || option.value.toLowerCase()
  }))
)
</script>

<style scoped>
.salary-selector-section {
  background: var(--fi-surface);
  backdrop-filter: none;
  border-radius: var(--fi-radius);
  padding: 2rem;
  margin: 2rem 0;
  box-shadow: none;
  border: 1px solid var(--fi-stone);
  animation: none;
}

.section-title {
  color: var(--fi-midnight);
  font-size: 1.5rem;
  margin-bottom: 1.5rem;
  font-weight: 600;
  text-align: center;
  text-shadow: none;
  transition: none;
  background: none;
  -webkit-text-fill-color: currentColor;
}

.section-title:hover {
  transform: none;
}

.salary-selector-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 1.5rem;
  perspective: 1000px;
  position: relative;
}

.salary-selector {
  display: flex;
  gap: 1rem;
  padding: 0.5rem;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(52, 152, 219, 0.5) transparent;
  transform-style: preserve-3d;
  max-width: 100%;
  -webkit-overflow-scrolling: touch;
  scroll-behavior: smooth;
}

.salary-selector::-webkit-scrollbar {
  height: 6px;
}

.salary-selector::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.salary-selector::-webkit-scrollbar-thumb {
  background: rgba(52, 152, 219, 0.5);
  border-radius: 3px;
  transition: background 0.3s ease;
}

.salary-selector::-webkit-scrollbar-thumb:hover {
  background: rgba(52, 152, 219, 0.7);
}

.salary-option {
  cursor: pointer;
  white-space: nowrap;
  min-width: 120px;
  text-align: center;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Touch Device Optimizations */
@media (prefers-reduced-motion: reduce) {
  .section-title {
    transition: none;
    transform: none !important;
  }
  
  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
}

/* High Contrast Mode */
@media (forced-colors: active) {
  .salary-option {
    border: 2px solid CanvasText;
  }
  
  .salary-option.active {
    border: 2px solid CanvasText;
  }
}
</style>
