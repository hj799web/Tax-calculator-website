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
  padding: 1.25rem;
  margin: 1.25rem 0;
  box-shadow: none;
  border: 1px solid var(--fi-stone);
  animation: none;
}

.section-title {
  color: var(--fi-midnight);
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-2xl);
  margin-bottom: 1.5rem;
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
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
  margin-bottom: 0.75rem;
  position: relative;
}

.salary-selector {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.25rem;
  overflow: visible;
  max-width: 100%;
}

.salary-option {
  cursor: pointer;
  white-space: normal;
  min-width: 0;
  min-height: 44px;
  flex: 1 1 7.5rem;
  text-align: center;
}

@media (max-width: 390px) {
  .salary-selector-section {
    padding: 1rem;
  }

  .salary-option {
    flex: 1 1 calc(50% - 0.5rem);
  }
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

@media (max-width: 768px) {
  .section-title {
    font-size: var(--fi-text-xl);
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
