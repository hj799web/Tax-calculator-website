/* eslint-disable */
<template>
  <ErrorBoundary component-name="App">
    <div
      id="app"
      :class="{ 'calculator-page': $route.name === 'home' }"
    >
      <!-- Router View - This is where route components will be rendered -->
      <router-view v-if="$route.name !== 'home'" />

      <!-- Calculator content is shared by the explicit legacy route and its new alias. -->
      <main
        v-if="$route.name === 'home'"
        id="calculator-main"
        ref="calculatorMain"
        tabindex="-1"
      >
        <a
          class="calculator-skip"
          href="#calculator-workspace"
          @click="skipToCalculator"
        >
          {{ copy.skip }}
        </a>
        <header class="calculator-header">
          <div class="calculator-header__bar">
            <router-link
              to="/welcome"
              class="calculator-brand"
            >
              <img
                :src="logoUrl"
                :alt="t('home.alt.logo')"
                width="40"
                height="40"
              >
              <span>{{ copy.brand }}</span>
            </router-link>
            <PublicNavigation variant="calculator" />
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
          </div>
        </header>

        <div class="main-container">
          <h1
            class="main-title main-title--highlight"
            tabindex="-1"
          >
            {{ t('home.header.title') }}
          </h1>
          <p class="subtitle subtitle--highlight">
            {{ t('home.header.subtitle') }}
          </p>

          <Tabs
            v-model="activeTab"
            class="calculator-tabs calculator-tabs--secondary"
            variant="primary"
            :items="tabItems"
          >
            <template #default="{ activeTab: currentTab, getPanelProps }">
              <section
                v-show="currentTab === 'calculator'"
                v-bind="getPanelProps('calculator')"
                class="calculator-section budget-simulator"
              >
                <div
                  id="calculator-workspace"
                  class="calculator-wrapper"
                  tabindex="-1"
                >
                  <div class="calculator-inputs">
                    <section
                      id="calculator-income"
                      class="calculator-config"
                      aria-labelledby="calculator-config-title"
                      tabindex="-1"
                    >
                      <h2
                        id="calculator-config-title"
                        class="calculator-config__title fi-editorial"
                      >
                        {{ t('home.config.title') }}
                      </h2>
                      <section class="year-selector-section">
                        <div class="year-selector-container">
                          <h3 class="year-selector-title section-title">
                            {{ t('home.year.title') }}
                          </h3>
                          <div class="year-selector">
                            <button
                              v-for="year in yearStore.taxYears"
                              :key="year.id"
                              type="button"
                              :aria-pressed="yearStore.selectedTaxYear === year.id"
                              :class="['year-button', 'fi-button', { active: yearStore.selectedTaxYear === year.id, 'fi-button--outline': yearStore.selectedTaxYear !== year.id }]"
                              @click="yearStore.setSelectedTaxYear(year.id)"
                            >
                              {{ t('taxYear.incomeAndFiling', year) }}
                            </button>
                          </div>
                          <p class="year-selector-note">
                            {{ yearSelectorNote }}
                          </p>
                        </div>
                      </section>
                      <div class="calculator-config__region">
                        <label for="calculator-region">
                          {{ t('home.config.jurisdiction') }}
                        </label>
                        <ErrorBoundary component-name="RegionSelector">
                          <RegionSelector />
                        </ErrorBoundary>
                      </div>
                      <div class="calculator-primary-income">
                        <ErrorBoundary component-name="IncomeInput">
                          <IncomeInput />
                        </ErrorBoundary>
                      </div>
                      <ErrorBoundary component-name="SalaryRateSelector">
                        <SalaryRateSelector />
                      </ErrorBoundary>
                    </section>
                    <ErrorBoundary component-name="CalculatorView">
                      <CalculatorView />
                    </ErrorBoundary>
                  </div>
                  <ErrorBoundary component-name="ResultView">
                    <ResultView />
                  </ErrorBoundary>
                </div>
              </section>

              <section
                v-show="currentTab === 'breakdown'"
                v-bind="getPanelProps('breakdown')"
                class="income-section"
              >
                <h2 class="section-title section-title--highlight">
                  {{ t('home.sections.breakdown.title') }}
                </h2>
                <p class="section-description section-description--highlight">
                  {{ t('home.sections.breakdown.description') }}
                </p>
                <p class="calculator-note">
                  {{ t('home.sections.breakdown.illustrative') }}
                </p>
                <p class="calculator-note">
                  {{ t('taxYear.budgetFiscalYear', { fiscalYear: yearStore.budgetYear }) }}
                </p>
                <button
                  type="button"
                  class="fi-button fi-button--outline result-breakdown-link"
                  @click="activeTab = 'calculator'"
                >
                  {{ t('home.sections.breakdown.backToCalculator') }}
                </button>
                <ErrorBoundary component-name="FederalBudgetView">
                  <FederalBudgetView />
                </ErrorBoundary>
              </section>

              <section
                v-show="currentTab === 'categories'"
                v-bind="getPanelProps('categories')"
                class="budget-categories-section expenses-section"
              >
                <div class="section-header">
                  <h2 class="section-title">
                    {{ t('home.sections.categories.title') }}
                  </h2>
                  <button
                    class="toggle-section-button fi-button fi-button--outline"
                    @click="toggleBudgetCategories"
                  >
                    {{ t(showBudgetCategories ? 'home.actions.hide' : 'home.actions.show') }}
                  </button>
                </div>
                <transition name="fade">
                  <div v-if="showBudgetCategories">
                    <p class="section-description">
                      {{ t('taxYear.budgetFiscalYear', { fiscalYear: yearStore.budgetYear }) }}
                    </p>
                    <p class="calculator-note">
                      {{ t('home.sections.categories.illustrative') }}
                    </p>
                    <ErrorBoundary component-name="BudgetCategoriesView">
                      <BudgetCategoriesView :key="currentLocale" />
                    </ErrorBoundary>
                  </div>
                </transition>
              </section>

              <section
                v-show="currentTab === 'faqs'"
                v-bind="getPanelProps('faqs')"
                class="faq-section summary-section"
              >
                <div class="section-header">
                  <h2 class="section-title">
                    {{ t('home.sections.faqs.title') }}
                  </h2>
                  <button
                    class="toggle-section-button fi-button fi-button--outline"
                    @click="toggleFAQs"
                  >
                    {{ t(showFAQs ? 'home.actions.hide' : 'home.actions.show') }}
                  </button>
                </div>
                <transition name="fade">
                  <div v-if="showFAQs">
                    <ErrorBoundary component-name="FAQSection">
                      <FAQSection />
                    </ErrorBoundary>
                  </div>
                </transition>
              </section>

              <section
                v-show="currentTab === 'resources'"
                v-bind="getPanelProps('resources')"
                class="resources-section"
              >
                <h2 class="section-title">
                  {{ t('home.sections.resources.title') }}
                </h2>
                <p class="resources-description">
                  {{ t('home.sections.resources.description') }}
                </p>
                <div class="resources-links">
                  <router-link
                    to="/how-it-works"
                    class="resource-link fi-link"
                  >
                    {{ t('home.sections.resources.links.howItWorks') }}
                  </router-link>
                  <a
                    href="https://www.canada.ca/en/revenue-agency.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="resource-link fi-link"
                  >{{ t('home.sections.resources.links.cra') }}</a>
                  <a
                    href="https://www.canada.ca/en/department-finance.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="resource-link fi-link"
                  >{{ t('home.sections.resources.links.finance') }}</a>
                  <a
                    href="https://www.budget.canada.ca/2024/home-accueil-en.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="resource-link fi-link"
                  >{{ t('home.sections.resources.links.budget') }}</a>
                  <a
                    href="https://www.tpsgc-pwgsc.gc.ca/recgen/cpc-pac/index-eng.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="resource-link fi-link"
                  >{{ t('home.sections.resources.links.publicAccounts') }}</a>
                </div>
              </section>
            </template>
          </Tabs>
        </div>
      </main>

      <!-- Footer stays on calculator and supporting pages. The institutional homepage supplies its own footer. -->
      <footer
        v-if="$route.path !== '/welcome'"
        class="site-footer"
      >
        <div class="footer-content">
          <div class="footer-section">
            <h3>{{ t('home.footer.about.title') }}</h3>
            <p>{{ t('home.footer.about.body') }}</p>
          </div>
          <div class="footer-section">
            <h3>{{ t('home.footer.connect.title') }}</h3>
            <div class="social-links">
              <a
                href="mailto:fiscal-insights@outlook.com"
                class="social-link fi-link"
              >
                <img
                  src="@/assets/email-icon.svg"
                  :alt="t('home.alt.email')"
                  class="social-icon"
                >
                {{ t('home.footer.connect.contact') }}
              </a>
              <a
                href="https://www.instagram.com/fiscal_insights1/"
                target="_blank"
                rel="noopener noreferrer"
                class="social-link fi-link"
              >
                <img
                  src="https://cdn-icons-png.flaticon.com/512/87/87390.png"
                  :alt="t('home.alt.instagram')"
                  class="social-icon"
                >
                {{ t('home.footer.social.instagram') }}
              </a>
              <a
                href="https://www.linkedin.com/company/fiscal-insights-canada/?viewAsMember=true"
                target="_blank"
                rel="noopener noreferrer"
                class="social-link fi-link"
              >
                <img
                  src="https://cdn-icons-png.flaticon.com/512/174/174857.png"
                  :alt="t('home.alt.linkedin')"
                  class="social-icon"
                >
                {{ t('home.footer.social.linkedin') }}
              </a>
            </div>
          </div>
          <div class="footer-section">
            <h3>{{ t('home.footer.legal.title') }}</h3>
            <div class="legal-links">
              <router-link
                to="/terms-of-service"
                class="legal-link"
              >
                {{ t('home.footer.legal.terms') }}
              </router-link>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <p>
            {{ t('home.footer.bottom.contact') }} <a
              href="mailto:fiscal-insights@outlook.com"
              class="fi-link"
            >fiscal-insights@outlook.com</a>
          </p>
          <p>&copy; {{ new Date().getFullYear() }} {{ t('home.footer.bottom.copy') }}</p>
        </div>
      </footer>

      <!-- Beta Testing Button stays off the institutional homepage. -->
      <a
        v-if="$route.path !== '/welcome'"
        href="https://forms.gle/Yofdxnr1iLZ5fRJ8A"
        target="_blank"
        rel="noopener noreferrer"
        class="beta-button fi-button"
      >
        <span>{{ t('home.beta.cta') }}</span>
      </a>
    </div>
  </ErrorBoundary>
