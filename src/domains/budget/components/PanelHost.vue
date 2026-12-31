<template>
  <div class="panel-host">
    <PanelBanner 
      v-model="panel" 
      :panels="panelDefs" 
      :pinned-keys="pinned"
      :compact="isCompact"
    />

    <div class="panel-body fi-panel">
      <KeepAlive>
        <component
          :is="currentComp"
          v-bind="panel === 'results' ? $attrs : {}"
          @open-plan="openPlan"
        />
      </KeepAlive>
    </div>
    <MultiYearItemPlanModal
      :show="modal.open"
      :type="modal.type"
      :item-id="modal.id"
      :item-name="modal.name"
      :item-badge="modal.badge"
      :base-year="planningStore.planning?.baseYear"
      @close="modal.open = false"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { defineAsyncComponent } from 'vue';
import PanelBanner from '@/domains/budget/components/PanelBanner.vue';
import MultiYearItemPlanModal from '@/domains/budget/components/MultiYearItemPlanModal.vue';
import { useMultiYearSettingsStore } from '@/domains/budget/store/multiYearSettings.js';
import { FEATURES } from '@/features.js';
import { useI18n } from '@/i18n';

// Forward the simulator's Results listeners and checkbox state only to that tab.
defineOptions({ inheritAttrs: false });

// Pinned tabs and compact mode
const planningStore = useMultiYearSettingsStore();

const pinned = ['revenue','spending'];
const isCompact = ref(false);
function handleResize() { try { isCompact.value = false; } catch (_) { isCompact.value = false; } }
onMounted(() => { handleResize(); window.addEventListener('resize', handleResize); });
onUnmounted(() => { window.removeEventListener('resize', handleResize); });

const AssumptionsPanel = defineAsyncComponent(() => import('@/domains/budget/components/ReferenceAssumptionsPanel.vue'));
const MultiYearProjectionsPanel = defineAsyncComponent(() => import('@/domains/budget/components/ReferenceProjectionsPanel.vue'));
const OverviewPanel = defineAsyncComponent(() => import('@/domains/budget/components/panels/OverviewPanel.vue'));
const AnalysisPanel = defineAsyncComponent(() => import('@/domains/budget/components/panels/AnalysisPanel.vue'));
const GoalsPanel = defineAsyncComponent(() => import('@/domains/budget/components/panels/GoalsPanel.vue'));
const PresetsPanel = defineAsyncComponent(() => {
  if (FEATURES.EDUCATIONAL_PRESETS) {
    return import('@/domains/budget/components/EducationalPresetsPanel.vue');
  }
  if (FEATURES.PRESETS) {
    return import('@/domains/budget/components/panels/PresetsPanel.vue');
  }
  return import('@/domains/budget/components/FeatureUnavailablePanel.vue');
});
const UnavailablePanel = defineAsyncComponent(() => import('@/domains/budget/components/FeatureUnavailablePanel.vue'));
const ItemsPlanList = defineAsyncComponent(() => import('@/domains/budget/components/ItemsPlanList.vue'));
const BudgetExportPanel = defineAsyncComponent(() => import('@/domains/budget/components/BudgetExportPanel.vue'));
const ResultsPanel = defineAsyncComponent(() => import('@/domains/budget/components/BudgetResults.vue'));
const RevenuePanel = defineAsyncComponent(() => import('@/domains/budget/components/RevenuePanel.vue'));
const SpendingPanel = defineAsyncComponent(() => import('@/domains/budget/components/SpendingPanel.vue'));
const SentimentPanel = defineAsyncComponent(() => FEATURES.SENTIMENT
  ? import('@/domains/sentiment/components/SentimentPanel.vue')
  : import('@/domains/budget/components/FeatureUnavailablePanel.vue'));

const { t } = useI18n();
function panelLabel(key, fallback) {
  const value = t(`panelBanner.panels.${key}`);
  return value === `panelBanner.panels.${key}` ? fallback : value;
}

