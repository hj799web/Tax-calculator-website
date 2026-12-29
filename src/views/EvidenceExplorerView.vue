<template>
  <div class="evidence-page">
    <header class="evidence-header">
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
    </header>

    <main
      v-if="!hubAvailable"
      class="evidence-unavailable"
    >
      <h1>{{ t('evidence.unavailable.title') }}</h1>
      <p>{{ t('evidence.unavailable.body') }}</p>
      <router-link
        to="/"
        class="fi-link"
      >
        {{ t('evidence.unavailable.back') }}
      </router-link>
    </main>

    <main
      v-else
      class="evidence-main"
    >
      <nav
        class="evidence-collections fi-tabs"
        :aria-label="t('evidence.collections.label')"
      >
        <button
          v-for="collection in collections"
          :key="collection.id"
          type="button"
          class="collection-button fi-tab"
          :class="{ active: activeCollection === collection.id }"
          :aria-pressed="activeCollection === collection.id"
          :disabled="!collection.available"
          @click="selectCollection(collection.id)"
        >
          {{ t(`evidence.collections.${collection.id}`) }}
          <span v-if="!collection.available"> — {{ t('evidence.collections.unavailable') }}</span>
        </button>
      </nav>

      <ElectoralEvidenceView
        v-if="activeCollection === 'electoralCommitments'"
        embedded
      />

      <section
        v-else-if="activeCollection === 'publicOpinion'"
        class="evidence-unavailable"
      >
        <h1>{{ t('evidence.collections.publicOpinion') }}</h1>
        <p>{{ t('evidence.collections.publicOpinionUnavailable') }}</p>
      </section>

      <section
        v-else-if="!available"
        class="evidence-unavailable"
      >
        <h1>{{ t('evidence.unavailable.title') }}</h1>
        <p>{{ t('evidence.unavailable.body') }}</p>
      </section>

      <template v-else>
        <p class="evidence-kicker">
          {{ t('evidence.kicker') }}
        </p>
        <h1>{{ t('evidence.title') }}</h1>
        <p class="evidence-lead">
          {{ t('evidence.lead') }}
        </p>
        <p class="evidence-review">
          {{ t('evidence.reviewNotice') }}
        </p>

        <section
          class="headline-grid"
          :aria-label="t('evidence.headline.aria')"
        >
          <article
            v-for="card in headlineCards"
            :key="card.id"
            class="headline-card fi-metric"
          >
            <h2>{{ card.label }}</h2>
            <p class="headline-value fi-metric__value fi-number">
              {{ card.value }}
            </p>
            <p class="headline-meta">
              {{ card.meta }}
            </p>
          </article>
        </section>

        <section
          class="controls"
          :aria-label="t('evidence.controls.aria')"
        >
          <label>
            {{ t('evidence.controls.series') }}
            <select
              v-model="seriesId"
              class="fi-select"
              data-testid="series-select"
            >
              <optgroup
                v-for="group in seriesGroups"
                :key="group.id"
                :label="group.label"
              >
                <option
                  v-for="item in group.items"
                  :key="item.id"
                  :value="item.id"
                >
                  {{ item.label }}
                </option>
              </optgroup>
            </select>
          </label>
          <label>
            {{ t('evidence.controls.measure') }}
            <select
              v-model="mode"
              class="fi-select"
              data-testid="measure-select"
            >
              <option
                v-for="item in availableModes"
                :key="item.id"
                :value="item.id"
              >
                {{ item.label }}
              </option>
            </select>
          </label>
          <label>
            {{ t('evidence.controls.start') }}
            <select
              v-model.number="startYear"
              class="fi-select"
              data-testid="start-year"
            >
              <option
                v-for="year in yearOptions"
                :key="`start-${year}`"
                :value="year"
              >
                {{ formatFiscalYear(year, locale) }}
              </option>
            </select>
          </label>
          <label>
            {{ t('evidence.controls.end') }}
            <select
              v-model.number="endYear"
              class="fi-select"
              data-testid="end-year"
            >
              <option
                v-for="year in yearOptions"
                :key="`end-${year}`"
                :value="year"
              >
                {{ formatFiscalYear(year, locale) }}
              </option>
            </select>
          </label>
          <label>
            {{ t('evidence.controls.inspect') }}
            <select
              v-model.number="inspectYear"
              class="fi-select"
              data-testid="inspect-year"
            >
              <option
                v-for="year in visibleYears"
                :key="`inspect-${year}`"
                :value="year"
              >
                {{ formatFiscalYear(year, locale) }}
              </option>
            </select>
          </label>
          <button
            type="button"
            class="reset-button fi-button fi-button--outline"
            data-testid="reset-filters"
            @click="resetFilters"
          >
            {{ t('evidence.controls.reset') }}
          </button>
        </section>

        <p
          v-if="periodError"
          class="period-error"
          role="alert"
        >
          {{ t('evidence.controls.invalidPeriod') }}
        </p>
        <p
          v-if="proxyMode"
          class="proxy-notice"
          data-testid="proxy-notice"
        >
          {{ t('evidence.proxyNotice') }}
        </p>
        <p
          v-if="selectedSeries.kind === 'stock'"
          class="stock-notice"
        >
          {{ t('evidence.stockNotice') }}
        </p>
        <p
          v-if="modeUnavailableReason"
          class="mode-notice"
        >
          {{ modeUnavailableReason }}
        </p>

        <section
          class="panel fi-panel"
          aria-labelledby="trend-heading"
        >
          <h2 id="trend-heading">
            {{ t('evidence.chart.title') }}
          </h2>
          <EvidenceTrendChart
            :labels="chartLabels"
            :values="chartValues"
            :label="seriesLabel(seriesId)"
            :aria-label="t('evidence.chart.aria', { series: seriesLabel(seriesId) })"
            :note="t('evidence.chart.note')"
            :unit-label="t(`evidence.units.${mode}`)"
            :inspect-index="inspectIndex"
            @inspect="onChartInspect"
          />
          <p class="inspect-readout">
            {{ t('evidence.chart.inspect', { year: formatFiscalYear(inspectYear, locale), value: inspectedDisplay }) }}
          </p>
          <ul
            v-if="activeBreaks.length"
            class="break-list"
          >
            <li
              v-for="item in activeBreaks"
              :key="item.id"
            >
              {{ t(`evidence.breaks.${item.id}`) }}
            </li>
          </ul>
        </section>

        <section
          class="panel fi-panel"
          aria-labelledby="compare-heading"
        >
          <h2 id="compare-heading">
            {{ t('evidence.compare.title') }}
          </h2>
          <div
            v-if="comparison.valid"
            class="compare-grid"
          >
            <article>
              <h3>{{ formatFiscalYear(startYear, locale) }}</h3>
              <p>{{ formatMeasuredValue(startObservation.value, mode, locale) }}</p>
            </article>
            <article>
              <h3>{{ formatFiscalYear(endYear, locale) }}</h3>
              <p>{{ formatMeasuredValue(endObservation.value, mode, locale) }}</p>
            </article>
            <article>
              <h3>{{ t('evidence.compare.absolute') }}</h3>
              <p>{{ formatChange(comparison.absoluteChange, mode, locale, comparisonKind) }}</p>
            </article>
            <article>
              <h3>{{ comparisonRatio ? t('evidence.compare.points') : t('evidence.compare.percent') }}</h3>
              <p>{{ comparisonRatio ? formatChange(comparison.percentagePointChange, mode, locale, 'percentage-point') : formatChange(comparison.percentChange, mode, locale, 'percent') }}</p>
            </article>
          </div>
          <p
            v-else
            class="period-error"
          >
            {{ t('evidence.controls.invalidPeriod') }}
          </p>
          <p class="muted">
            {{ t('evidence.compare.note') }}
          </p>
          <p
            v-if="comparison.valid && comparison.reason === 'signed-or-zero-observation'"
            class="muted"
            data-testid="signed-change-note"
          >
            {{ t('evidence.compare.signedNote') }}
          </p>
          <p
            v-if="selectedSeries.kind === 'stock'"
            class="muted"
          >
            {{ t('evidence.compare.stockNote') }}
          </p>
        </section>

        <section
          class="panel composition-grid"
          aria-labelledby="composition-heading"
        >
          <h2 id="composition-heading">
            {{ t('evidence.composition.title', { year: formatFiscalYear(inspectYear, locale) }) }}
          </h2>
          <div>
            <h3>{{ t('evidence.composition.revenue') }}</h3>
            <table class="fi-table">
              <caption class="sr-only">
                {{ t('evidence.composition.revenue') }}
              </caption>
              <thead>
                <tr>
                  <th>{{ t('evidence.table.category') }}</th>
                  <th class="fi-num">
                    {{ t('evidence.table.value') }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in revenueComposition"
                  :key="row.id"
                >
                  <td>{{ row.label }}</td>
                  <td class="fi-num">
                    {{ row.display }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <h3>{{ t('evidence.composition.spending') }}</h3>
            <table class="fi-table">
              <caption class="sr-only">
                {{ t('evidence.composition.spending') }}
              </caption>
              <thead>
                <tr>
                  <th>{{ t('evidence.table.category') }}</th>
                  <th class="fi-num">
                    {{ t('evidence.table.value') }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in spendingComposition"
                  :key="row.id"
                >
                  <td>{{ row.label }}</td>
                  <td class="fi-num">
                    {{ row.display }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="muted">
            {{ t('evidence.composition.note') }}
          </p>
        </section>

        <section
          class="panel fi-panel"
          aria-labelledby="breakdown-heading"
        >
          <h2 id="breakdown-heading">
            {{ t('evidence.breakdown.title') }}
          </h2>
          <ul class="breakdown-tree">
            <EvidenceCategoryNode
              v-for="node in breakdownRoots"
              :key="node.id"
              :node="node"
              :expanded="expanded"
              :label-for="seriesLabel"
              :value-for="breakdownValue"
              @toggle="toggleNode"
            />
          </ul>
        </section>

        <section
          class="panel fi-panel"
          aria-labelledby="table-heading"
        >
          <div class="table-toolbar">
            <h2 id="table-heading">
              {{ t('evidence.table.title') }}
            </h2>
            <button
              type="button"
              class="fi-button fi-button--outline"
              data-testid="csv-export"
              @click="downloadCsv"
            >
              {{ t('evidence.table.export') }}
            </button>
          </div>
          <div class="table-wrap fi-table-wrap">
            <table
              class="fi-table"
              data-testid="series-table"
            >
              <caption>
                {{ t('evidence.table.caption', { series: seriesLabel(seriesId) }) }}
              </caption>
              <thead>
                <tr>
                  <th>{{ t('evidence.table.year') }}</th>
                  <th class="fi-num">
                    {{ t('evidence.table.value') }}
                  </th>
                  <th class="fi-num">
                    {{ t('evidence.table.nominal') }}
                  </th>
                  <th>{{ t('evidence.table.status') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in tableRows"
                  :key="row.fiscalYearEnd"
                >
                  <td>{{ formatFiscalYear(row.fiscalYearEnd, locale) }}</td>
                  <td class="fi-num">
                    {{ formatMeasuredValue(row.value, mode, locale) }}
                  </td>
                  <td class="fi-num">
                    {{ formatMeasuredValue(row.nominalMillions, 'nominal', locale) }}
                  </td>
                  <td>{{ row.value === null ? t('evidence.table.unavailable') : t('evidence.table.reported') }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section
          id="sources"
          class="panel fi-panel"
          aria-labelledby="sources-heading"
        >
          <h2 id="sources-heading">
            {{ t('evidence.sources.title') }}
          </h2>
          <dl
            class="source-list"
            data-testid="series-source"
          >
            <div>
              <dt>{{ t('evidence.sources.institution') }}</dt>
              <dd>{{ selectedSource.institution }}</dd>
            </div>
            <div>
              <dt>{{ t('evidence.sources.publication') }}</dt>
              <dd>{{ selectedSource.publication }}</dd>
            </div>
            <div>
              <dt>{{ t('evidence.sources.tables') }}</dt>
              <dd>{{ selectedSource.tables.join(', ') }}</dd>
            </div>
            <div>
              <dt>{{ t('evidence.sources.url') }}</dt>
              <dd>
                <ul class="source-url-list">
                  <li
                    v-for="href in selectedSource.urls"
                    :key="href"
                  >
                    <a
                      :href="href"
                      target="_blank"
                      rel="noopener noreferrer"
                    >{{ href }}</a>
                  </li>
                </ul>
              </dd>
            </div>
            <div>
              <dt>{{ t('evidence.sources.vintage') }}</dt>
              <dd>{{ selectedSource.vintage }}</dd>
            </div>
            <div>
              <dt>{{ t('evidence.sources.statcan') }}</dt>
              <dd>
                <template v-if="selectedSource.statcanTables.length">
                  <ul class="source-url-list">
                    <li
                      v-for="item in selectedSource.statcanTables"
                      :key="item.table"
                    >
                      {{ item.table }}
                      <a
                        :href="item.url"
                        target="_blank"
                        rel="noopener noreferrer"
                      >{{ item.url }}</a>
                    </li>
                  </ul>
                </template>
                <template v-else>
                  {{ t('evidence.sources.statcanNone') }}
                </template>
              </dd>
            </div>
            <div>
              <dt>{{ t('evidence.sources.valueOrigin') }}</dt>
              <dd>{{ t(`evidence.sources.origin.${selectedSource.valueOrigin}`) }}</dd>
            </div>
            <div>
              <dt>{{ t('evidence.sources.verification') }}</dt>
              <dd>{{ t('evidence.sources.verificationPending') }}</dd>
            </div>
            <div>
              <dt>{{ t('evidence.sources.units') }}</dt>
              <dd>{{ t('evidence.sources.unitNote') }}</dd>
            </div>
          </dl>
          <p data-testid="series-methodology">
            {{ localizedMethodology }}
          </p>
          <ul class="source-links">
            <li>
              <a
                href="https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026.html"
                target="_blank"
                rel="noopener noreferrer"
              >{{ t('evidence.sources.frtIndex') }}</a>
            </li>
            <li>
              <a
                href="https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-1.html"
                target="_blank"
                rel="noopener noreferrer"
              >{{ t('evidence.sources.frt1') }}</a>
            </li>
            <li>
              <a
                href="https://www.canada.ca/en/department-finance/services/publications/fiscal-reference-tables/2026/part-2.html"
                target="_blank"
                rel="noopener noreferrer"
              >{{ t('evidence.sources.frt2') }}</a>
            </li>
            <li>
              <a
                href="https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000501"
                target="_blank"
                rel="noopener noreferrer"
              >{{ t('evidence.sources.cpi') }}</a>
            </li>
          </ul>
          <h3>{{ t('evidence.sources.methodology') }}</h3>
          <p>{{ t('evidence.sources.publishedVsCalculated') }}</p>
          <p>{{ t('evidence.sources.limitations') }}</p>
          <p>{{ t('evidence.sources.populationSeparation') }}</p>
          <p>{{ t('evidence.sources.macroArchitecture') }}</p>
          <p>{{ t('evidence.sources.noCausation') }}</p>
          <p>{{ t('evidence.sources.reserved') }}</p>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MainNavigation from '@/components/MainNavigation.vue';
import { useI18n } from '@/i18n';
import ElectoralEvidenceView from '@/views/ElectoralEvidenceView.vue';
import EvidenceTrendChart from '@/domains/evidence/components/EvidenceTrendChart.vue';
import EvidenceCategoryNode from '@/domains/evidence/components/EvidenceCategoryNode.vue';
import {
  FIRST_FISCAL_YEAR_END,
  FISCAL_YEAR_ENDS,
  HEADLINE_SERIES_IDS,
  LAST_FISCAL_YEAR_END,
  MEASUREMENT_MODES,
  REVENUE_COMPOSITION_IDS,
  EXPENSE_COMPOSITION_IDS,
  SERIES,
  SERIES_BY_ID,
  breaksForSeries,
} from '@/domains/evidence/catalog/seriesCatalog.js';
import {
  isElectoralCollectionAvailable,
  isEvidenceExplorerAvailable,
  isEvidenceHubAvailable,
  isInflationModeAvailable,
  isPopulationModeAvailable,
  isPublicOpinionCollectionAvailable,
  rememberResearchPreview,
} from '@/domains/evidence/access.js';
import { getSeriesObservation, getSeriesRows, getSeriesSource } from '@/domains/evidence/repository.js';
import { comparePeriods, isValidComparisonPeriod } from '@/domains/evidence/utils/historicalComparisons.js';
import { buildSeriesCsv } from '@/domains/evidence/utils/historicalExport.js';
import {
  formatChange,
  formatFiscalYear,
  formatMeasuredValue,
} from '@/domains/evidence/utils/historicalFormat.js';

const { t, locale, currentLocale, setLocale, locales } = useI18n();
const route = useRoute();
const router = useRouter();

const seriesId = ref('headline.revenue');
const mode = ref('nominal');
const startYear = ref(FIRST_FISCAL_YEAR_END);
const endYear = ref(LAST_FISCAL_YEAR_END);
const inspectYear = ref(LAST_FISCAL_YEAR_END);
const expanded = ref({
  'revenue.totalRevenue': true,
  'expense.totalExpense': true,
});

onMounted(() => {
  rememberResearchPreview(route.query);
});

const available = computed(() => isEvidenceExplorerAvailable(route.query));
const hubAvailable = computed(() => isEvidenceHubAvailable(route.query));
const electoralAvailable = computed(() => isElectoralCollectionAvailable(route.query));
const collections = computed(() => ([
  { id: 'historicalFinances', available: available.value },
  { id: 'electoralCommitments', available: electoralAvailable.value },
  { id: 'publicOpinion', available: isPublicOpinionCollectionAvailable() },
]));
const activeCollection = computed(() => {
  const requested = route.query.collection;
  if (requested === 'electoralCommitments' && electoralAvailable.value) return 'electoralCommitments';
  if (requested === 'publicOpinion') return 'publicOpinion';
  if (available.value) return 'historicalFinances';
  if (electoralAvailable.value) return 'electoralCommitments';
  return 'historicalFinances';
});

function selectCollection(collectionId) {
  const collection = collections.value.find((item) => item.id === collectionId);
  if (!collection?.available) return;
  router.replace({
    query: {
      ...route.query,
      collection: collectionId === 'historicalFinances' ? undefined : collectionId,
    },
  });
}
const yearOptions = FISCAL_YEAR_ENDS;
const selectedSeries = computed(() => SERIES_BY_ID[seriesId.value]);
const periodError = computed(() => !isValidComparisonPeriod(startYear.value, endYear.value, FISCAL_YEAR_ENDS));
const visibleYears = computed(() => (
  periodError.value
    ? []
    : FISCAL_YEAR_ENDS.filter(year => year >= startYear.value && year <= endYear.value)
));

watch([startYear, endYear], () => {
  if (!visibleYears.value.includes(inspectYear.value) && visibleYears.value.length) {
    inspectYear.value = visibleYears.value[visibleYears.value.length - 1];
  }
});

const availableModes = computed(() => MEASUREMENT_MODES.filter(item => {
  if (item.id === 'constant2025') return isInflationModeAvailable(route.query);
  if (item.id === 'nominalPerResident') return isPopulationModeAvailable(route.query);
  if (item.id === 'constant2025PerResident') {
    return isInflationModeAvailable(route.query) && isPopulationModeAvailable(route.query);
  }
  return true;
}).map(item => ({
  id: item.id,
  label: t(`evidence.modes.${item.id}`),
})));

watch(availableModes, modes => {
  if (!modes.some(item => item.id === mode.value)) mode.value = 'nominal';
});

const proxyMode = computed(() => (
  mode.value === 'constant2025'
  || mode.value === 'nominalPerResident'
  || mode.value === 'constant2025PerResident'
));

function seriesLabel(id) {
  return t(`evidence.series.${id}`);
}

const seriesGroups = computed(() => ([
  { id: 'headline', label: t('evidence.groups.headline'), items: SERIES.filter(item => item.group === 'headline') },
  { id: 'revenue', label: t('evidence.groups.revenue'), items: SERIES.filter(item => item.group === 'revenue') },
  { id: 'expense', label: t('evidence.groups.expense'), items: SERIES.filter(item => item.group === 'expense') },
  { id: 'transfer', label: t('evidence.groups.transfer'), items: SERIES.filter(item => item.group === 'transfer') },
].map(group => ({
  ...group,
  items: group.items.map(item => ({ id: item.id, label: seriesLabel(item.id) })),
}))));

const tableRows = computed(() => (
  periodError.value ? [] : getSeriesRows(seriesId.value, mode.value, startYear.value, endYear.value)
));
const chartLabels = computed(() => tableRows.value.map(row => formatFiscalYear(row.fiscalYearEnd, locale.value)));
const chartValues = computed(() => tableRows.value.map(row => row.value));
const inspectIndex = computed(() => tableRows.value.findIndex(row => row.fiscalYearEnd === inspectYear.value));
const inspectedObservation = computed(() => getSeriesObservation(seriesId.value, inspectYear.value, mode.value));
const inspectedDisplay = computed(() => formatMeasuredValue(inspectedObservation.value?.value ?? null, mode.value, locale.value));

const headlineCards = computed(() => HEADLINE_SERIES_IDS.map(id => {
  const observation = getSeriesObservation(id, inspectYear.value, mode.value);
  return {
    id,
    label: seriesLabel(id),
    value: formatMeasuredValue(observation.value, mode.value, locale.value),
    meta: SERIES_BY_ID[id].kind === 'stock' ? t('evidence.headline.stock') : t('evidence.headline.flow'),
  };
}));

const selectedSource = computed(() => getSeriesSource(seriesId.value, mode.value));
const localizedMethodology = computed(() => {
  const parts = [t(`evidence.sources.seriesMethodology.${seriesId.value}`)];
  if (mode.value === 'pctGdp') {
    parts.push(selectedSeries.value.gdpKey
      ? t('evidence.sources.modeMethodology.pctGdp')
      : t('evidence.sources.modeMethodology.pctGdpUnavailable'));
  } else if (mode.value === 'shareOfTotal' && selectedSeries.value.correspondingTotal === null) {
    parts.push(t('evidence.sources.modeMethodology.shareUnavailable'));
  } else if (mode.value !== 'nominal') {
    parts.push(t(`evidence.sources.modeMethodology.${mode.value}`));
  }
  return parts.join(' ');
});

const startObservation = computed(() => getSeriesObservation(seriesId.value, startYear.value, mode.value) || { value: null });
const endObservation = computed(() => getSeriesObservation(seriesId.value, endYear.value, mode.value) || { value: null });
const comparison = computed(() => comparePeriods({
  startYear: startYear.value,
  endYear: endYear.value,
  startValue: startObservation.value.value,
  endValue: endObservation.value.value,
  mode: mode.value,
  kind: selectedSeries.value.kind,
}));
const comparisonRatio = computed(() => mode.value === 'pctGdp' || mode.value === 'shareOfTotal');
const comparisonKind = computed(() => (comparisonRatio.value ? 'percentage-point' : 'absolute'));

const activeBreaks = computed(() => (
  periodError.value ? [] : breaksForSeries(seriesId.value, startYear.value, endYear.value)
));

const modeUnavailableReason = computed(() => {
  if (mode.value === 'pctGdp' && selectedSeries.value.gdpKey === null) {
    return t('evidence.modes.gdpUnavailable');
  }
  if (mode.value === 'shareOfTotal' && selectedSeries.value.correspondingTotal === null) {
    return t('evidence.modes.shareUnavailable');
  }
  return '';
});

function compositionRows(ids) {
  return ids.map(id => {
    const observation = getSeriesObservation(id, inspectYear.value, mode.value);
    return {
      id,
      label: seriesLabel(id),
      display: formatMeasuredValue(observation.value, mode.value, locale.value),
    };
  });
}

const revenueComposition = computed(() => compositionRows(REVENUE_COMPOSITION_IDS));
const spendingComposition = computed(() => compositionRows(EXPENSE_COMPOSITION_IDS));

const breakdownRoots = computed(() => ([
  SERIES_BY_ID['revenue.totalRevenue'],
  SERIES_BY_ID['expense.totalExpense'],
]));

function breakdownValue(id) {
  const observation = getSeriesObservation(id, inspectYear.value, mode.value);
  return formatMeasuredValue(observation.value, mode.value, locale.value);
}

function toggleNode(id) {
  expanded.value = { ...expanded.value, [id]: !expanded.value[id] };
}

function onChartInspect(index) {
  const row = tableRows.value[index];
  if (row) inspectYear.value = row.fiscalYearEnd;
}

function resetFilters() {
  seriesId.value = 'headline.revenue';
  mode.value = 'nominal';
  startYear.value = FIRST_FISCAL_YEAR_END;
  endYear.value = LAST_FISCAL_YEAR_END;
  inspectYear.value = LAST_FISCAL_YEAR_END;
}

function downloadCsv() {
  const csv = buildSeriesCsv({
    seriesId: seriesId.value,
    seriesLabel: seriesLabel(seriesId.value),
    mode: mode.value,
    rows: tableRows.value,
    kind: selectedSeries.value.kind,
    sources: {
      institution: selectedSource.value.institution,
      publication: selectedSource.value.publication,
      tables: selectedSource.value.tables.join(', '),
      url: selectedSource.value.url,
      vintage: selectedSource.value.vintage,
      valueOrigin: selectedSource.value.valueOrigin,
    },
    methodology: selectedSource.value.methodology,
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `fiscal-insights-${seriesId.value}-${mode.value}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
</script>

<style scoped>
.evidence-page {
  min-height: 100vh;
  background: var(--fi-ivory);
  color: #1f2933;
  padding: 1.25rem;
}
.evidence-header,
.evidence-main,
.evidence-unavailable {
  max-width: 1120px;
  margin: 0 auto;
}
.evidence-header {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.evidence-collections {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0 0 1rem;
}
.collection-button {
  cursor: pointer;
}
.collection-button:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}
.language-switcher {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}
.reset-button,
.table-toolbar button,
.breakdown-tree button {
  cursor: pointer;
}
.evidence-kicker,
.muted,
.headline-meta,
.evidence-review {
  color: #4b5563;
}
.evidence-lead,
.evidence-review,
.proxy-notice,
.stock-notice,
.mode-notice,
.period-error {
  max-width: 70ch;
}
.period-error {
  color: #9b1c1c;
}
.headline-grid,
.compare-grid,
.composition-grid,
.controls {
  display: grid;
  gap: 0.75rem;
}
.headline-grid {
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  margin: 1.25rem 0;
}
.headline-card {
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--fi-stone);
  border-radius: 0;
  padding: 10px 0;
  box-shadow: none;
}
.panel,
.controls {
  background: var(--fi-surface);
  border: 1px solid var(--fi-stone);
  border-radius: var(--fi-radius);
  padding: 1rem;
  box-shadow: none;
}
.headline-card h2,
.panel h2,
.panel h3 {
  margin: 0 0 0.4rem;
  font-size: 0.95rem;
  font-weight: 650;
}
.headline-value {
  margin: 0;
  font-size: 1.25rem;
  font-variant-numeric: tabular-nums;
}
.controls {
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  align-items: end;
}
.controls label {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.9rem;
}
.controls select,
.controls button,
.language-button,
.table-toolbar button {
  min-height: 2.4rem;
}
.panel {
  margin-top: 1rem;
}
.compare-grid,
.composition-grid {
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
}
.composition-grid > h2,
.composition-grid > .muted {
  grid-column: 1 / -1;
}
.table-toolbar {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: center;
}
.table-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  border-bottom: 1px solid var(--fi-stone);
  text-align: left;
  padding: 0.45rem 0.4rem;
  font-variant-numeric: tabular-nums;
}
.break-list,
.source-links,
.source-url-list {
  padding-left: 1.2rem;
}
.source-list {
  display: grid;
  gap: 0.6rem;
}
.source-list dt {
  font-weight: 650;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
:focus-visible {
  outline: 2px solid #1f4e79;
  outline-offset: 2px;
}
@media (max-width: 768px) {
  .evidence-page {
    padding: 0.75rem;
  }
  .headline-grid,
  .controls,
  .compare-grid,
  .composition-grid {
    grid-template-columns: 1fr;
  }
}
</style>