</template>

<script>
import { ref, computed, defineAsyncComponent, watch, onMounted, onBeforeUnmount } from 'vue'
import { useYearStore } from '@/domains/calculator/store/year.js'
import ErrorBoundary from '@/components/ErrorBoundary.vue'
import Tabs from '@/components/Tabs.vue'
import PublicNavigation from '@/components/PublicNavigation.vue'
import IncomeInput from '@/domains/calculator/components/IncomeInput.vue'
import { useI18n } from '@/i18n'
import { useRoute, useRouter } from 'vue-router'
import { isEvidenceExplorerAvailable, rememberResearchPreview } from '@/domains/evidence/access.js'
import { useElectoralEvidenceAccess } from '@/domains/electoral/composables/useElectoralEvidenceAccess.js'
import { homepageCopy } from '@/domains/homepage/data/homepageCopy.js'

// Lazy load heavy components for better initial page load
const CalculatorView = defineAsyncComponent({
  loader: () => import('@/views/CalculatorView.vue'),
  loadingComponent: { template: '<div class="loading-view">Loading calculator...</div>' },
  errorComponent: { template: '<div class="error-view">Failed to load calculator</div>' },
  delay: 200,
  timeout: 10000
})

const ResultView = defineAsyncComponent({
  loader: () => import('@/views/ResultView.vue'),
  loadingComponent: { template: '<div class="loading-view">Loading results...</div>' },
  errorComponent: { template: '<div class="error-view">Failed to load results</div>' },
  delay: 200,
  timeout: 10000
})

