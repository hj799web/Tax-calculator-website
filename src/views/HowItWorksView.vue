<template>
  <div class="how-it-works-container">
    <div class="content-wrapper">
      <!-- Main title -->
      <h1 class="main-title">
        {{ t('how.title') }}
      </h1>

      <!-- Main Navigation -->
      <MainNavigation />
      <div
        class="language-switcher fi-lang"
        role="group"
        :aria-label="t('home.language.switchLabel')"
      >
        <button
          v-for="lng in locales"
          :key="lng.code"
          type="button"
          class="language-button"
          :class="{ active: currentLocale === lng.code }"
          :aria-pressed="currentLocale === lng.code ? 'true' : 'false'"
          @click="setLocale(lng.code)"
        >
          {{ t(lng.labelKey) }}
        </button>
      </div>
      
      <div class="toc animate-in">
        <h2>{{ t('how.toc.title') }}</h2>
        <ol>
          <li>
            <a
              href="#calculator-methodology"
              @click.prevent="scrollToSection('calculator-methodology')"
            >{{ t('how.toc.items.calculatorMethodology') }}</a>
          </li>
          <li>
            <a
              href="#tax-calculation-process"
              @click.prevent="scrollToSection('tax-calculation-process')"
            >{{ t('how.toc.items.taxCalculationProcess') }}</a>
          </li>
          <li>
            <a
              href="#income-types-and-deductions"
              @click.prevent="scrollToSection('income-types-and-deductions')"
            >{{ t('how.toc.items.incomeTypesAndDeductions') }}</a>
          </li>
          <li>
            <a
              href="#government-spending-visualization"
              @click.prevent="scrollToSection('government-spending-visualization')"
            >{{ t('how.toc.items.governmentSpendingVisualization') }}</a>
          </li>
          <li>
            <a
              href="#benefits-of-using-the-calculator"
              @click.prevent="scrollToSection('benefits-of-using-the-calculator')"
            >{{ t('how.toc.items.benefits') }}</a>
          </li>
          <li>
            <a
              href="#technical-implementation"
              @click.prevent="scrollToSection('technical-implementation')"
            >{{ t('how.toc.items.technicalImplementation') }}</a>
          </li>
          <li>
            <a
              href="#data-sources-and-accuracy"
              @click.prevent="scrollToSection('data-sources-and-accuracy')"
            >{{ t('how.toc.items.dataSourcesAndAccuracy') }}</a>
          </li>
          <li>
            <a
              href="#budget-simulator"
              @click.prevent="scrollToSection('budget-simulator')"
            >{{ t('how.toc.items.budgetSimulator') }}</a>
          </li>
          <li>
            <a
              href="#faq"
              @click.prevent="scrollToSection('faq')"
            >{{ t('how.toc.items.faq') }}</a>
          </li>
        </ol>
      </div>
      
      <div class="section animate-in">
        <p>{{ t('how.intro') }}</p>
      </div>
      
      <div
        id="calculator-methodology"
        class="section animate-in"
      >
        <h2>{{ t('how.sections.calculatorMethodology.title') }}</h2>
        
        <h3>{{ t('how.sections.calculatorMethodology.taxRates.title') }}</h3>
        <p>{{ t('how.sections.calculatorMethodology.taxRates.body') }}</p>
        <ul>
          <li>{{ t('how.sections.calculatorMethodology.taxRates.items.federal') }}</li>
          <li>{{ t('how.sections.calculatorMethodology.taxRates.items.provincial') }}</li>
          <li>{{ t('how.sections.calculatorMethodology.taxRates.items.cppqpp') }}</li>
          <li>{{ t('how.sections.calculatorMethodology.taxRates.items.ei') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.calculatorMethodology.bpa.title') }}</h3>
        <p>{{ t('how.sections.calculatorMethodology.bpa.body') }}</p>
        <ul>
          <li>{{ t('how.sections.calculatorMethodology.bpa.items.federal') }}</li>
          <li>{{ t('how.sections.calculatorMethodology.bpa.items.provincial') }}</li>
          <li>{{ t('how.sections.calculatorMethodology.bpa.items.marital') }}</li>
        </ul>
      </div>
      
      <div
        id="tax-calculation-process"
        class="section animate-in"
      >
        <h2>{{ t('how.sections.taxProcess.title') }}</h2>
        <p>{{ t('how.sections.taxProcess.body') }}</p>
        
        <h3>{{ t('how.sections.taxProcess.steps.collect.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.taxProcess.steps.collect.items.employment') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.collect.items.self') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.collect.items.gains') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.collect.items.dividends') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.collect.items.other') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.taxProcess.steps.apply.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.taxProcess.steps.apply.items.rrsp') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.apply.items.bpa') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.apply.items.dependents') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.apply.items.childCredits') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.apply.items.dividendCredits') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.taxProcess.steps.federal.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.taxProcess.steps.federal.items.determineTaxable') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.federal.items.applyRates') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.federal.items.subtractCredits') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.taxProcess.steps.provincial.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.taxProcess.steps.provincial.items.applyRates') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.provincial.items.subtractCredits') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.taxProcess.steps.payroll.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.taxProcess.steps.payroll.items.cppqpp') }}</li>
          <li>{{ t('how.sections.taxProcess.steps.payroll.items.ei') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.taxProcess.steps.net.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.taxProcess.steps.net.items.subtractTotal') }}</li>
        </ul>
      </div>
      
      <div
        id="income-types-and-deductions"
        class="section animate-in"
      >
        <h2>{{ t('how.sections.income.title') }}</h2>
        <p>{{ t('how.sections.income.body') }}</p>
        
        <h3>{{ t('how.sections.income.employment.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.income.employment.items.taxed') }}</li>
          <li>{{ t('how.sections.income.employment.items.cppEi') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.income.self.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.income.self.items.taxed') }}</li>
          <li>{{ t('how.sections.income.self.items.bothCpp') }}</li>
          <li>{{ t('how.sections.income.self.items.noEi') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.income.gains.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.income.gains.items.halfTaxable') }}</li>
          <li>{{ t('how.sections.income.gains.items.dateTreatment') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.income.dividends.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.income.dividends.items.eligible') }}</li>
          <li>{{ t('how.sections.income.dividends.items.ineligible') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.income.rrsp.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.income.rrsp.items.reduces') }}</li>
        </ul>
      </div>
      
      <div
        id="government-spending-visualization"
        class="section animate-in"
      >
        <h2>{{ t('how.sections.spendingViz.title') }}</h2>
        <p>{{ t('how.sections.spendingViz.body') }}</p>
        
        <h3>{{ t('how.sections.spendingViz.federal.title') }}</h3>
        <p>{{ t('how.sections.spendingViz.federal.body') }}</p>
        <ul>
          <li>{{ t('how.sections.spendingViz.federal.items.health') }}</li>
          <li>{{ t('how.sections.spendingViz.federal.items.seniors') }}</li>
          <li>{{ t('how.sections.spendingViz.federal.items.families') }}</li>
          <li>{{ t('how.sections.spendingViz.federal.items.indigenous') }}</li>
          <li>{{ t('how.sections.spendingViz.federal.items.ei') }}</li>
          <li>{{ t('how.sections.spendingViz.federal.items.defense') }}</li>
          <li>{{ t('how.sections.spendingViz.federal.items.debtService') }}</li>
          <li>{{ t('how.sections.spendingViz.federal.items.publicDebt') }}</li>
          <li>{{ t('how.sections.spendingViz.federal.items.operations') }}</li>
          <li>{{ t('how.sections.spendingViz.federal.items.other') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.spendingViz.visualization.title') }}</h3>
        <p>{{ t('how.sections.spendingViz.visualization.body') }}</p>
        <ul>
          <li>{{ t('how.sections.spendingViz.visualization.items.y2023') }}</li>
          <li>{{ t('how.sections.spendingViz.visualization.items.y2024') }}</li>
          <li>{{ t('how.sections.spendingViz.visualization.items.y2026') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.spendingViz.personal.title') }}</h3>
        <p>{{ t('how.sections.spendingViz.personal.body') }}</p>
      </div>
      
      <div
        id="benefits-of-using-the-calculator"
        class="section animate-in"
      >
        <h2>{{ t('how.sections.benefits.title') }}</h2>
        
        <h3>{{ t('how.sections.benefits.accuracy.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.benefits.accuracy.items.upToDate') }}</li>
          <li>{{ t('how.sections.benefits.accuracy.items.incomeTypes') }}</li>
          <li>{{ t('how.sections.benefits.accuracy.items.credits') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.benefits.planning.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.benefits.planning.items.rate') }}</li>
          <li>{{ t('how.sections.benefits.planning.items.periods') }}</li>
          <li>{{ t('how.sections.benefits.planning.items.rrsp') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.benefits.transparency.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.benefits.transparency.items.allocation') }}</li>
          <li>{{ t('how.sections.benefits.transparency.items.priorities') }}</li>
          <li>{{ t('how.sections.benefits.transparency.items.connection') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.benefits.education.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.benefits.education.items.literacy') }}</li>
          <li>{{ t('how.sections.benefits.education.items.demystify') }}</li>
          <li>{{ t('how.sections.benefits.education.items.decisions') }}</li>
        </ul>
        
        <h3>{{ t('how.sections.benefits.accessibility.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.benefits.accessibility.items.free') }}</li>
          <li>{{ t('how.sections.benefits.accessibility.items.noReg') }}</li>
          <li>{{ t('how.sections.benefits.accessibility.items.mobile') }}</li>
          <li>{{ t('how.sections.benefits.accessibility.items.export') }}</li>
        </ul>
      </div>
      
      <div
        id="technical-implementation"
        class="section animate-in"
      >
        <h2>{{ t('how.sections.tech.title') }}</h2>
        <p>{{ t('how.sections.tech.body') }}</p>
        <ul>
          <li>{{ t('how.sections.tech.items.frontend') }}</li>
          <li>{{ t('how.sections.tech.items.state') }}</li>
          <li>{{ t('how.sections.tech.items.viz') }}</li>
          <li>{{ t('how.sections.tech.items.styling') }}</li>
          <li>{{ t('how.sections.tech.items.validation') }}</li>
          <li>{{ t('how.sections.tech.items.export') }}</li>
          <li>{{ t('how.sections.tech.items.realtime') }}</li>
          <li>{{ t('how.sections.tech.items.controls') }}</li>
          <li>{{ t('how.sections.tech.items.tooltips') }}</li>
          <li>{{ t('how.sections.tech.items.autobalance') }}</li>
        </ul>
      </div>
      
      <div
        id="data-sources-and-accuracy"
        class="section animate-in"
      >
        <h2>{{ t('how.sections.data.title') }}</h2>
        <p>{{ t('how.sections.data.body') }}</p>
        <ul>
          <li>{{ t('how.sections.data.items.rates') }}</li>
          <li>{{ t('how.sections.data.items.publicAccounts') }}</li>
          <li>{{ t('how.sections.data.items.budget2024') }}</li>
        </ul>
        <p>{{ t('how.sections.data.note') }}</p>
      </div>
      
      <div
        id="budget-simulator"
        class="section animate-in"
      >
        <h2>{{ t('how.sections.simulator.title') }}</h2>
        <p>{{ t('how.sections.simulator.body') }}</p>

        <h3>{{ t('how.sections.simulator.features.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.simulator.features.items.controls') }}</li>
          <li>{{ t('how.sections.simulator.features.items.realtime') }}</li>
          <li>{{ t('how.sections.simulator.features.items.viz') }}</li>
          <li>{{ t('how.sections.simulator.features.items.autobalance') }}</li>
          <li>{{ t('how.sections.simulator.features.items.tooltips') }}</li>
        </ul>

        <h3>{{ t('how.sections.simulator.mainCats.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.simulator.mainCats.items.social') }}</li>
          <li>{{ t('how.sections.simulator.mainCats.items.economic') }}</li>
          <li>{{ t('how.sections.simulator.mainCats.items.security') }}</li>
          <li>{{ t('how.sections.simulator.mainCats.items.environment') }}</li>
          <li>{{ t('how.sections.simulator.mainCats.items.international') }}</li>
        </ul>

        <h3>{{ t('how.sections.simulator.howTo.title') }}</h3>
        <ol>
          <li>{{ t('how.sections.simulator.howTo.items.adjust') }}</li>
          <li>{{ t('how.sections.simulator.howTo.items.monitor') }}</li>
          <li>{{ t('how.sections.simulator.howTo.items.autobalance') }}</li>
          <li>{{ t('how.sections.simulator.howTo.items.details') }}</li>
          <li>{{ t('how.sections.simulator.howTo.items.export') }}</li>
        </ol>

        <h3>{{ t('how.sections.simulator.results.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.simulator.results.items.totalRevenue') }}</li>
          <li>{{ t('how.sections.simulator.results.items.totalSpending') }}</li>
          <li>{{ t('how.sections.simulator.results.items.surplusDeficit') }}</li>
          <li>{{ t('how.sections.simulator.results.items.debtToGdp') }}</li>
          <li>{{ t('how.sections.simulator.results.items.categoryImpacts') }}</li>
        </ul>

        <h3>{{ t('how.sections.simulator.tips.title') }}</h3>
        <ul>
          <li>{{ t('how.sections.simulator.tips.items.startSmall') }}</li>
          <li>{{ t('how.sections.simulator.tips.items.autoBalance') }}</li>
          <li>{{ t('how.sections.simulator.tips.items.watchDeficit') }}</li>
          <li>{{ t('how.sections.simulator.tips.items.interconnected') }}</li>
          <li>{{ t('how.sections.simulator.tips.items.reviewTooltips') }}</li>
        </ul>

        <h3>{{ t('how.sections.simulator.taxCalc.title') }}</h3>
        <p>{{ t('how.sections.simulator.taxCalc.body') }}</p>
        
        <h4>{{ t('how.sections.simulator.personal.title') }}</h4>
        <ul>
          <li>{{ t('how.sections.simulator.personal.items.method') }}</li>
          <li>{{ t('how.sections.simulator.personal.items.baseRate') }}</li>
          <li>{{ t('how.sections.simulator.personal.items.baseAmount') }}</li>
          <li>{{ t('how.sections.simulator.personal.items.totalRevenue') }}</li>
          <li>{{ t('how.sections.simulator.personal.items.range') }}</li>
          <li>{{ t('how.sections.simulator.personal.items.credits') }}</li>
        </ul>

        <h4>{{ t('how.sections.simulator.corporate.title') }}</h4>
        <ul>
          <li>{{ t('how.sections.simulator.corporate.items.method') }}</li>
          <li>{{ t('how.sections.simulator.corporate.items.baseRate') }}</li>
          <li>{{ t('how.sections.simulator.corporate.items.baseAmount') }}</li>
          <li>{{ t('how.sections.simulator.corporate.items.totalRevenue') }}</li>
          <li>{{ t('how.sections.simulator.corporate.items.range') }}</li>
          <li>{{ t('how.sections.simulator.corporate.items.expenditures') }}</li>
        </ul>

        <h4>{{ t('how.sections.simulator.taxExpenditures.title') }}</h4>
        <ul>
          <li>
            <strong>{{ t('how.sections.simulator.taxExpenditures.personal.title') }}</strong>
            <ul>
              <li>{{ t('how.sections.simulator.taxExpenditures.personal.items.baseAmount') }}</li>
              <li>{{ t('how.sections.simulator.taxExpenditures.personal.items.netAmount') }}</li>
              <li>{{ t('how.sections.simulator.taxExpenditures.personal.items.impact') }}</li>
            </ul>
          </li>
          <li>
            <strong>{{ t('how.sections.simulator.taxExpenditures.corporate.title') }}</strong>
            <ul>
              <li>{{ t('how.sections.simulator.taxExpenditures.corporate.items.baseAmount') }}</li>
              <li>{{ t('how.sections.simulator.taxExpenditures.corporate.items.netAmount') }}</li>
              <li>{{ t('how.sections.simulator.taxExpenditures.corporate.items.impact') }}</li>
            </ul>
          </li>
        </ul>

        <p>{{ t('how.sections.simulator.summary') }}</p>
      </div>
      
      <div
        id="faq"
        class="section animate-in"
      >
        <h2>{{ t('how.sections.faq.title') }}</h2>
        
        <h3>{{ t('how.sections.faq.q1') }}</h3>
        <p>{{ t('how.sections.faq.a1') }}</p>
        
        <h3>{{ t('how.sections.faq.q2') }}</h3>
        <p>{{ t('how.sections.faq.a2') }}</p>
        
        <h3>{{ t('how.sections.faq.q3') }}</h3>
        <p>{{ t('how.sections.faq.a3') }}</p>
        
        <h3>{{ t('how.sections.faq.q4') }}</h3>
        <p>{{ t('how.sections.faq.a4') }}</p>
        
        <h3>{{ t('how.sections.faq.q5') }}</h3>
        <p>{{ t('how.sections.faq.a5') }}</p>
        
        <h3>{{ t('how.sections.faq.q6') }}</h3>
        <p>{{ t('how.sections.faq.a6') }}</p>

        <h3>{{ t('how.sections.faq.q7') }}</h3>
        <p>{{ t('how.sections.faq.a7') }}</p>

        <h3>{{ t('how.sections.faq.q8') }}</h3>
        <p>{{ t('how.sections.faq.a8') }}</p>

        <h3>{{ t('how.sections.faq.q9') }}</h3>
        <p>{{ t('how.sections.faq.a9') }}</p>

        <h3>{{ t('how.sections.faq.q10') }}</h3>
        <p>{{ t('how.sections.faq.a10') }}</p>

        <h3>{{ t('how.sections.faq.q11') }}</h3>
        <p>{{ t('how.sections.faq.a11') }}</p>

        <h3>{{ t('how.sections.faq.q12') }}</h3>
        <p>{{ t('how.sections.faq.a12') }}</p>
      </div>
      
      <div class="footer">
        <p>{{ t('how.footer.updated') }}</p>
        <p>
          {{ t('how.footer.contact') }}
          <a
            class="fi-link"
            href="mailto:fiscal-insights@outlook.com"
          >fiscal-insights@outlook.com</a>
        </p>
        <router-link
          to="/"
          class="back-link fi-link"
        >
          {{ t('how.footer.back') }}
        </router-link>
      </div>
    </div>
  </div>
</template>

<script>
/* eslint-disable */
import initAllAnimations from '../assets/howItWorksAnimations.js';
import MainNavigation from '@/components/MainNavigation.vue';
import { useI18n } from '@/i18n'

export default {
  name: 'HowItWorksView',
  components: {
    MainNavigation
  },
  metaInfo: {
    title: 'How It Works | Canada Tax Calculator Methodology and Features',
    meta: [
      { 
        name: 'description', 
        content: 'Learn how the Canada Tax Calculator works, its methodology, and benefits. Understand tax calculations, income types, and government spending visualization.' 
      }
    ]
  },
  mounted() {
    initAllAnimations();
  },
  setup() {
    const { t, locale, setLocale, locales } = useI18n()
    const currentLocale = locale
    return { t, currentLocale, setLocale, locales }
  },
  methods: {
    scrollToSection(sectionId) {
      const section = document.getElementById(sectionId);
      section.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
</script>

<style scoped>
.how-it-works-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
  line-height: 1.6;
  color: var(--fi-midnight);
  background: var(--fi-ivory);
  background-image: none;
}

.main-title {
  color: var(--fi-midnight);
  font-family: var(--fi-font-editorial);
  font-size: clamp(1.4rem, 2.2vw + 1rem, 2rem);
  font-weight: 400;
  letter-spacing: -0.015em;
  margin-bottom: 10px;
  text-align: center;
  text-shadow: none;
}

.language-switcher {
  display: flex;
  justify-content: center;
  margin: 0 0 1.25rem;
}

h2 {
  color: var(--fi-midnight);
  font-family: var(--fi-font-editorial);
  font-size: clamp(1.1rem, 1.6vw + 0.9rem, 1.5rem);
  font-weight: 400;
  margin-top: 30px;
  margin-bottom: 15px;
  border-bottom: 1px solid var(--fi-stone);
  padding-bottom: 5px;
}

h3 {
  color: var(--fi-midnight);
  font-family: var(--fi-font-ui);
  font-size: clamp(1rem, 1.2vw + 0.85rem, 1.25rem);
  font-weight: 600;
  line-height: 1.4;
  margin-top: 25px;
}

p, li {
  margin-bottom: 15px;
  color: var(--fi-midnight);
}

ul, ol {
  padding-left: 25px;
  margin-bottom: 20px;
}

.toc {
  background: var(--fi-surface);
  background-image: none;
  padding: 20px;
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  margin-top: 20px;
  margin-bottom: 30px;
  box-shadow: none;
}

.toc h2 {
  margin-top: 0;
}

.toc ol {
  margin-bottom: 0;
  counter-reset: item;
  list-style-type: none;
}

.toc ol li {
  counter-increment: item;
  margin-bottom: 10px;
  position: relative;
  padding-left: 30px;
}

.toc ol li::before {
  content: counter(item);
  background: var(--fi-midnight);
  color: var(--fi-ivory);
  font-weight: 600;
  font-size: 14px;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  position: absolute;
  left: 0;
}

.toc a {
  color: var(--fi-midnight);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.section {
  margin-bottom: 40px;
  background: var(--fi-surface);
  background-image: none;
  padding: 25px;
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  box-shadow: none;
}

.footer {
  margin-top: 60px;
  padding: 30px 0;
  border-top: 1px solid var(--fi-stone);
  text-align: center;
}

.back-link {
  display: inline-block;
  margin-top: 20px;
  padding: 10px 20px;
  background: var(--fi-midnight);
  color: var(--fi-ivory);
  text-decoration: none;
  border-radius: var(--fi-radius);
  font-weight: 600;
  box-shadow: none;
}

.back-link:hover,
.back-link:focus-visible {
  background: var(--fi-hover-midnight);
}

#faq h3 {
  cursor: pointer;
  position: relative;
}

#faq h3.active {
  background: var(--fi-ivory);
}

#faq p {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.3s ease, opacity 0.3s ease;
  opacity: 0;
  margin-left: 20px;
  border-left: 3px solid var(--fi-bronze);
  padding-left: 15px;
}

.footer a {
  color: var(--fi-midnight);
  text-decoration: underline;
}

@media (max-width: 768px) {
  .how-it-works-container { padding: 16px; }
  .section { padding: 16px; margin-bottom: 24px; }
  .toc { padding: 14px; }
}

@media (max-width: 480px) {
  .how-it-works-container { padding: 12px; }
  .section { padding: 14px; margin-bottom: 20px; }
  .toc { padding: 12px; }
}
</style>
