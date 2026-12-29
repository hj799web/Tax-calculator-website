<template>
  <div
    class="fi-design"
    :lang="locale === 'fr' ? 'fr-CA' : 'en-CA'"
  >
    <p class="fi-dev-banner">
      {{ copy.banner }}
    </p>
    <FiSectionLink
      class="fi-skip"
      section="fi-main"
    >
      {{ copy.skip }}
    </FiSectionLink>
    <FiHeader
      :locale="locale"
      :copy="copy"
      @update:locale="locale = $event"
    />

    <main
      id="fi-main"
      class="fi-container fi-stack"
      tabindex="-1"
    >
      <header class="fi-stack fi-stack--tight">
        <p class="fi-kicker">
          {{ copy.kicker }}
        </p>
        <h1 class="fi-editorial fi-heading">
          {{ copy.pageTitle }}
        </h1>
        <p class="fi-body">
          {{ copy.pageLead }}
        </p>
      </header>

      <nav
        class="fi-showcase-nav"
        :aria-label="copy.pageTitle"
      >
        <FiSectionLink
          class="fi-link"
          section="palette"
        >
          {{ copy.palette }}
        </FiSectionLink>
        <FiSectionLink
          class="fi-link"
          section="typography"
        >
          {{ copy.typography }}
        </FiSectionLink>
        <FiSectionLink
          class="fi-link"
          section="icons"
        >
          {{ copy.icons }}
        </FiSectionLink>
        <FiSectionLink
          class="fi-link"
          section="composition-home"
        >
          {{ copy.compositions }}
        </FiSectionLink>
      </nav>

      <section
        id="palette"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.palette }}
        </h2>
        <div class="fi-grid fi-grid--4">
          <div
            v-for="swatch in palette"
            :key="swatch.name"
            class="fi-swatch-card"
          >
            <span
              class="fi-swatch-chip"
              :style="{ background: swatch.value }"
            />
            <strong>{{ swatch.name }}</strong>
            <span class="fi-caption">{{ swatch.value }}</span>
          </div>
        </div>
      </section>

      <section
        id="typography"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.typography }}
        </h2>
        <p class="fi-kicker">
          {{ copy.kicker }}
        </p>
        <p class="fi-editorial fi-display">
          {{ copy.displayLead }}
          <span class="fi-accent">{{ copy.displayAccent }}</span>
        </p>
        <h3 class="fi-editorial fi-heading">
          {{ copy.headingSample }}
        </h3>
        <p class="fi-dashboard-title">
          {{ copy.budgetPage }}
        </p>
        <p class="fi-body">
          {{ copy.bodySample }}
        </p>
        <p class="fi-research-copy">
          {{ copy.researchSample }}
        </p>
        <p class="fi-caption">
          {{ copy.captionSample }}
        </p>
        <p class="fi-footnote">
          {{ copy.footnoteSample }}
        </p>
        <p class="fi-body">
          {{ copy.frenchSupport }}
        </p>
      </section>

      <section
        id="financial-type"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.financialType }}
        </h2>
        <p class="fi-metric__value fi-number">
          {{ locale === 'fr' ? '1 234,5' : '1,234.5' }}
        </p>
        <p class="fi-caption">
          {{ copy.metricNote }}
        </p>
        <div class="fi-cluster">
          <FiAmount
            :value="12.4"
            :locale="locale"
            kind="surplus"
            :kind-label="copy.surplus"
          />
          <FiAmount
            :value="-8.1"
            :locale="locale"
            kind="deficit"
            :kind-label="copy.deficit"
          />
          <FiAmount
            :value="0"
            :locale="locale"
          />
          <FiAmount
            :value="null"
            :locale="locale"
            :unavailable-label="copy.unavailable"
            kind="unavailable"
          />
          <FiAmount
            :value="nonFiniteInfinity"
            :locale="locale"
            :unavailable-label="copy.unavailable"
            kind="unavailable"
          />
          <FiAmount
            :value="nonFiniteNaN"
            :locale="locale"
            :unavailable-label="copy.unavailable"
            kind="unavailable"
          />
        </div>
      </section>

      <section
        id="buttons"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.buttons }}
        </h2>
        <div class="fi-cluster">
          <button
            class="fi-button"
            type="button"
          >
            {{ copy.primary }}
            <FiIcon name="arrow-right" />
          </button>
          <button
            class="fi-button fi-button--outline"
            type="button"
          >
            {{ copy.secondary }}
          </button>
          <FiSectionLink
            class="fi-link"
            section="methodology"
          >
            {{ copy.textLink }}
          </FiSectionLink>
          <FiTooltip
            :label="copy.tooltip"
            :text="copy.tooltipText"
          />
        </div>
      </section>

      <section
        id="forms"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.forms }}
        </h2>
        <div class="fi-grid fi-grid--2">
          <label class="fi-field">
            <span class="fi-label">{{ copy.incomeLabel }}</span>
            <input
              class="fi-input fi-input-numeric"
              type="text"
              inputmode="decimal"
              value="0"
            >
          </label>
          <label class="fi-field">
            <span class="fi-label">{{ copy.provinceLabel }}</span>
            <select class="fi-select">
              <option>{{ copy.ontario }}</option>
              <option>{{ copy.quebec }}</option>
              <option>{{ copy.newfoundland }}</option>
            </select>
          </label>
        </div>
        <label class="fi-field">
          <span class="fi-label">{{ copy.sliderLabel }}: {{ sliderValue }}%</span>
          <input
            v-model="sliderValue"
            class="fi-slider"
            type="range"
            min="0"
            max="100"
          >
        </label>
        <label class="fi-check">
          <input
            v-model="checked"
            type="checkbox"
          >
          <span>{{ copy.checkboxLabel }}</span>
        </label>
        <fieldset class="fi-field">
          <legend class="fi-label">
            {{ copy.radioLegend }}
          </legend>
          <label class="fi-radio">
            <input
              v-model="figureStatus"
              type="radio"
              value="actual"
            >
            <span>{{ copy.actual }}</span>
          </label>
          <label class="fi-radio">
            <input
              v-model="figureStatus"
              type="radio"
              value="projection"
            >
            <span>{{ copy.projection }}</span>
          </label>
        </fieldset>
        <FiTabs
          id="fi-showcase-tabs"
          v-model="tab"
          :label="copy.tabList"
          :items="[{ id: 'overview', label: copy.overview }, { id: 'notes', label: copy.notes }]"
        >
          <template #overview>
            <p class="fi-body">
              {{ copy.bodySample }}
            </p>
          </template>
          <template #notes>
            <p class="fi-research-copy">
              {{ copy.researchSample }}
            </p>
          </template>
        </FiTabs>
        <details class="fi-disclosure">
          <summary>
            {{ copy.expand }}
            <FiIcon name="expansion" />
          </summary>
          <p class="fi-research-copy">
            {{ copy.expandBody }}
          </p>
        </details>
      </section>

      <section
        id="icons"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.icons }}
        </h2>
        <div class="fi-icon-grid">
          <div
            v-for="[icon, key] in educationalIconCards"
            :key="icon"
            class="fi-icon-card"
          >
            <FiIcon
              :name="icon"
              size="lg"
            />
            <span>{{ copy[key] }}</span>
          </div>
        </div>
        <div class="fi-icon-grid">
          <div
            v-for="[icon, key] in functionalIconCards"
            :key="icon"
            class="fi-icon-card"
          >
            <FiIcon
              :name="icon"
              :decorative="false"
              :label="copy[key]"
            />
            <span>{{ copy[key] }}</span>
          </div>
        </div>
      </section>

      <section
        id="metrics"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.metrics }}
        </h2>
        <p class="fi-caption">
          {{ copy.illustrativeBanner }}
        </p>
        <div class="fi-grid fi-grid--3">
          <FiMetric
            value="12,4"
            :label="copy.surplus"
            :note="copy.metricNote"
          />
          <FiMetric
            value="−8,1"
            :label="copy.deficit"
            :note="copy.metricNote"
          />
          <FiMetric
            value="0,0"
            :label="copy.balanced"
            :note="copy.metricNote"
          />
        </div>
      </section>

      <section
        id="charts"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.charts }}
        </h2>
        <FiChart
          :title="copy.chartTitle"
          :aria-label="copy.chartAria"
          :source="copy.chartSource"
          :legend="chartLegend"
          :config="chartConfig"
        />
        <div class="fi-table-wrap">
          <table class="fi-table">
            <caption class="fi-caption">
              {{ copy.tableCaption }}
            </caption>
            <thead>
              <tr>
                <th scope="col">
                  {{ copy.year }}
                </th>
                <th
                  class="fi-num"
                  scope="col"
                >
                  {{ copy.revenue }}
                </th>
                <th
                  class="fi-num"
                  scope="col"
                >
                  {{ copy.spending }}
                </th>
                <th
                  class="fi-num"
                  scope="col"
                >
                  {{ copy.balance }}
                </th>
                <th scope="col">
                  {{ copy.status }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>2024</td>
                <td class="fi-num">
                  10,0
                </td>
                <td class="fi-num">
                  9,2
                </td>
                <td class="fi-num">
                  +0,8
                </td>
                <td>{{ copy.actual }}</td>
              </tr>
              <tr>
                <td>2025</td>
                <td class="fi-num">
                  10,4
                </td>
                <td class="fi-num">
                  10,4
                </td>
                <td class="fi-num">
                  0,0
                </td>
                <td>{{ copy.actual }}</td>
              </tr>
              <tr>
                <td>2026</td>
                <td class="fi-num">
                  —
                </td>
                <td class="fi-num">
                  —
                </td>
                <td class="fi-num">
                  {{ copy.unavailable }}
                </td>
                <td>{{ copy.unavailable }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section
        id="sources"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.notices }}
        </h2>
        <FiNotice
          title-id="fi-source-title"
          :title="copy.sourceTitle"
          tone="research"
          :source="copy.captionSample"
        >
          {{ copy.sourceBody }}
        </FiNotice>
        <FiNotice
          id="methodology"
          title-id="fi-method-title"
          :title="copy.methodTitle"
          tone="warning"
        >
          {{ copy.methodBody }}
        </FiNotice>
        <p
          class="fi-status"
          data-status="review"
        >
          <span
            class="fi-status__mark"
            aria-hidden="true"
          />
          {{ copy.review }}
        </p>
        <FiNotice
          title-id="fi-research-title"
          :title="copy.researchTitle"
          tone="research"
        >
          {{ copy.researchBody }}
        </FiNotice>
      </section>

      <section
        id="dialogs"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.dialogs }}
        </h2>
        <button
          class="fi-button"
          type="button"
          @click="dialogOpen = true"
        >
          {{ copy.openDialog }}
        </button>
        <FiDialog
          :open="dialogOpen"
          :title="copy.dialogTitle"
          :body="copy.dialogBody"
          :confirm-label="copy.confirm"
          :cancel-label="copy.cancel"
          @confirm="dialogOpen = false"
          @cancel="dialogOpen = false"
        />
      </section>

      <section
        id="states"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.states }}
        </h2>
        <FiState
          kind="missing"
          :title="copy.missingTitle"
          :body="copy.missingBody"
        />
        <FiState
          kind="loading"
          :title="copy.loadingTitle"
          :body="copy.loadingBody"
        />
        <FiState
          kind="error"
          :title="copy.errorTitle"
          :body="copy.errorBody"
        />
      </section>

      <section
        id="composition-home"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.homepage }}
        </h2>
        <p class="fi-caption">
          {{ copy.illustrativeBanner }}
        </p>
        <div class="fi-hero">
          <div class="fi-stack">
            <p class="fi-kicker">
              {{ copy.kicker }}
            </p>
            <h3 class="fi-editorial fi-display">
              {{ copy.displayLead }}
              <span class="fi-accent">{{ copy.displayAccent }}</span>
            </h3>
            <p class="fi-body">
              {{ copy.illustrativeHero }}
            </p>
            <div class="fi-cluster">
              <FiSectionLink
                class="fi-button"
                section="composition-tax"
              >
                {{ copy.tryTax }}
              </FiSectionLink>
              <FiSectionLink
                class="fi-button fi-button--outline"
                section="composition-budget"
              >
                {{ copy.exploreSpending }}
              </FiSectionLink>
            </div>
          </div>
          <div
            class="fi-hero__photo"
            role="img"
            :aria-label="copy.photoPlaceholder"
          />
        </div>
        <div class="fi-campaign">
          <div class="fi-campaign__intro">
            <hr class="fi-rule fi-rule--bronze">
            <h3 class="fi-editorial fi-heading">
              {{ copy.campaignTitle }}
            </h3>
            <p class="fi-research-copy">
              {{ copy.campaignLead }}
            </p>
          </div>
          <div class="fi-campaign__icons">
            <div
              v-for="[icon, key] in educationalIconCards"
              :key="`home-${icon}`"
              class="fi-service"
            >
              <FiIcon
                :name="icon"
                size="lg"
              />
              <strong>{{ copy[key] }}</strong>
            </div>
          </div>
        </div>
        <div class="fi-dark fi-panel">
          <h3 class="fi-editorial fi-heading">
            {{ copy.closing }}
          </h3>
          <p>{{ copy.closingLead }}</p>
        </div>
      </section>

      <section
        id="composition-tax"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.taxPage }}
        </h2>
        <p class="fi-body">
          {{ copy.taxLead }}
        </p>
        <div class="fi-toolbar">
          <label class="fi-field">
            <span class="fi-label">{{ copy.incomeLabel }}</span>
            <input
              class="fi-input fi-input-numeric"
              type="text"
              value="0"
            >
          </label>
          <button
            class="fi-button"
            type="button"
          >
            {{ copy.calculation }}
          </button>
        </div>
        <div class="fi-panel">
          <FiMetric
            value="0,0"
            :label="copy.balanced"
            :note="copy.metricNote"
          />
        </div>
      </section>

      <section
        id="composition-budget"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.budgetPage }}
        </h2>
        <p class="fi-body">
          {{ copy.budgetLead }}
        </p>
        <div class="fi-grid fi-grid--3">
          <div class="fi-panel">
            <FiMetric
              value="10,0"
              :label="copy.revenue"
              :note="copy.metricNote"
            />
          </div>
          <div class="fi-panel">
            <FiMetric
              value="10,0"
              :label="copy.spending"
              :note="copy.metricNote"
            />
          </div>
          <div class="fi-panel">
            <FiMetric
              value="0,0"
              :label="copy.balance"
              :note="copy.metricNote"
            />
          </div>
        </div>
      </section>

      <section
        id="composition-evidence"
        class="fi-stack"
      >
        <h2 class="fi-section-title">
          {{ copy.evidencePage }}
        </h2>
        <p class="fi-body">
          {{ copy.evidenceLead }}
        </p>
        <FiState
          kind="missing"
          :title="copy.missingTitle"
          :body="copy.missingBody"
        />
      </section>
    </main>

    <FiFooter :copy="copy" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import FiAmount from './components/FiAmount.vue'