// Concise labels + intuitive grouping to reduce overwhelm
const panelDefs = computed(() => {
  const defs = [
    { key: 'overview',    label: panelLabel('overview', 'Overview'),   icon: 'dashboard',              comp: OverviewPanel,        group: 'core' },
    { key: 'goals',       label: panelLabel('goals', 'Goals'),      icon: 'flag',                   comp: GoalsPanel,           group: 'core' },

    { key: 'revenue',     label: panelLabel('revenue', 'Revenue'),    icon: 'payments',               comp: RevenuePanel,         group: 'adjust' },
    { key: 'spending',    label: panelLabel('spending', 'Spending'),   icon: 'account_balance_wallet', comp: SpendingPanel,        group: 'adjust' },
    { key: 'presets',     label: panelLabel('presets', 'Presets'),    icon: 'tune',                   comp: (FEATURES.EDUCATIONAL_PRESETS || FEATURES.PRESETS) ? PresetsPanel : UnavailablePanel, group: 'adjust' },
    { key: 'assumptions', label: panelLabel('assumptions', 'Assumptions'),icon: 'tune',                   comp: FEATURES.PROJECTIONS ? AssumptionsPanel : UnavailablePanel, group: 'adjust' },
    { key: 'items',       label: panelLabel('items', 'Items'),      icon: 'list_alt',               comp: ItemsPlanList,        group: 'adjust' },

    { key: 'results',     label: panelLabel('results', 'Results'),    icon: 'analytics',              comp: ResultsPanel,         group: 'insights' },
    { key: 'analysis',    label: panelLabel('analysis', 'Analysis'),   icon: 'bar_chart',              comp: AnalysisPanel,        group: 'insights' },
    { key: 'sentiment',   label: panelLabel('sentiment', 'Sentiment'),  icon: 'sentiment_satisfied',    comp: FEATURES.SENTIMENT ? SentimentPanel : UnavailablePanel, group: 'insights' },

    { key: 'projections', label: panelLabel('projections', 'Projections'),icon: 'stacked_line_chart',     comp: FEATURES.PROJECTIONS ? MultiYearProjectionsPanel : UnavailablePanel, group: 'planning' },
    { key: 'export',      label: panelLabel('export', 'Export'),     icon: 'ios_share',              comp: BudgetExportPanel,    group: 'share' },
  ];
  return FEATURES.ITEMS_TAB ? defs : defs.filter(d => d.key !== 'items');
});

const route = useRoute?.() || null;
const router = useRouter?.() || null;

const panel = ref(resolveInitialPanel());
function resolveInitialPanel() {
  const qp = route?.query?.panel;
  const valid = panelDefs.value.some(d => d.key === qp);
  return valid ? qp : 'overview';
}

watch(panel, (p) => {
  if (!router || !route) return;
  if (route.query.panel === p) return;
  router.replace({ query: { ...route.query, panel: p } }).catch(() => {});
});

watch(() => route?.query?.panel, (qp) => {
  if (!qp || qp === panel.value) return;
  if (panelDefs.value.some(d => d.key === qp)) panel.value = qp;
});

const currentComp = computed(() => (panelDefs.value.find(d => d.key === panel.value) || panelDefs.value[0]).comp);

const modal = ref({ open: false, type: 'revenue', id: null, name: '', badge: '' });
function openPlan(item) {
  if (!item) {
    modal.value = { open: false, type: 'revenue', id: null, name: '', badge: '' };
    return;
  }
  modal.value = {
    open: true,
    type: item.type,
    id: item.id,
    name: item.name,
    badge: item.badge || ''
  };
}
</script>

<style scoped>
.panel-host { display: grid; gap: 12px; max-width: min(1100px, 100%); margin: 0 auto; width: 100%; min-width: 0; }
.panel-body { min-height: 320px; min-width: 0; max-width: 100%; border: 1px solid var(--fi-stone); border-radius: var(--fi-radius); padding: 12px; background: var(--fi-surface); box-shadow: none; }
@media (max-width: 600px) {
  .panel-body { padding: 4px; }
}
</style>