const FederalBudgetView = defineAsyncComponent({
  loader: () => import('@/views/FederalBudgetView.vue'),
  loadingComponent: { template: '<div class="loading-view">Loading budget view...</div>' },
  errorComponent: { template: '<div class="error-view">Failed to load budget view</div>' },
  delay: 200,
  timeout: 10000
})

const BudgetCategoriesView = defineAsyncComponent({
  loader: () => import('@/views/BudgetCategoriesView.vue'),
  loadingComponent: { template: '<div class="loading-view">Loading budget categories...</div>' },
  errorComponent: { template: '<div class="error-view">Failed to load budget categories</div>' },
  delay: 200,
  timeout: 10000
})

const FAQSection = defineAsyncComponent({
  loader: () => import('@/domains/faq/components/FAQSection.vue'),
  loadingComponent: { template: '<div class="loading-view">Loading FAQ...</div>' },
  errorComponent: { template: '<div class="error-view">Failed to load FAQ</div>' },
  delay: 200,
  timeout: 10000
})

// Keep lightweight components as regular imports
import SalaryRateSelector from '@/domains/calculator/components/SalaryRateSelector.vue'
import RegionSelector from '@/domains/calculator/components/RegionSelector.vue'

export default {
  name: 'App',
  components: {
    Tabs,
    PublicNavigation,
    IncomeInput,
    CalculatorView,
    ResultView,
    FederalBudgetView,
    BudgetCategoriesView,
    FAQSection,
    SalaryRateSelector,
    RegionSelector,
    ErrorBoundary
  },
  setup() {
    const yearStore = useYearStore()
    const { t, locale } = useI18n()
    const route = useRoute()
    const router = useRouter()
    const supportedTabs = ['calculator', 'breakdown', 'categories', 'faqs', 'resources']
    const evidenceAvailable = computed(() => isEvidenceExplorerAvailable(route.query))
    const electoralAvailable = useElectoralEvidenceAccess()
    watch(() => route.query, query => rememberResearchPreview(query), { immediate: true })
    const locales = [
      { code: 'en', labelKey: 'home.language.english' },
      { code: 'fr', labelKey: 'home.language.french' }
    ]
    const currentLocale = computed(() => locale.value)
    const copy = computed(() => homepageCopy(locale.value))
    const calculatorMain = ref(null)
    const skipToCalculator = (event) => {
      event.preventDefault()
      const workspace = document.getElementById('calculator-workspace')
      const visibleWorkspace = workspace && workspace.getClientRects().length > 0
      const target = visibleWorkspace ? workspace : calculatorMain.value
      if (!target) return
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
    const setLocale = (code) => {
      if (locale.value === code) {
        return
      }
      locale.value = code
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('locale', code)
      }
    }

    const showBudgetCategories = ref(false)
    const showFAQs = ref(false)
    const activeTab = ref('calculator')
    const syncingTabFromRoute = ref(false)
    const tabItems = computed(() => [
      { id: 'calculator', label: t('home.tabs.calculator'), panelId: 'calculator-panel' },
      { id: 'breakdown', label: t('home.tabs.breakdown'), panelId: 'how-it-works' },
      { id: 'categories', label: t('home.tabs.categories'), panelId: 'budget-categories-section' },
      { id: 'faqs', label: t('home.tabs.faqs'), panelId: 'faq-section' },
      { id: 'resources', label: t('home.tabs.resources'), panelId: 'resources-section' }
    ])

    const logoUrl = computed(() => {
      return new URL('@/assets/fiscal-insights-logo.webp', import.meta.url).href
    })

    const toggleBudgetCategories = () => {
      showBudgetCategories.value = !showBudgetCategories.value
    }

    const toggleFAQs = () => {
      showFAQs.value = !showFAQs.value
    }

    const yearSelectorNote = computed(() => {
      if (yearStore.provisional) return t('taxYear.provisional');
      return t('home.year.note.uniform', {
        rateYear: yearStore.rateYear
      })
    })

    const applyTabFromRoute = (tab) => {
      const nextTab = supportedTabs.includes(tab) ? tab : 'calculator'
      if (activeTab.value === nextTab) return
      syncingTabFromRoute.value = true
      activeTab.value = nextTab
      syncingTabFromRoute.value = false
    }

    watch(() => route.query.tab, (tab) => {
      if (route.name !== 'home') return
      applyTabFromRoute(typeof tab === 'string' ? tab : '')
    }, { immediate: true })

    watch(activeTab, (value) => {
      if (value === 'categories' && !showBudgetCategories.value) {
        showBudgetCategories.value = true
      }
      if (value === 'faqs' && !showFAQs.value) {
        showFAQs.value = true
      }
      if (route.name !== 'home' || syncingTabFromRoute.value) return
      const current = typeof route.query.tab === 'string' ? route.query.tab : 'calculator'
      if (current === value || (value === 'calculator' && !route.query.tab)) return
      const query = { ...route.query }
      if (value === 'calculator') delete query.tab
      else query.tab = value
      router.push({ query }).catch(() => {})
    })

    const handleExternalTabNavigate = (event) => {
      const requestedTab = event.detail?.tab
      if (!requestedTab) {
        return
      }

      const target = tabItems.value.find((item) => item.id === requestedTab)
      if (target) {
        activeTab.value = target.id
      }
    }

    onMounted(() => {
      window.addEventListener('tax-tabs:navigate', handleExternalTabNavigate)
    })

    onBeforeUnmount(() => {
      window.removeEventListener('tax-tabs:navigate', handleExternalTabNavigate)
    })

    return {
      yearStore,
      showBudgetCategories,
      showFAQs,
      activeTab,
      tabItems,
      router,
      logoUrl,
      locales,
      currentLocale,
      copy,
      calculatorMain,
      skipToCalculator,
      setLocale,
      yearSelectorNote,
      electoralAvailable,
      t,
      evidenceAvailable,
      toggleBudgetCategories,
      toggleFAQs
    }
  }
}
</script>

