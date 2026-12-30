<template>
  <div class="panel-container reference-assumptions">
    <h3>{{ t('simulator.referenceProjection.assumptionsTitle', 'Published economic assumptions') }}</h3>
    <p class="note">
      {{ t('simulator.referenceProjection.assumptionsIntro', 'These figures are Finance Canada’s Budget 2026 reference path. They are not Fiscal Insights predictions, and they do not change when historical budget sliders move.') }}
    </p>
    <p class="note">
      {{ t('simulator.referenceProjection.controlsDisabled', 'Custom growth, inflation, elasticity and refinancing controls stay disabled. Unsupported coefficients are not applied.') }}
    </p>

    <table class="reference-table">
      <thead>
        <tr>
          <th>{{ t('simulator.referenceProjection.calendarYear', 'Calendar year') }}</th>
          <th>{{ t('simulator.referenceProjection.realGdp', 'Real GDP growth') }}</th>
          <th>{{ t('simulator.referenceProjection.gdpInflation', 'GDP inflation') }}</th>
          <th>{{ t('simulator.referenceProjection.cpi', 'CPI inflation') }}</th>
          <th>{{ t('simulator.referenceProjection.nominalGdp', 'Nominal GDP') }}</th>
          <th>{{ t('simulator.referenceProjection.tenYear', '10-year rate') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="year in referencePath"
          :key="year.calendarYear"
        >
          <td>{{ year.calendarYear }}</td>
          <td>{{ year.realGdpGrowth.toFixed(1) }}%</td>
          <td>{{ year.gdpInflation.toFixed(1) }}%</td>
          <td>{{ year.cpiInflation.toFixed(1) }}%</td>
          <td>${{ year.nominalGdp }}B</td>
          <td>{{ year.governmentBond10Year.toFixed(1) }}%</td>
        </tr>
      </tbody>
    </table>

    <h4>{{ t('simulator.referenceProjection.alternateTitle', 'Published alternate scenarios') }}</h4>
    <p class="note">
      {{ t('simulator.referenceProjection.alternateIntro', 'Higher investment and global supply disruptions are read-only published paths. They do not include full component schedules and are not applied to an illustrative plan.') }}
    </p>
    <table class="reference-table">
      <thead>
        <tr>
          <th>{{ t('simulator.referenceProjection.fiscalYear', 'Fiscal year') }}</th>
          <th>{{ t('simulator.referenceProjection.referenceDeficit', 'Reference deficit') }}</th>
          <th>{{ t('simulator.referenceProjection.higherInvestment', 'Higher investment') }}</th>
          <th>{{ t('simulator.referenceProjection.supplyDisruptions', 'Supply disruptions') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(year, index) in referencePath"
          :key="year.fiscalYearEnd"
        >
          <td>{{ label(year.fiscalYearEnd) }}</td>
          <td>{{ formatDeficit(year.deficit) }}</td>
          <td>{{ formatDeficit(higherInvestment[index].deficit) }}</td>
          <td>{{ formatDeficit(supplyDisruptions[index].deficit) }}</td>
        </tr>
      </tbody>
    </table>

    <h4>{{ t('simulator.referenceProjection.shockTitle', 'Published fiscal shocks') }}</h4>
    <p class="note">
      {{ t('simulator.referenceProjection.shockIntro', 'These are published changes in the budgetary balance relative to Budget 2026. Years 3 and 5 were not published.') }}
    </p>
    <table class="reference-table">
      <thead>
        <tr>
          <th>{{ t('simulator.referenceProjection.shock', 'Shock') }}</th>
          <th>{{ t('simulator.referenceProjection.year1', 'Year 1') }}</th>
          <th>{{ t('simulator.referenceProjection.year2', 'Year 2') }}</th>
          <th>{{ t('simulator.referenceProjection.year3', 'Year 3') }}</th>
          <th>{{ t('simulator.referenceProjection.year4', 'Year 4') }}</th>
          <th>{{ t('simulator.referenceProjection.year5', 'Year 5') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="shock in shocks"
          :key="shock.id"
        >
          <td>{{ shock.label }}</td>
          <td>{{ formatSigned(shockValue(shock.series, 1)) }}</td>
          <td>{{ formatSigned(shockValue(shock.series, 2)) }}</td>
          <td>{{ t('simulator.referenceProjection.unavailable', 'Unavailable') }}</td>
          <td>{{ formatSigned(shockValue(shock.series, 4)) }}</td>
          <td>{{ t('simulator.referenceProjection.unavailable', 'Unavailable') }}</td>
        </tr>
      </tbody>
    </table>
    <p class="source">
      {{ t('simulator.referenceProjection.sourceNote', 'Sources: Budget 2026 Annex 1, vintage 2026-11-05; Fiscal Reference Tables, vintage 2026-11-06.') }}
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from '@/i18n';
import { fiscalYearLabel } from '@/domains/budget/data/projectionModel.js';
import economicReference from '@/domains/budget/data/economicReference2026.json';
import { publishedShockValue } from '@/domains/budget/utils/referenceProjection.js';

const { t } = useI18n();
const referencePath = economicReference.scenarios.reference;
const higherInvestment = economicReference.scenarios.higherInvestment;
const supplyDisruptions = economicReference.scenarios.globalSupplyDisruptions;
const shocks = computed(() => [
  {
    id: 'gdp',
    label: t('simulator.referenceProjection.shockGdp', 'One-year 1 percentage point lower real GDP growth'),
    series: economicReference.publishedSensitivity.lowerRealGdpGrowthOneYearOnePercentagePoint.signedBalance,
  },
  {
    id: 'inflation',
    label: t('simulator.referenceProjection.shockInflation', 'One-year 1 percentage point lower GDP inflation'),
    series: economicReference.publishedSensitivity.lowerGdpInflationOneYearOnePercentagePoint.signedBalance,
  },
  {
    id: 'rates',
    label: t('simulator.referenceProjection.shockRates', 'Sustained 100 basis point increase in all interest rates'),
    series: economicReference.publishedSensitivity.higherAllInterestRatesSustained100BasisPoints.signedBalance,
  },
]);

function label(year) {
  return fiscalYearLabel(year);
}
function shockValue(series, horizon) {
  return publishedShockValue(series, horizon);
}
function formatDeficit(value) {
  return `$${Number(value).toFixed(1)}B`;
}
function formatSigned(value) {
  const amount = Number(value);
  return `${amount > 0 ? '+' : ''}${amount.toFixed(1)}B`;
}
</script>

<style scoped>
.panel-container { display: grid; gap: 12px; overflow-x: auto; }
h3, h4 { margin: 0; color: var(--fi-midnight); font-family: var(--fi-font-ui); font-weight: 600; }
h3 { font-size: var(--fi-text-lg); }
h4 { font-size: var(--fi-text-md); }
.note, .source { margin: 0; color: #4b5563; line-height: 1.5; }
.source { font-size: 0.85rem; }
.reference-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
.reference-table th, .reference-table td { padding: 8px 10px; text-align: left; border-bottom: 1px solid #e5e7eb; }
.reference-table th { color: #374151; font-weight: 600; }
</style>
