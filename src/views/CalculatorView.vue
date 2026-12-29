/* eslint-disable */
<template>
  <!-- Calculator Container -->
  <div class="calculator-container fi-panel">
    <h2 class="title fi-editorial">
      {{ t('calculator.title') }}
    </h2>
    <p class="description">
      {{ t('calculator.description') }}
    </p>
    
    <!-- Budget Simulator Button -->
    <div class="simulator-button-container text-center mb-6">
      <router-link
        to="/simulator"
        class="simulator-button fi-button"
        :aria-label="t('calculator.simulator.aria')"
      >
        {{ t('calculator.simulator.cta') }}
      </router-link>
    </div>

    <!-- Inputs -->
    <div class="input-group">
      <RegionSelector />
      <IncomeInput />
    </div>

    <!-- Additional Income Sources -->
    <h3 class="section-title">
      {{ t('calculator.sections.additionalIncome') }}
    </h3>
    <AdditionalIncomeInputs />

    <!-- Deductions and Credits -->
    <h3 class="section-title">
      {{ t('calculator.sections.deductions') }}
    </h3>
    <DeductionsAndCreditsInputs />
  </div>
</template>

<script setup>
// Import new components
import RegionSelector from '@/domains/calculator/components/RegionSelector.vue'
import IncomeInput from '@/domains/calculator/components/IncomeInput.vue'
import AdditionalIncomeInputs from '@/domains/calculator/components/AdditionalIncomeInputs.vue'
import DeductionsAndCreditsInputs from '@/domains/calculator/components/DeductionsAndCreditsInputs.vue'
import { useI18n } from '@/i18n'
const { t } = useI18n()
</script>

<style scoped>
.calculator-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  background: var(--fi-surface);
  backdrop-filter: none;
  border-radius: var(--fi-radius);
  box-shadow: none;
  border: 1px solid var(--fi-stone);
  animation: none;
  transform: none;
}

.title {
  font-size: var(--fi-text-3xl);
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--fi-midnight);
  margin-bottom: 1rem;
  text-align: center;
  background: none;
  font-family: var(--fi-font-editorial);
}

.description {
  font-size: clamp(1rem, 0.6vw + 0.9rem, 1.125rem);
  color: #4a5568;
  margin-bottom: 2rem;
  text-align: center;
  line-height: 1.8;
}

.section-title {
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-2xl);
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--fi-midnight);
  margin: 2rem 0 1rem;
  position: relative;
  padding-left: 1rem;
}

.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 70%;
  background: var(--fi-bronze);
  border-radius: 0;
}

.simulator-button-container {
  margin: 2rem 0;
}

.simulator-button {
  text-decoration: none;
}

.input-group {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
  animation: fadeIn 0.6s ease-out forwards;
}

/* Mobile refinements */
@media (max-width: 768px) {
  .calculator-container { padding: 1.25rem; }
  .input-group { grid-template-columns: 1fr; gap: 1rem; }
  .title { font-size: var(--fi-text-2xl); }
  .section-title { font-size: var(--fi-text-xl); }
}

@media (max-width: 480px) {
  .calculator-container { padding: 1rem; border-radius: var(--fi-radius); }
  .input-group { gap: 0.85rem; }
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
</style>