<style>
/* Theme tokens (light + dark) */
:root {
  --bg: #ffffff;
  --fg: #111827;           /* slate-900 */
  --muted: #6b7280;        /* gray-500 */
  --surface: #ffffff;      /* card surface */
  --surface-muted: #f9fafb;/* subtle background */
  --border: rgba(17, 24, 39, 0.08);
  --accent: #22d3ee;       /* cyan-400 */
  --success: #10b981;      /* emerald-500 */
  --danger: #ef4444;       /* red-500 */
  --radius: 8px;
  --shadow-sm: 0 2px 8px rgba(0,0,0,.08);
  --shadow: 0 8px 24px rgba(0,0,0,.12);
  --nums: tabular-nums;
}

.dark {
  --bg: #0b0f19;
  --fg: #e5e7eb;
  --muted: #9ca3af;
  --surface: #0f1424;
  --surface-muted: #0c1220;
  --border: rgba(255,255,255,0.08);
  --accent: #60a5fa;       /* blue-400 */
  --shadow-sm: 0 2px 8px rgba(0,0,0,.35);
  --shadow: 0 16px 40px rgba(0,0,0,.45);
}
/* Global crisp rendering improvements */
* {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  image-rendering: -webkit-optimize-contrast;
  image-rendering: crisp-edges;
}

