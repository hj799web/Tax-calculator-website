<!-- FAQSection.vue -->
<template>
  <section
    class="faq-section"
    :aria-label="translate('faq.title', 'Taxpayer FAQs')"
  >
    <div class="faq-item">
      <h3 class="faq-question">
        {{ translate('faq.q1', 'How does the tax breakdown work?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a1', 'The calculator uses {year} income-year rules to estimate annual federal and provincial or territorial tax and contributions. The federal spending illustration uses separate fiscal-year data.', { year: selectedYear }) }}
      </p>
    </div>
      
    <div class="faq-item">
      <h3 class="faq-question">
        {{ translate('faq.q2', 'Is this calculator accurate?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a2', 'The calculator uses the rules for the selected income year and covers standard deductions and credits, but your actual tax may differ. The 2026 estimate uses published annual rules; some return details are not yet final.') }}
      </p>
    </div>
      
    <div class="faq-item">
      <h3 class="faq-question">
        {{ translate('faq.q3', 'What sources are used for tax calculations?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a3', 'The calculator uses published Canada Revenue Agency, Revenu Québec and Finance Canada rules for the selected {year} income year. The spending illustration uses separate federal fiscal-year records. It does not trace an individual tax payment. See the Data & Methodology page for supported years, assumptions and verification scope.', { year: selectedYear }) }}
      </p>
    </div>
      
    <div class="faq-item">
      <h3 class="faq-question">
        {{ translate('faq.q4', 'How much tax do I pay in Canada?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a4', 'Income tax in Canada depends on income, province or territory of residence, and eligible deductions and credits. Canada uses a progressive tax system. The calculator estimates federal and provincial or territorial income tax and mandatory contributions for {year}. It does not prepare a tax return or calculate actual tax payable.', { year: selectedYear }) }}
      </p>
    </div>
      
    <!-- Year-specific budget overview FAQs -->
    <div
      v-if="budgetYear === '2023-2024'"
      class="faq-item"
    >
      <h3 class="faq-question">
        {{ translate('faq.q5_2024', 'What was the overall picture of the 2024 Canadian Federal Budget?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a5_2024', 'These figures are a historical 2023–24 budget illustration. They are not the simulator baseline. See the Data & Methodology page and the Fiscal Reference Tables for the supported historical actuals.') }}
        <br><br>
      </p>
    </div>
      
    <div
      v-if="budgetYear === '2022-2023'"
      class="faq-item"
    >
      <h3 class="faq-question">
        {{ translate('faq.q5_2022', 'What was the overall picture of the 2022–2023 Canadian Federal Budget?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a5_2022', 'These figures are a historical 2022–23 Public Accounts illustration. They are not the simulator baseline. See the Data & Methodology page and the Fiscal Reference Tables for the supported historical actuals.') }}
      </p>
    </div>
      
    <!-- Year-specific revenue source FAQs -->
    <div
      v-if="budgetYear === '2023-2024'"
      class="faq-item"
    >
      <h3 class="faq-question">
        {{ translate('faq.q6_2024', 'Where did the money come from?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a6_2024', 'This historical revenue illustration is separate from the simulator baseline. Use the Fiscal Reference Tables and the Data & Methodology page for the supported historical actuals.') }}
      </p>
    </div>
      
    <!-- Year-specific expenditure FAQs -->
    <div
      v-if="budgetYear === '2023-2024'"
      class="faq-item"
    >
      <h3 class="faq-question">
        {{ translate('faq.q7_2024', 'Where did the money go?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a7_2024', 'This historical spending illustration is separate from the simulator baseline. The charts do not trace an individual tax payment.') }}
      </p>
    </div>
      
    <div class="faq-item">
      <h3 class="faq-question">
        {{ translate('faq.q8', 'Where can I read the current federal budget and methodology?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a8', 'Use the official Budget 2026 publications and the Data & Methodology page for supported years, assumptions and verification scope. Historical budget illustrations on this site are separate from the simulator baseline.') }}
      </p>
    </div>
      
    <div class="faq-item">
      <h3 class="faq-question">
        {{ translate('faq.q9', 'How does the Canadian government spend my taxes?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a9', 'Federal spending includes transfers to provinces, support for seniors and families, defence, infrastructure and public debt charges. The charts illustrate federal spending shares. They do not trace a person’s particular tax payment.') }}
      </p>
    </div>
      
    <div class="faq-item">
      <h3 class="faq-question">
        {{ translate('faq.q10', 'How do these budgets affect my community?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a10', 'Federal budgets impact local communities by funding improvements in infrastructure, healthcare, housing, and public services. Investments in job creation, local economic development, and regional infrastructure projects directly benefit your community by improving the quality of local services and overall economic stability.') }}
      </p>
    </div>
      
    <div class="faq-item">
      <h3 class="faq-question">
        {{ translate('faq.q11', 'How can I stay informed about federal spending and fiscal policies?') }}
      </h3>
      <p class="faq-answer">
        {{ translate('faq.a11', 'You can stay updated by following official government publications such as the') }} <a
          href="https://www.tpsgc-pwgsc.gc.ca/recgen/cpc-pac/index-eng.html"
          target="_blank"
          rel="noopener noreferrer"
        >{{ translate('faq.a11_link', 'Public Accounts of Canada') }}</a>, {{ translate('faq.a11_rest', 'visiting the Department of Finance website, and monitoring reputable news sources that cover fiscal policies and budget updates. The Public Accounts provide detailed information on government revenues, expenditures, assets, and liabilities. Public consultations and local Member of Parliament (MP) sessions are also good channels for getting involved.') }}
      </p>
    </div>
  </section>
</template>
  
<script>
import { useYearStore } from '@/domains/calculator/store/year.js'
import { computed } from 'vue';
import { useI18n } from '@/i18n'

const { t } = useI18n()
const translate = (key, fallback = '', params) => {
  const value = t(key, params)
  return value === key ? fallback : value
}

export default {
  name: 'FAQSection',
  setup() {
    const yearStore = useYearStore();
    
    const selectedYear = computed(() => yearStore.selectedTaxYear);
    const budgetYear = computed(() => yearStore.budgetYear);
    
    return {
      selectedYear,
      budgetYear,
      translate
    };
  }
}
</script>
  
<style scoped>
.faq-section {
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
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-2xl);
  font-weight: 400;
  color: var(--fi-midnight);
  margin-bottom: 2rem;
  position: relative;
  padding-left: 1rem;
  background: none;
  -webkit-text-fill-color: currentColor;
  text-shadow: none;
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
  border-radius: 2px;
}

.faq-item {
  background: var(--fi-ivory);
  border-radius: var(--fi-radius);
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  border: 1px solid var(--fi-stone);
  transition: none;
  animation: none;
}

.faq-item:hover {
  transform: none;
  box-shadow: none;
  background: var(--fi-ivory);
}

.faq-question {
  font-family: var(--fi-font-ui);
  font-size: var(--fi-text-lg);
  font-weight: 600;
  color: var(--fi-midnight);
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--fi-stone);
}

.faq-answer {
  font-size: 1.1rem;
  line-height: 1.8;
  color: var(--fi-midnight);
  padding: 0.5rem 0;
}

.faq-answer strong {
  color: var(--fi-midnight);
  font-weight: 600;
}

.faq-answer br {
  margin: 0.5rem 0;
}

@media (prefers-reduced-motion: reduce) {
  .faq-section,
  .faq-item {
    animation: none;
    transition: none;
  }
}
</style>