import FiChart from './components/FiChart.vue'
import FiDialog from './components/FiDialog.vue'
import FiFooter from './components/FiFooter.vue'
import FiHeader from './components/FiHeader.vue'
import FiIcon from './components/FiIcon.vue'
import FiMetric from './components/FiMetric.vue'
import FiNotice from './components/FiNotice.vue'
import FiSectionLink from './components/FiSectionLink.vue'
import FiState from './components/FiState.vue'
import FiTabs from './components/FiTabs.vue'
import FiTooltip from './components/FiTooltip.vue'
import { educationalIconCards, functionalIconCards, showcaseCopy } from './showcaseCopy.js'

const locale = ref('en')
const copy = computed(() => showcaseCopy[locale.value])
const sliderValue = ref(0)
const checked = ref(false)
const figureStatus = ref('actual')
const tab = ref('overview')
const dialogOpen = ref(false)
const nonFiniteInfinity = Number.POSITIVE_INFINITY
const nonFiniteNaN = Number.NaN

const palette = computed(() => ([
  { name: copy.value.ivory, value: '#F5F2EB' },
  { name: copy.value.midnight, value: '#102331' },
  { name: copy.value.bronze, value: '#927545' },
  { name: copy.value.stone, value: '#E5E0D7' },
  { name: copy.value.slate, value: '#64717C' },
  { name: copy.value.darkBronze, value: '#765B31' },
  { name: copy.value.darkSlate, value: '#505D68' },
]))

const chartLegend = computed(() => ([
  { label: copy.value.actual, swatch: '' },
  { label: copy.value.projection, swatch: 'fi-swatch--dash' },
]))

const chartConfig = computed(() => ({
  type: 'bar',
  data: {
    labels: [copy.value.chartIncomeTax, copy.value.chartGst, copy.value.chartContributions],
    datasets: [
      {
        label: copy.value.actual,
        data: [10, 6, 4],
        backgroundColor: '#102331',
      },
      {
        label: copy.value.projection,
        data: [10.4, 6.2, 4.1],
        backgroundColor: '#927545',
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label(context) {
            return `${context.dataset.label}: ${context.parsed.y} (${copy.value.metricNote})`
          },
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#102331', maxRotation: 0, autoSkip: false },
        grid: { color: '#E5E0D7' },
      },
      y: {
        title: { display: true, text: copy.value.chartAxis, color: '#505D68' },
        ticks: { color: '#102331' },
        grid: { color: '#E5E0D7' },
        beginAtZero: true,
      },
    },
  },
}))
</script>

<style src="@/assets/institutional-design.css"></style>