/* Base styles */
#app {
  font-family: var(--fi-font-ui);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: var(--fg);
  text-rendering: optimizeLegibility;
  min-height: 100vh;
  position: relative;
  z-index: 1;
}

body {
  font-family: var(--fi-font-ui);
  background: var(--fi-ivory);
  margin: 0;
  padding: 0;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  min-height: 100vh;
  overflow-x: visible;
}

/* Improve crispness for all text elements */
h1, h2, h3, h4, h5, h6, p, span, div, label, input, button, select, textarea {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

/* Improve crispness for icons */
.material-icons, .icon {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  font-feature-settings: 'liga' 1;
}

/* Optimize for high DPI displays */
@media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
  * {
    border-width: 0.5px;
  }
}

/* Ensure crisp rendering on all browsers */
@supports (-webkit-appearance: none) {
  .calculator-container,
  .result-box,
  .calculator-section,
  .faq-section,
  .budget-categories-section,
  .resources-section,
  .year-selector-container,
  .simulator-card {
    transform: none;
    backface-visibility: visible;
  }
}

/* Keep the live layout at native size on small screens. */
@media (max-width: 768px) {
  #app {
    transform: none;
    width: 100%;
    margin-left: 0;
  }
}

.main-container {
  max-width: 1000px;
  margin: 40px auto;
  padding: 0 20px;
}

.logo-container {
  text-align: center;
  margin-bottom: 15px;
}

.site-logo {
  max-width: 180px;
  height: auto;
  transition: transform 0.3s ease;
}

.site-logo:hover {
  transform: scale(1.05);
}

.main-title {
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-3xl);
  color: var(--fg);
  margin-bottom: 8px;
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
  text-align: center;
}

/* Modern navigation */
.main-navigation {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin: 10px 0 0;
}
.header-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
  margin: 15px 0 0;
}

.language-switcher,
.language-button,
.nav-link {
  font-family: var(--fi-font-ui);
}

.welcome-link {
  display: block;
  text-align: center;
  color: var(--fi-midnight);
  text-decoration: none;
  margin-bottom: 10px;
  font-size: 18px;
  transition: color 0.3s;
}

.welcome-link:hover {
  color: var(--fi-hover-midnight);
  text-decoration: underline;
}

.subtitle {
  font-size: 18px;
  color: var(--muted);
  text-align: center;
  max-width: 800px;
  margin: 0 auto 30px;
}

.section-title {
  color: var(--fi-midnight);
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-2xl);
  margin-top: 40px;
  margin-bottom: 20px;
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
  text-align: center;
  text-shadow: none;
  transition: none;
}

.section-title:hover {
  transform: scale(1.02);
}

.section-description {
  text-align: center;
  color: #7f8c8d;
  margin-bottom: 30px;
  max-width: 800px;
  margin-left: auto;
  margin-right: auto;
}

.salary-selector-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 30px;
}

.salary-selector {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  overflow: visible;
}

.salary-option {
  margin: 0;
  white-space: normal;
}

.input-field::placeholder {
  font-style: italic;
  color: #7f8c8d;
}

.select-region option[disabled],
#maritalStatus option[disabled] {
  font-style: italic;
  color: #7f8c8d;
}

.calculator-wrapper {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.calculator-container,
.result-box,
.calculator-section,
.faq-section,
.budget-categories-section,
.resources-section,
.year-selector-container {
  background: var(--fi-surface) !important;
  border-radius: var(--fi-radius);
  box-shadow: none;
  border: 1px solid var(--fi-stone);
  flex: 1 1 280px;
  min-width: 0;
  max-width: 100%;
  transition: none;
}

.calculator-container:hover,
.result-box:hover {
  transform: none;
  box-shadow: none;
}

.title {
  color: #2c3e50;
  font-size: 24px;
  margin-bottom: 10px;
  font-weight: 600;
}

.description {
  color: #7f8c8d;
  font-size: 18px;
  margin-bottom: 20px;
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 25px;
  background: #f8f9fa;
  padding: 20px;
  border-radius: 10px;
  margin: 15px 0;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.input-group:hover {
  transform: none;
  box-shadow: none;
}

.select-region,
.input-field {
  width: 100%;
}

.input-label {
  font-size: 16px;
  color: #2c3e50;
  margin-bottom: 5px;
}

.result-title {
  font-size: 22px;
  margin-bottom: 15px;
  font-weight: 600;
}

.result-item {
  display: flex;
  justify-content: space-between;
  font-size: 18px;
  margin-bottom: 10px;
}

.total-tax {
  border-top: 1px solid #bdc3c7;
  padding-top: 10px;
  font-weight: 600;
}

.net-income {
  border-top: 2px solid #27ae60;
  padding-top: 10px;
  font-size: 20px;
  font-weight: 600;
  color: #27ae60;
}

.placeholder-text {
  font-size: 16px;
  color: #e74c3c;
  text-align: center;
  margin-top: 50px;
}

.allocation-description {
  display: block;  
  text-align: center;
  margin: 0 auto 20px; 
  width: 100%; 
}


.export-button {
  margin-top: 20px;
}

.tax-pie-chart-container {
  position: relative;
  height: 400px;
  width: 100%;
  margin: 40px 0;
  transition: none;
}

.tax-pie-chart-container:hover {
  transform: none;
  box-shadow: none;
}

/*.tax-pie-chart-container canvas {
  max-width: 100%;
  height: 100% !important;
}*/



/*.pie-chart-item {
  flex: 0 0 auto;
  min-width: 500px;
  max-width: 500px;
  height: 500px;
  width: 500px;
  margin: 40px auto;
  position: relative;
}*/

/*.pie-chart-item canvas {
  width: 100% !important;
  height: 100% !important;
}*/

/*.allocation-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 18px;
  margin-bottom: 20px;
  font-weight: bold;
  color: #2c3e50;
  background: linear-gradient(135deg, #f8f9fa, #e0e0e0);
  padding: 15px 20px;
  border-radius: 8px;
  box-shadow: inset 0 0 5px rgba(0, 0, 0, 0.1);
}*/

.allocation-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 20px;
  justify-content: center;
}

.filter-label {
  font-size: 16px;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: color 0.3s;
}

.filter-label:hover {
  color: #2980b9;
}

.sort-button {
  margin-bottom: 10px;
}

.allocation-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 10px;
}

