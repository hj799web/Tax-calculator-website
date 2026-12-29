<template>
  <div class="electoral-page">
    <header class="electoral-header">
      <h1>{{ t('electoral.title') }}</h1>
      <p class="electoral-lead">
        {{ t('electoral.lead') }}
      </p>
      <MainNavigation v-if="!embedded" />
      <div
        v-if="!embedded"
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
    </header>

    <p
      class="electoral-notice"
      role="note"
    >
      {{ t('electoral.independenceNotice') }}
    </p>

    <fieldset class="electoral-convention">
      <legend>{{ t('electoral.convention.legend') }}</legend>
      <label>
        <input
          v-model="convention"
          class="fi-radio-input"
          type="radio"
          value="cost"
        >
        {{ t('electoral.convention.cost') }}
      </label>
      <label>
        <input
          v-model="convention"
          class="fi-radio-input"
          type="radio"
          value="budgetaryImpact"
        >
        {{ t('electoral.convention.budgetaryImpact') }}
      </label>
      <p>{{ t(`electoral.convention.help.${convention}`) }}</p>
    </fieldset>

    <div
      class="electoral-tabs fi-tabs"
      role="tablist"
      :aria-label="t('electoral.viewsLabel')"
    >
      <button
        v-for="view in views"
        :id="`tab-${view}`"
        :key="view"
        type="button"
        role="tab"
        class="electoral-tab fi-tab"
        :aria-selected="activeView === view"
        :aria-controls="`panel-${view}`"
        :tabindex="activeView === view ? 0 : -1"
        @click="activeView = view"
        @keydown="onTabKeydown($event, view)"
      >
        {{ t(`electoral.views.${view}`) }}
      </button>
    </div>

    <section
      v-show="activeView === 'archive'"
      id="panel-archive"
      role="tabpanel"
      aria-labelledby="tab-archive"
      class="electoral-panel fi-panel"
    >
      <div class="electoral-coverage">
        <h2>{{ t('electoral.coverage.title') }}</h2>
        <ul>
          <li>{{ t('electoral.coverage.indexed', { count: coverage.indexed }) }}</li>
          <li>{{ t('electoral.coverage.costed', { count: coverage.costed }) }}</li>
          <li>{{ t('electoral.coverage.pending', { count: coverage.pending }) }}</li>
          <li>{{ t('electoral.coverage.visual', { count: coverage.visual }) }}</li>
          <li>{{ t('electoral.coverage.outcomes', { count: coverage.outcomes }) }}</li>
        </ul>
      </div>

      <form
        class="electoral-filters"
        @submit.prevent
      >
        <label>
          {{ t('electoral.filters.electionYear') }}
          <select
            v-model.number="electionYear"
            class="fi-select"
          >
            <option
              v-for="election in elections"
              :key="election.year"
              :value="election.year"
              :disabled="election.status !== 'available'"
            >
              {{ election.year }}{{ election.status !== 'available' ? ` — ${t('electoral.filters.notImported')}` : '' }}
            </option>
          </select>
        </label>
        <label>
          {{ t('electoral.filters.party') }}
          <select
            v-model="partyFilter"
            class="fi-select"
          >
            <option value="">{{ t('electoral.filters.all') }}</option>
            <option
              v-for="party in parties"
              :key="party"
              :value="party"
            >
              {{ partyLabel(party) }}
            </option>
          </select>
        </label>
        <label>
          {{ t('electoral.filters.topic') }}
          <select
            v-model="topicFilter"
            class="fi-select"
          >
            <option value="">{{ t('electoral.filters.all') }}</option>
            <option
              v-for="topic in topics"
              :key="topic"
              :value="topic"
            >
              {{ t(`electoral.topics.${topic}`) }}
            </option>
          </select>
        </label>
        <label>
          {{ t('electoral.filters.status') }}
          <select
            v-model="statusFilter"
            class="fi-select"
          >
            <option value="">{{ t('electoral.filters.all') }}</option>
            <option
              v-for="status in statuses"
              :key="status"
              :value="status"
            >
              {{ t(`electoral.status.${status}`) }}
            </option>
          </select>
        </label>
        <label>
          {{ t('electoral.filters.financial') }}
          <select
            v-model="financialFilter"
            class="fi-select"
          >
            <option value="">{{ t('electoral.filters.all') }}</option>
            <option value="available">{{ t('electoral.filters.financialAvailable') }}</option>
            <option value="pending">{{ t('electoral.filters.financialPending') }}</option>
          </select>
        </label>
        <label class="electoral-search">
          {{ t('electoral.filters.keyword') }}
          <input
            v-model="keyword"
            class="fi-input"
            type="search"
            :placeholder="t('electoral.filters.keywordPlaceholder')"
          >
        </label>
      </form>

      <div class="electoral-toolbar">
        <p>{{ t('electoral.resultsCount', { count: filteredRecords.length }) }}</p>
        <button
          type="button"
          class="electoral-button fi-button"
          @click="exportFiltered"
        >
          {{ t('electoral.exportCsv') }}
        </button>
      </div>

      <div class="electoral-table-wrap fi-table-wrap">
        <table class="electoral-table fi-table">
          <caption>{{ t('electoral.archiveCaption') }}</caption>
          <thead>
            <tr>
              <th scope="col">
                {{ t('electoral.columns.party') }}
              </th>
              <th scope="col">
                {{ t('electoral.columns.proposal') }}
              </th>
              <th scope="col">
                {{ t('electoral.columns.topic') }}
              </th>
              <th
                scope="col"
                class="fi-num"
              >
                {{ t('electoral.columns.fiveYear') }}
              </th>
              <th scope="col">
                {{ t('electoral.columns.status') }}
              </th>
              <th scope="col">
                {{ t('electoral.columns.source') }}
              </th>
              <th scope="col">
                {{ t('electoral.columns.open') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="record in pagedRecords"
              :key="record.sourceId"
            >
              <td>{{ partyLabel(record.party) }}</td>
              <td>
                <span>{{ displayLabel(record) }}</span>
                <span
                  v-if="!record.costing"
                  class="electoral-pending"
                >{{ t('electoral.financialPending') }}</span>
              </td>
              <td>{{ t(`electoral.topics.${record.topic}`) }}</td>
              <td class="fi-num">
                {{ fiveYearLabel(record) }}
              </td>
              <td>{{ t(`electoral.status.${record.implementationStatusUi}`) }}</td>
              <td>
                <a
                  class="fi-link"
                  :href="record.sourceUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                >{{ record.sourceId }}</a>
              </td>
              <td>
                <button
                  type="button"
                  class="electoral-link-button fi-button fi-button--ghost"
                  @click="openAnalysis(record.sourceId)"
                >
                  {{ t('electoral.openAnalysis') }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <nav
        class="electoral-pagination"
        :aria-label="t('electoral.pagination.label')"
      >
        <button
          type="button"
          class="electoral-button fi-button fi-button--outline"
          :disabled="page <= 1"
          @click="page -= 1"
        >
          {{ t('electoral.pagination.previous') }}
        </button>
        <p>{{ t('electoral.pagination.status', { page, pages: pageCount }) }}</p>
        <button
          type="button"
          class="electoral-button fi-button fi-button--outline"
          :disabled="page >= pageCount"
          @click="page += 1"
        >
          {{ t('electoral.pagination.next') }}
        </button>
      </nav>
    </section>

    <section
      v-show="activeView === 'analysis'"
      id="panel-analysis"
      role="tabpanel"
      aria-labelledby="tab-analysis"
      class="electoral-panel fi-panel"
    >
      <label>
        {{ t('electoral.analysis.select') }}
        <select
          v-model="analysisId"
          class="fi-select"
        >
          <option
            v-for="record in archive.records"
            :key="record.sourceId"
            :value="record.sourceId"
          >
            {{ partyLabel(record.party) }} — {{ displayLabel(record) }}
          </option>
        </select>
      </label>

      <article
        v-if="analysisRecord"
        class="electoral-analysis"
      >
        <h2>{{ displayLabel(analysisRecord) }}</h2>
        <dl class="electoral-dl">
          <div>
            <dt>{{ t('electoral.columns.party') }}</dt>
            <dd>{{ partyLabel(analysisRecord.party) }}</dd>
          </div>
          <div>
            <dt>{{ t('electoral.filters.electionYear') }}</dt>
            <dd>{{ analysisRecord.electionYear }}</dd>
          </div>
          <div>
            <dt>{{ t('electoral.fields.sourceInstitution') }}</dt>
            <dd>{{ t('electoral.pbo') }}</dd>
          </div>
          <div>
            <dt>{{ t('electoral.fields.documentId') }}</dt>
            <dd>{{ analysisRecord.sourceId }}</dd>
          </div>
          <div>
            <dt>{{ t('electoral.fields.publishedOn') }}</dt>
            <dd>{{ formatDate(analysisRecord.publishedOn, currentLocale) }}</dd>
          </div>
          <div>
            <dt>{{ t('electoral.fields.sourceLink') }}</dt>
            <dd>
              <a
                :href="analysisRecord.sourceUrl"
                target="_blank"
                rel="noopener noreferrer"
              >{{ analysisRecord.sourceUrl }}</a>
            </dd>
          </div>
        </dl>

        <p
          v-if="currentLocale === 'fr'"
          class="electoral-notice"
        >
          {{ t('electoral.frenchSourceNote') }}
        </p>

        <template v-if="analysisRecord.costing">
          <h3>{{ t('electoral.fields.policy') }}</h3>
          <p
            v-if="currentLocale === 'fr'"
            class="electoral-notice"
          >
            {{ t('electoral.fields.translatedResearchSummary') }}
          </p>
          <p>{{ localized(analysisRecord).policy }}</p>
          <h3>{{ t('electoral.fields.costingPeriodLabel') }}</h3>
          <p>{{ t('electoral.fields.costingPeriod', { start: analysisRecord.costingPeriod[0], end: analysisRecord.costingPeriod[analysisRecord.costingPeriod.length - 1] }) }}</p>
          <h3>{{ t('electoral.fields.schedule') }}</h3>
          <p>{{ t('electoral.fields.policyDatesNotInferred') }}</p>
          <h3>{{ t('electoral.fields.methodology') }}</h3>
          <p>{{ localized(analysisRecord).method }}</p>
          <h3>{{ t('electoral.fields.behaviour') }}</h3>
          <p>{{ behaviourText(analysisRecord) }}</p>
          <h3>{{ t('electoral.fields.uncertainty') }}</h3>
          <p>{{ localized(analysisRecord).uncertainty }}</p>
          <h3>{{ t('electoral.fields.accountingBasis') }}</h3>
          <p>{{ basisLabel(analysisRecord.costing) }}</p>
          <h3>{{ t('electoral.fields.moneyUnit') }}</h3>
          <p>{{ analysisRecord.moneyUnit }}</p>
          <h3>{{ t('electoral.fields.baseline') }}</h3>
          <p>{{ baselineLabel(analysisRecord) }}</p>
          <h3>{{ t('electoral.fields.publishedTotal') }}</h3>
          <p>{{ fiveYearLabel(analysisRecord) }}</p>
          <p v-if="typeof analysisRecord.costing.roundingDifference === 'number' && analysisRecord.costing.roundingDifference !== 0">
            {{ t('electoral.fields.rounding', { value: formatSignedMillions(toDisplayAmount(analysisRecord.costing.roundingDifference, convention), currentLocale) }) }}
          </p>
          <p v-else-if="analysisRecord.costing.roundingDifference === 0">
            {{ t('electoral.fields.roundingNone') }}
          </p>
          <p v-else>
            {{ t('electoral.fields.roundingIncomplete') }}
          </p>

          <ElectoralImpactChart
            :years="analysisRecord.costingPeriod"
            :series="analysisSeries"
            :caption="t('electoral.chart.annualCaption')"
            :table-caption="t('electoral.chart.annualTable')"
            :year-label="t('electoral.columns.year')"
            :unavailable-label="t('electoral.unavailable')"
            :source-blank-label="t('electoral.cells.sourceBlank')"
            :source-dash-label="t('electoral.cells.sourceDash')"
            :locale="currentLocale"
            :y-axis-label="t(`electoral.convention.axis.${convention}`)"
          />

          <div
            v-if="analysisRecord.costing.alternativeBasis"
            class="electoral-cash"
          >
            <h3>{{ t('electoral.fields.cashAlternative') }}</h3>
            <p>{{ t('electoral.fields.cashNote') }}</p>
            <p>{{ t('electoral.fields.publishedTotal') }}: {{ formatAmount(analysisRecord.costing.alternativeBasis.total) }}</p>
            <ElectoralImpactChart
              :years="analysisRecord.costingPeriod"
              :series="cashSeries"
              :caption="t('electoral.chart.cashCaption')"
              :table-caption="t('electoral.chart.cashTable')"
              :year-label="t('electoral.columns.year')"
              :unavailable-label="t('electoral.unavailable')"
              :source-blank-label="t('electoral.cells.sourceBlank')"
              :source-dash-label="t('electoral.cells.sourceDash')"
              :locale="currentLocale"
              :y-axis-label="t(`electoral.convention.axis.${convention}`)"
            />
          </div>

          <div v-if="analysisRecord.costing.components">
            <h3>{{ t('electoral.fields.components') }}</h3>
            <details
              v-for="component in analysisRecord.costing.components"
              :key="component.name"
              class="electoral-component"
            >
              <summary>{{ component.name }}: {{ formatAmount(component.total) }}</summary>
              <table class="electoral-table fi-table">
                <caption>{{ t('electoral.fields.componentTable', { name: component.name }) }}</caption>
                <thead>
                  <tr>
                    <th scope="col">
                      {{ t('electoral.columns.year') }}
                    </th>
                    <th
                      scope="col"
                      class="fi-num"
                    >
                      {{ t(`electoral.convention.axis.${convention}`) }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(year, index) in analysisRecord.costingPeriod"
                    :key="`${component.name}-${year}`"
                  >
                    <th scope="row">
                      {{ year }}
                    </th>
                    <td class="fi-num">
                      {{ formatAnnualCell(component, index) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </details>
          </div>

          <p v-if="validPdfUrl(analysisRecord.costing.pdfUrl)">
            <a
              :href="analysisRecord.costing.pdfUrl"
              target="_blank"
              rel="noopener noreferrer"
            >{{ t('electoral.fields.pdf') }}</a>
          </p>
          <p v-else>
            <a
              :href="analysisRecord.sourceUrl"
              target="_blank"
              rel="noopener noreferrer"
            >{{ t('electoral.fields.documentPage') }}</a>
          </p>
          <p>{{ t('electoral.fields.extraction') }}: {{ extractionLabel(analysisRecord.costing.status) }}</p>
          <p>{{ t('electoral.fields.visual') }}: {{ analysisRecord.costing.visual ? t('electoral.yes') : t('electoral.no') }}</p>
        </template>

        <div
          v-else
          class="electoral-incomplete"
        >
          <h3>{{ t('electoral.incomplete.title') }}</h3>
          <ul>
            <li>{{ t('electoral.incomplete.policy') }}</li>
            <li>{{ t('electoral.incomplete.annual') }}</li>
            <li>{{ t('electoral.incomplete.total') }}</li>
            <li>{{ t('electoral.incomplete.method') }}</li>
            <li>{{ t('electoral.incomplete.basis') }}</li>
          </ul>
        </div>

        <h3>{{ t('electoral.fields.outcome') }}</h3>
        <p>{{ t(`electoral.status.${analysisRecord.implementationStatusUi}`) }}</p>
        <p>{{ t('electoral.fields.outcomeDistinction') }}</p>
        <div v-if="analysisRecord.implementationEvidence">
          <p>{{ localized(analysisRecord).implementationNote }}</p>
          <p v-if="analysisRecord.implementationEvidence.law">
            {{ t('electoral.fields.law') }}: {{ analysisRecord.implementationEvidence.law }}
          </p>
          <p>
            {{ t('electoral.fields.eventDate') }}:
            {{ formatDate(analysisRecord.implementationEvidence.eventDate, currentLocale) }}
          </p>
          <a
            :href="analysisRecord.implementationEvidence.sourceUrl"
            target="_blank"
            rel="noopener noreferrer"
          >{{ analysisRecord.implementationEvidence.sourceUrl }}</a>
        </div>
        <p v-else>
          {{ t('electoral.fields.noOutcomeEvidence') }}
        </p>
        <p>{{ t('electoral.fields.idStatus') }}: {{ idStatusLabel(analysisRecord.idStatus) }}</p>
        <p>{{ t('electoral.limitations') }}</p>
      </article>
    </section>

    <section
      v-show="activeView === 'comparison'"
      id="panel-comparison"
      role="tabpanel"
      aria-labelledby="tab-comparison"
      class="electoral-panel fi-panel"
    >
      <p>{{ t('electoral.comparison.independenceNote') }}</p>
      <div class="electoral-compare-picks">
        <label>
          {{ t('electoral.comparison.left') }}
          <select
            v-model="leftId"
            class="fi-select"
          >
            <option
              v-for="record in archive.records"
              :key="`left-${record.sourceId}`"
              :value="record.sourceId"
            >
              {{ partyLabel(record.party) }} — {{ displayLabel(record) }}
            </option>
          </select>
        </label>
        <label>
          {{ t('electoral.comparison.right') }}
          <select
            v-model="rightId"
            class="fi-select"
          >
            <option
              v-for="record in archive.records"
              :key="`right-${record.sourceId}`"
              :value="record.sourceId"
            >
              {{ partyLabel(record.party) }} — {{ displayLabel(record) }}
            </option>
          </select>
        </label>
      </div>
      <div class="electoral-suggested">
        <p>{{ t('electoral.comparison.suggested') }}</p>
        <button
          v-for="pair in suggested"
          :key="pair.id"
          type="button"
          class="electoral-button fi-button fi-button--outline"
          @click="applySuggested(pair)"
        >
          {{ t(`electoral.comparison.pairs.${pair.id}`) }}
        </button>
      </div>

      <div
        v-if="leftRecord && rightRecord"
        class="electoral-compare-grid"
      >
        <p
          v-if="leftRecord.sourceId === rightRecord.sourceId"
          class="electoral-notice"
        >
          {{ t('electoral.comparison.sameProposal') }}
        </p>
        <p
          v-if="comparisonAvailability === 'neither'"
          class="electoral-unavailable"
          role="status"
        >
          {{ t('electoral.comparison.neitherCosted') }}
        </p>
        <p
          v-else-if="comparisonAvailability === 'partial'"
          class="electoral-notice"
          role="status"
        >
          {{ t('electoral.comparison.partialCosting') }}
        </p>
        <p
          v-if="comparisonBasisNote"
          class="electoral-notice"
        >
          {{ comparisonBasisNote }}
        </p>
        <article
          v-for="(record, index) in [leftRecord, rightRecord]"
          :key="`${index === 0 ? 'left' : 'right'}-${record.sourceId}`"
          class="electoral-compare-card"
        >
          <h2>{{ displayLabel(record) }}</h2>
          <p>{{ partyLabel(record.party) }} · {{ record.electionYear }}</p>
          <p>
            <a
              :href="record.sourceUrl"
              target="_blank"
              rel="noopener noreferrer"
            >{{ record.sourceId }}</a>
          </p>
          <h3>{{ t('electoral.fields.policy') }}</h3>
          <p
            v-if="currentLocale === 'fr' && record.costing"
            class="electoral-notice"
          >
            {{ t('electoral.fields.translatedResearchSummary') }}
          </p>
          <p>{{ record.costing ? localized(record).policy : t('electoral.unavailable') }}</p>
          <h3>{{ t('electoral.fields.eligibility') }}</h3>
          <p>{{ eligibilityText(record) }}</p>
          <h3>{{ t('electoral.fields.costingPeriodLabel') }}</h3>
          <p>{{ record.costing ? t('electoral.fields.costingPeriod', { start: record.costingPeriod[0], end: record.costingPeriod[record.costingPeriod.length - 1] }) : t('electoral.unavailable') }}</p>
          <h3>{{ t('electoral.fields.schedule') }}</h3>
          <p>{{ record.costing ? t('electoral.fields.policyDatesNotInferred') : t('electoral.unavailable') }}</p>
          <h3>{{ t('electoral.fields.accountingBasis') }}</h3>
          <p>{{ record.costing ? basisLabel(record.costing) : t('electoral.unavailable') }}</p>
          <h3>{{ t('electoral.fields.publishedTotal') }}</h3>
          <p>{{ fiveYearLabel(record) }}</p>
          <h3>{{ t('electoral.fields.methodology') }}</h3>
          <p>{{ record.costing ? localized(record).method : t('electoral.unavailable') }}</p>
          <h3>{{ t('electoral.fields.uncertainty') }}</h3>
          <p>{{ record.costing ? localized(record).uncertainty : t('electoral.unavailable') }}</p>
          <h3>{{ t('electoral.fields.outcome') }}</h3>
          <p>{{ t(`electoral.status.${record.implementationStatusUi}`) }}</p>
        </article>
      </div>

      <ElectoralImpactChart
        v-if="leftRecord && rightRecord && comparisonAvailability !== 'neither'"
        :years="archive.catalog.years"
        :series="comparisonSeries"
        :caption="t('electoral.chart.comparisonCaption')"
        :table-caption="t('electoral.chart.comparisonTable')"
        :year-label="t('electoral.columns.year')"
        :unavailable-label="t('electoral.unavailable')"
        :source-blank-label="t('electoral.cells.sourceBlank')"
        :source-dash-label="t('electoral.cells.sourceDash')"
        :locale="currentLocale"
        :y-axis-label="t(`electoral.convention.axis.${convention}`)"
      />
      <p>{{ t('electoral.comparison.methodNote') }}</p>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { annualCellStatus, annualStatuses } from '@/domains/electoral/fiscal/annualCells.js'
import MainNavigation from '@/components/MainNavigation.vue'
import { useI18n } from '@/i18n'
import ElectoralImpactChart from '@/domains/electoral/components/ElectoralImpactChart.vue'
import { SUGGESTED_COMPARISONS } from '@/domains/electoral/classification/policyTopics.js'
import { buildElectoralCsv, downloadCsv } from '@/domains/electoral/export/csvExport.js'
import { formatDate, formatSignedMillions } from '@/domains/electoral/format/electoralFormat.js'
import {
  displaySeries,
  publishedFiveYearImpact,
  toDisplayAmount,
} from '@/domains/electoral/fiscal/signConvention.js'
import { defaultElectionYear, listElections, loadElectionArchive, localizeProposal } from '@/domains/electoral/repository.js'
import { filterProposals, uniqueParties, uniqueTopics } from '@/domains/electoral/search/filterProposals.js'
import { extractionStatusKey, idStatusKey, validPdfUrl } from '@/domains/electoral/status/extractionStatus.js'
import { IMPLEMENTATION_STATUSES } from '@/domains/electoral/status/implementationStatus.js'

const props = defineProps({
  embedded: { type: Boolean, default: false },
})
const embedded = computed(() => props.embedded)

const { t, currentLocale, setLocale, locales } = useI18n()

const views = ['archive', 'analysis', 'comparison']
const activeView = ref('archive')
const electionYear = ref(defaultElectionYear())
const partyFilter = ref('')
const topicFilter = ref('')
const statusFilter = ref('')
const financialFilter = ref('')
const keyword = ref('')
const convention = ref('cost')
const analysisId = ref('')
const leftId = ref('')
const rightId = ref('')
const page = ref(1)
const pageSize = 20
const statuses = IMPLEMENTATION_STATUSES
const elections = listElections()

const archive = computed(() => loadElectionArchive(electionYear.value))
const suggested = computed(() => SUGGESTED_COMPARISONS.filter((pair) => (
  archive.value.records.some((record) => record.sourceId === pair.leftId)
  && archive.value.records.some((record) => record.sourceId === pair.rightId)
)))
const coverage = computed(() => archive.value.coverage || { indexed: 0, costed: 0, pending: 0, visual: 0, outcomes: 0 })
const parties = computed(() => uniqueParties(archive.value.records))
const topics = computed(() => uniqueTopics(archive.value.records))
const filteredRecords = computed(() => filterProposals(archive.value.records, {
  party: partyFilter.value,
  topic: topicFilter.value,
  status: statusFilter.value,
  financial: financialFilter.value,
  keyword: keyword.value,
  locale: currentLocale.value,
}))
const pageCount = computed(() => Math.max(1, Math.ceil(filteredRecords.value.length / pageSize)))
const pagedRecords = computed(() => {
  const start = (page.value - 1) * pageSize
  return filteredRecords.value.slice(start, start + pageSize)
})

watch([filteredRecords, electionYear], () => {
  page.value = 1
})
watch(pageCount, (count) => {
  if (page.value > count) page.value = count
})

const analysisRecord = computed(() => archive.value.records.find((record) => record.sourceId === analysisId.value) || archive.value.records[0] || null)
const leftRecord = computed(() => archive.value.records.find((record) => record.sourceId === leftId.value) || null)
const rightRecord = computed(() => archive.value.records.find((record) => record.sourceId === rightId.value) || null)

function preferredId(records, preferred, fallbackIndex = 0) {
  if (preferred && records.some((record) => record.sourceId === preferred)) return preferred
  return records[fallbackIndex]?.sourceId || records[0]?.sourceId || ''
}

watch(() => archive.value, (next) => {
  const records = next.records || []
  const election = next.election || {}
  if (!records.some((record) => record.sourceId === analysisId.value)) {
    analysisId.value = preferredId(records, election.defaultAnalysisId)
  }
  if (!records.some((record) => record.sourceId === leftId.value)) {
    leftId.value = preferredId(records, election.defaultLeftId)
  }
  if (!records.some((record) => record.sourceId === rightId.value)) {
    rightId.value = preferredId(records, election.defaultRightId, 1)
  }
}, { immediate: true })

const analysisSeries = computed(() => {
  if (!analysisRecord.value?.costing) return []
  return [{
    id: analysisRecord.value.sourceId,
    label: displayLabel(analysisRecord.value),
    values: displaySeries(analysisRecord.value.costing.annual, convention.value),
    statuses: annualStatuses(analysisRecord.value.costing, analysisRecord.value.costingPeriod.length),
  }]
})

const cashSeries = computed(() => {
  const cash = analysisRecord.value?.costing?.alternativeBasis
  if (!cash) return []
  return [{
    id: `${analysisRecord.value.sourceId}-cash`,
    label: t('electoral.fields.cashAlternative'),
    values: displaySeries(cash.annual, convention.value),
    statuses: annualStatuses(cash, analysisRecord.value.costingPeriod.length),
  }]
})

const comparisonAvailability = computed(() => {
  const leftCosted = Boolean(leftRecord.value?.costing)
  const rightCosted = Boolean(rightRecord.value?.costing)
  if (!leftCosted && !rightCosted) return 'neither'
  if (leftCosted && rightCosted) return 'both'
  return 'partial'
})

const comparisonBasisNote = computed(() => {
  if (!leftRecord.value || !rightRecord.value) return ''
  const notes = []
  const leftBasis = leftRecord.value.costing?.basis || null
  const rightBasis = rightRecord.value.costing?.basis || null
  if (leftRecord.value.costing && rightRecord.value.costing && leftBasis !== rightBasis) {
    notes.push(t('electoral.comparison.basisDiffers'))
  }
  if (leftRecord.value.costing?.alternativeBasis || rightRecord.value.costing?.alternativeBasis) {
    notes.push(t('electoral.comparison.cashNotCompared'))
  }
  const leftMethod = leftRecord.value.costing?.method || null
  const rightMethod = rightRecord.value.costing?.method || null
  if (leftMethod && rightMethod && leftMethod !== rightMethod) {
    notes.push(t('electoral.comparison.methodDiffers'))
  }
  return notes.join(' ')
})

const comparisonSeries = computed(() => [leftRecord.value, rightRecord.value].map((record, index) => ({
  id: `${index === 0 ? 'left' : 'right'}-${record.sourceId}`,
  label: `${partyLabel(record.party)} — ${displayLabel(record)}`,
  values: record.costing
    ? displaySeries(record.costing.annual, convention.value)
    : (record.costingPeriod || []).map(() => null),
  statuses: record.costing
    ? annualStatuses(record.costing, (record.costingPeriod || []).length)
    : (record.costingPeriod || []).map(() => 'unavailable'),
})))

function localized(record) {
  return localizeProposal(record, currentLocale.value).localized
}

function displayLabel(record) {
  return localized(record).label
}

function partyLabel(party) {
  return t(`electoral.parties.${party}`)
}

function formatAmount(costAmount) {
  const displayed = toDisplayAmount(costAmount, convention.value)
  const formatted = formatSignedMillions(displayed, currentLocale.value)
  return formatted ?? t('electoral.unavailable')
}

function formatAnnualCell(series, index) {
  const status = annualCellStatus(series, index)
  const formatted = formatAmount(series?.annual?.[index])
  if (formatted !== t('electoral.unavailable')) return formatted
  if (status === 'source_blank') return t('electoral.cells.sourceBlank')
  if (status === 'source_dash') return t('electoral.cells.sourceDash')
  return t('electoral.unavailable')
}

function fiveYearLabel(record) {
  if (!record.costing) return t('electoral.unavailable')
  return formatAmount(publishedFiveYearImpact(record.costing))
}

function basisLabel(costing) {
  if (!costing.basis) return t('electoral.fields.basisUnavailable')
  return t(`electoral.basis.${costing.basis}`)
}

function baselineLabel(record) {
  if (currentLocale.value === 'fr' && record.originalBaselineFr) return record.originalBaselineFr
  return record.originalBaseline || t('electoral.unavailable')
}

function extractionLabel(status) {
  const key = extractionStatusKey(status)
  return key ? t(`electoral.extraction.${key}`) : status
}

function idStatusLabel(status) {
  const key = idStatusKey(status)
  return key ? t(`electoral.idStatus.${key}`) : status
}

function behaviourText(record) {
  const method = record.costing?.method || ''
  if (/behaviour|behavioral|élasticité|elasticity/i.test(method)) return localized(record).method
  return t('electoral.fields.behaviourNotDocumented')
}

function eligibilityText(record) {
  if (!record.costing) return t('electoral.unavailable')
  return localized(record).policy
}

function openAnalysis(sourceId) {
  analysisId.value = sourceId
  activeView.value = 'analysis'
}

function applySuggested(pair) {
  leftId.value = pair.leftId
  rightId.value = pair.rightId
}

function exportFiltered() {
  const csv = buildElectoralCsv(filteredRecords.value, {
    convention: convention.value,
    electionYear: electionYear.value,
    years: archive.value.catalog?.years,
    moneyUnit: archive.value.election?.moneyUnit,
  })
  downloadCsv(`electoral-evidence-${electionYear.value}-${convention.value}.csv`, csv)
}

function onTabKeydown(event, view) {
  const index = views.indexOf(view)
  if (event.key === 'ArrowRight') {
    activeView.value = views[(index + 1) % views.length]
  } else if (event.key === 'ArrowLeft') {
    activeView.value = views[(index - 1 + views.length) % views.length]
  }
}
</script>

<style scoped>
.electoral-page {
  max-width: 1120px;
  margin: 0 auto;
  padding: 1.5rem 1rem 3rem;
  color: #1f2933;
  background: var(--fi-ivory);
}
.electoral-header h1 {
  margin-bottom: 0.5rem;
}
.electoral-lead,
.electoral-notice,
.electoral-limitations {
  color: #3e4c59;
}
.electoral-notice {
  border-left: 3px solid #9aa5b1;
  padding-left: 0.75rem;
}
.language-switcher {
  display: flex;
  gap: 0.5rem;
  margin: 0.75rem 0 1rem;
}
.electoral-button,
.electoral-link-button {
  border: 1px solid #9aa5b1;
  background: #f5f7fa;
  color: #1f2933;
  padding: 0.4rem 0.7rem;
  cursor: pointer;
}
.language-button:focus,
.electoral-button:focus,
.electoral-tab:focus,
.electoral-link-button:focus,
select:focus,
input:focus,
a:focus {
  outline: 3px solid #3e4c59;
  outline-offset: 2px;
}
.electoral-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1rem 0;
}
.electoral-filters,
.electoral-compare-picks,
.electoral-suggested,
.electoral-toolbar,
.electoral-convention {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 1rem 0;
}
.electoral-filters label,
.electoral-compare-picks label,
.electoral-analysis label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 12rem;
}
.electoral-search {
  flex: 1 1 16rem;
}
.electoral-table-wrap {
  overflow-x: auto;
}
.electoral-table,
.electoral-dl {
  width: 100%;
}
.electoral-table th,
.electoral-table td {
  border-bottom: 1px solid var(--fi-stone);
  padding: 0.5rem;
  text-align: left;
  vertical-align: top;
}
.electoral-pending {
  display: block;
  color: #52606d;
  font-size: 0.9rem;
}
.electoral-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin: 1rem 0;
}
.electoral-component {
  border: 1px solid #d9e2ec;
  padding: 0.75rem;
  margin: 0.5rem 0;
}
.electoral-component summary {
  cursor: pointer;
  font-weight: 600;
}
.electoral-dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.75rem;
}
.electoral-dl dt {
  font-weight: 600;
}
.electoral-compare-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}
.electoral-compare-card {
  border: 1px solid #d9e2ec;
  padding: 1rem;
}
.electoral-incomplete,
.electoral-unavailable {
  border: 1px solid #d9e2ec;
  padding: 1rem;
  background: #f5f7fa;
}
@media (max-width: 720px) {
  .electoral-filters label,
  .electoral-compare-picks label {
    min-width: 100%;
  }
  .electoral-chart-canvas {
    height: 220px;
  }
}
</style>