.allocation-table th,
.allocation-table td {
  border: 1px solid var(--fi-stone);
  padding: 10px;
  text-align: left;
}

.allocation-table th {
  background-color: var(--fi-ivory);
  color: var(--fi-muted-text);
}

.allocation-table tbody tr:nth-child(even) {
  background-color: var(--fi-ivory);
}

.allocation-table tbody tr:hover {
  background-color: var(--fi-stone);
}

.toggle-all-button {
  padding: 8px 16px;
  background-color: #8e44ad;
  color: #ffffff;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.toggle-all-button:hover {
  background-color: #732d91;
}

.toggle-description-button {
  margin-top: 10px;
  padding: 8px 16px;
  background-color: #3498db;
  color: #ffffff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.toggle-description-button:hover {
  background-color: #2980b9;
}

.budget-category {
  margin-bottom: 20px;
}

.category-description {
  margin-top: 15px;
}

.subsections {
  margin-top: 15px;
  padding-left: 20px;
  border-left: 3px solid #bdc3c7;
}

.subsection {
  margin-top: 10px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Collapsible section styling */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.toggle-section-button {
  font-size: 14px;
}

/* Animation for collapsible sections */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.5s, max-height 0.5s;
  max-height: 1000px;
  overflow: hidden;
}

.fade-enter-from, .fade-leave-to {
  opacity: 0;
  max-height: 0;
}

/* Footer Styles */
.site-footer {
  background-color: var(--fi-ivory);
  color: var(--fi-midnight);
  padding: 40px 20px 20px;
  margin-top: 60px;
  border-top: 1px solid var(--fi-stone);
  border-radius: 0;
  box-shadow: none;
}

.footer-content {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  max-width: 1000px;
  margin: 0 auto;
}

.footer-section {
  flex: 1;
  min-width: 250px;
  margin-bottom: 30px;
  padding: 0 15px;
}

.footer-section h3 {
  color: var(--fi-midnight);
  margin-bottom: 20px;
  font-family: var(--fi-font-ui);
  font-size: var(--fi-text-lg);
  position: relative;
  padding-bottom: 10px;
  font-weight: 600;
  line-height: 1.4;
}

.footer-section h3:after {
  content: '';
  position: absolute;
  left: 0;
  bottom: 0;
  width: 50px;
  height: 2px;
  background-color: var(--fi-bronze);
}

.footer-section p {
  color: var(--fi-muted-text);
  line-height: 1.6;
  margin-bottom: 10px;
}

.social-links {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 15px;
}

.social-link {
  display: flex;
  align-items: center;
  color: var(--fi-midnight);
  text-decoration: none;
  transition: none;
  padding: 10px;
  border-radius: var(--fi-radius);
  background-color: var(--fi-surface);
  border: 1px solid var(--fi-stone);
}

.social-icon {
  width: 32px;
  height: 32px;
  margin-right: 15px;
  object-fit: contain;
  transition: none;
  border-radius: var(--fi-radius);
  padding: 3px;
  background-color: var(--fi-ivory);
  border: 1px solid var(--fi-stone);
  filter: none;
}

.social-link:hover .social-icon {
  transform: none;
  background-color: var(--fi-stone);
}

.social-link:hover {
  color: var(--fi-midnight);
  transform: none;
  background-color: var(--fi-stone);
}

.footer-bottom {
  text-align: center;
  padding-top: 20px;
  margin-top: 20px;
  border-top: 1px solid var(--fi-stone);
}

.footer-bottom p {
  color: var(--fi-muted-text);
  font-size: 14px;
}

@media (max-width: 768px) {
  .footer-content {
    flex-direction: column;
  }
  
  .footer-section {
    margin-bottom: 30px;
  }
  
  .social-link {
    padding: 12px;
  }
  
  .social-icon {
    width: 28px;
    height: 28px;
  }
}

footer {
  background: var(--fi-ivory);
  padding: 24px 16px;
  border-radius: var(--fi-radius);
  border: 1px solid var(--fi-stone);
  box-shadow: none;
  margin-top: 40px;
  text-align: center;
}

footer p {
  color: var(--fi-muted-text);
  margin: 10px 0;
}

.calculator-section {
  background: var(--fi-surface);
  padding: 30px;
  border-radius: var(--fi-radius);
  box-shadow: none;
  margin: 40px 0;
  transition: none;
}

.calculator-section:hover {
  transform: none;
  box-shadow: none;
}

.budget-categories-section {
  background: var(--fi-surface);
  padding: 30px;
  border-radius: var(--fi-radius);
  box-shadow: none;
  margin: 40px 0;
  transition: none;
}

.budget-categories-section:hover {
  transform: none;
  box-shadow: none;
}

.faq-section {
  background: var(--fi-surface);
  padding: 30px;
  border-radius: var(--fi-radius);
  border: 1px solid var(--fi-stone);
  box-shadow: none;
  margin: 40px 0;
  transition: none;
}

.faq-section:hover {
  transform: none;
  box-shadow: none;
}

.faq-item {
  background: var(--fi-ivory);
  padding: 20px;
  border-radius: var(--fi-radius);
  border: 1px solid var(--fi-stone);
  margin: 15px 0;
  cursor: pointer;
  transition: none;
}

.faq-item:hover {
  transform: none;
  box-shadow: none;
}

.resources-section {
  margin: 40px auto;
  padding: 20px;
  background: var(--fi-surface);
  border-radius: var(--fi-radius);
  border: 1px solid var(--fi-stone);
  box-shadow: none;
  text-align: center;
}

.resources-links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 20px;
  margin-top: 20px;
}

.resource-link {
  display: inline-block;
  padding: 10px 20px;
  background-color: var(--fi-ivory);
  color: var(--fi-midnight);
  text-decoration: none;
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  transition: none;
}

.beta-button {
  position: static;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: fit-content;
  max-width: calc(100% - 24px);
  margin: 16px auto 24px;
}

.beta-subtext {
  font-size: 12px;
  opacity: 0.9;
  margin-top: 3px;
  font-weight: normal;
}

/* High Contrast Mode */
@media (forced-colors: active) {
  .nav-link {
    border: 2px solid CanvasText;
  }
  
  .nav-link.router-link-active {
    border: 2px solid CanvasText;
  }
}

.resources-description {
  text-align: center;
  margin-bottom: 20px;
  color: #555;
  max-width: 800px;
  margin-left: auto;
  margin-right: auto;
}

/* Mobile responsiveness */
@media (max-width: 768px) {
  .main-title {
    font-size: var(--fi-text-2xl);
    margin-bottom: 1.5rem;
  }
  
  .subtitle {
    font-size: 0.9rem;
    margin-bottom: 1.5rem;
  }
  
  .main-navigation {
    flex-wrap: wrap;
  }
  
  .calculator-section, .faq-section, .budget-categories-section, .resources-section {
    padding: 1rem;
    margin: 1rem 0;
  }

  .main-container {
    padding: 0 12px;
  }
  
  .section-title {
    font-size: var(--fi-text-xl);
    margin-bottom: 1.25rem;
  }
  
  .section-description {
    font-size: 0.9rem;
    margin-bottom: 1.5rem;
    line-height: 1.6;
  }
  
  .resources-description {
    font-size: 0.9rem;
    margin: 1.5rem auto;
    padding: 0 1rem;
  }
  
  .resource-link {
    padding: 0.75rem 1.25rem;
    font-size: 0.9rem;
    margin: 0.5rem 0;
  }
  
  .site-logo {
    max-width: 140px;
    margin: 1rem auto;
  }
  
  .footer-section {
    padding: 1.5rem;
    margin: 1rem 0;
  }
  
  .footer-section h3 {
    font-size: var(--fi-text-lg);
    margin-bottom: 1rem;
  }
  
  .footer-section p, .footer-bottom p {
    font-size: 0.85rem;
    margin: 0.75rem 0;
  }
  
  .social-link {
    font-size: 0.85rem;
    padding: 0.5rem;
    margin: 0.25rem;
  }
  
  .social-icon {
    width: 16px;
    height: 16px;
    margin: 0 0.25rem;
  }
  
  .beta-button {
    padding: 0.75rem 1.25rem;
    font-size: 14px;
  }
  
  .beta-subtext {
    font-size: 10px;
    margin-top: 0.25rem;
  }
}

/* Global Button Styles */
button, .button {
  padding: 0.75rem 1.5rem;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

button:hover, .button:hover {
  background: #2980b9;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

/* Secondary Button Style */
button.secondary, .button.secondary {
  background: #718096;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

button.secondary:hover, .button.secondary:hover {
  background: #4a5568;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

/* Success Button Style */
button.success, .button.success {
  background: var(--fi-midnight);
  box-shadow: none;
}

button.success:hover, .button.success:hover {
  background: var(--fi-hover-midnight);
  box-shadow: none;
}

/* Danger Button Style */
button.danger, .button.danger {
  background: #e53e3e;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

button.danger:hover, .button.danger:hover {
  background: #c53030;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

/* Small Button Style */
button.small, .button.small {
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
}

/* Large Button Style */
button.large, .button.large {
  padding: 1rem 2rem;
  font-size: 1.125rem;
}

/* Disabled Button Style */
button:disabled, .button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: #cbd5e0;
  box-shadow: none;
}

/* Remove 3D effects and complex transitions */
button::before, .button::before {
  display: none;
}

/* Touch Device Optimizations */
@media (hover: none) {
  button:hover, .button:hover {
    transform: none;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }
  
  button:active, .button:active {
    background: #2980b9;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  button, .button {
    transition: none;
  }
}

/* High Contrast Mode */
@media (forced-colors: active) {
  button, .button {
    border: 2px solid CanvasText;
  }
}

.year-selector-section {
  margin: 1.25rem 0;
}

.year-selector-container {
  background: var(--fi-surface);
  backdrop-filter: none;
  border-radius: var(--fi-radius);
  padding: 2rem;
  box-shadow: none;
  border: 1px solid var(--fi-stone);
  animation: none;
}

.year-selector-title {
  font-family: var(--fi-font-editorial);
  font-size: var(--fi-text-2xl);
  font-weight: 400;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--fi-midnight);
  margin-bottom: 1.5rem;
  text-align: center;
  background: none;
  -webkit-text-fill-color: currentColor;
  text-shadow: none;
  transition: none;
}

.year-selector-title:hover {
  transform: none;
}

@media (max-width: 768px) {
  .year-selector-title {
    font-size: var(--fi-text-xl);
  }
}

.year-selector {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
  margin-bottom: 1rem;
  perspective: 1000px;
}

.year-button {
  min-width: 120px;
}

.year-selector-note {
  text-align: center;
  color: var(--fi-muted-text);
  font-size: 0.9rem;
  margin-top: 1rem;
  padding: 0.75rem;
  background: var(--fi-ivory);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  transition: none;
}

.year-selector-note:hover {
  background: var(--fi-ivory);
  transform: none;
}

/* Touch Device Optimizations */
@media (hover: none) {
  .year-button:hover {
    transform: none;
  }
  
  .year-button:active {
    transform: none;
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .year-button,
  .year-button::before,
  .year-selector-title,
  .year-selector-note {
    transition: none;
    transform: none !important;
  }
}

/* High Contrast Mode */
@media (forced-colors: active) {
  .year-button {
    border: 2px solid CanvasText;
  }
  
  .year-button.active {
    border: 2px solid CanvasText;
  }
}

/* 1. Add new highlight classes */
.main-title--highlight {
  color: var(--fi-midnight);
  font-weight: 400;
  text-shadow: none;
}
.subtitle--highlight {
  color: var(--fi-muted-text);
  text-shadow: none;
}
.section-title--highlight {
  color: var(--fi-midnight);
  font-weight: 400;
  text-shadow: none;
}
.section-description--highlight {
  color: var(--fi-muted-text);
  text-shadow: none;
}

.calculator-tabs {
  margin-top: 2.5rem;
}

.tax-highlight {
  animation: none;
  box-shadow: none;
  outline: 2px solid var(--fi-bronze);
  outline-offset: 2px;
  border-radius: var(--fi-radius);
}

/* Loading and Error States for Lazy Components */
.loading-view {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  color: #3498db;
  font-weight: 600;
  font-size: 1.1rem;
  background: var(--fi-surface);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  backdrop-filter: none;
  margin: 2rem auto;
  max-width: 600px;
  box-shadow: none;
  animation: none;
}

.loading-view::before {
  content: "⏳";
  margin-right: 0.75rem;
  font-size: 1.5em;
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  .loading-view,
  .loading-view::before {
    animation: none;
  }
}

.error-view {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  color: #e74c3c;
  font-weight: 600;
  font-size: 1.1rem;
  background: var(--fi-error-bg);
  border: 1px solid var(--fi-error);
  border-radius: var(--fi-radius);
  backdrop-filter: none;
  margin: 2rem auto;
  max-width: 600px;
  box-shadow: none;
}

.error-view::before {
  content: "⚠️";
  margin-right: 0.75rem;
  font-size: 1.5em;
}

@keyframes loadingPulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.02);
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
