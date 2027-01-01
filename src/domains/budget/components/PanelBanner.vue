<template>
  <div
    class="panel-banner fi-tabs"
    :class="{ compact }"
    role="tablist"
    :aria-label="i18nText('panelBanner.sections', 'Sections')"
    tabindex="0"
    @keydown="onKeydown"
  >
    <div
      v-for="grp in visibleGroups"
      :key="grp.key"
      class="group-block"
      :data-panel-group="grp.key"
    >
      <div
        class="group-label"
        aria-hidden="true"
      >
        {{ grp.title }}
      </div>
      <button
        v-for="p in grp.items"
        :key="p.key"
        class="tab fi-tab"
        role="tab"
        :title="p.label"
        :aria-label="p.label"
        :aria-selected="p.key===modelValue"
        :class="{ active: p.key===modelValue }"
        :data-panel-key="p.key"
        @pointerdown="emit('update:modelValue', p.key)"
        @click="emit('update:modelValue', p.key)"
      >
        <span
          class="material-icons"
          aria-hidden="true"
        >{{ p.icon }}</span>
        <span class="label">{{ p.label }}</span>
      </button>
    </div>
    <button
      v-if="isMobile && collapsibleExists"
      class="more-toggle fi-button fi-button--outline"
      type="button"
      :aria-expanded="showMore"
      :aria-label="showMore ? i18nText('panelBanner.less', 'Less') : i18nText('panelBanner.more', 'More')"
      @click="showMore = !showMore"
    >
      <span
        class="material-icons"
        aria-hidden="true"
      >{{ showMore ? 'expand_less' : 'expand_more' }}</span>
      <span class="label">{{ showMore ? i18nText('panelBanner.less', 'Less') : i18nText('panelBanner.more', 'More') }}</span>
    </button>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { useI18n } from '@/i18n';

// i18n setup
const { t } = useI18n();
const i18nText = (key, fallback = '') => {
  const value = t(key);
  return value === key ? fallback : value;
};

const props = defineProps({
  modelValue: { type: String, required: true },
  panels: { type: Array, required: true },
  pinnedKeys: { type: Array, default: () => [] },
  compact: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue']);

const order = ['pinned','core','adjust','insights','planning','share'];

const titles = computed(() => ({ 
  pinned: i18nText('panelBanner.groups.pinned', 'Pinned'),
  core: i18nText('panelBanner.groups.core', 'Core'), 
  adjust: i18nText('panelBanner.groups.adjust', 'Adjust'), 
  insights: i18nText('panelBanner.groups.insights', 'Insights'), 
  planning: i18nText('panelBanner.groups.planning', 'Planning'), 
  share: i18nText('panelBanner.groups.share', 'Share') 
}));

const pinnedSet = computed(() => new Set((props.pinnedKeys || []).filter(Boolean)));

const baseGroups = computed(() => {
  const map = new Map();
  // Pinned group
  const pinned = (props.panels || []).filter(p => pinnedSet.value.has(p.key));
  if (pinned.length) map.set('pinned', pinned);

  for (const p of props.panels || []) {
    if (pinnedSet.value.has(p.key)) continue; // skip already in pinned
    const g = p.group || 'core';
    if (!map.has(g)) map.set(g, []);
    map.get(g).push(p);
  }
  const keys = Array.from(map.keys()).sort((a,b) => order.indexOf(a) - order.indexOf(b));
  return keys.map(k => ({ key: k, title: titles.value[k] || k, items: map.get(k) }));
});

// Mobile collapse state
const isMobile = ref(false);
const showMore = ref(false);

function updateIsMobile() {
  try { isMobile.value = window.innerWidth <= 768; } catch (_) { isMobile.value = false; }
}
onMounted(() => { updateIsMobile(); window.addEventListener('resize', updateIsMobile); });
onUnmounted(() => { window.removeEventListener('resize', updateIsMobile); });

const collapsibleExists = computed(() => baseGroups.value.some(g => g.key !== 'core' && g.key !== 'pinned'));

const visibleGroups = computed(() => {
  if (!isMobile.value) return baseGroups.value;
  if (showMore.value) return baseGroups.value;
  // Only show pinned and core when collapsed on mobile
  return baseGroups.value.filter(g => g.key === 'pinned' || g.key === 'core');
});

const displayedPanels = computed(() => {
  const out = [];
  for (const g of visibleGroups.value) { for (const p of g.items) out.push(p); }
  return out;
});
const currentIndex = computed(() => displayedPanels.value.findIndex(p => p.key === props.modelValue));
function onKeydown(e) {
  const panels = displayedPanels.value;
  if (!panels.length) return;
  const from = currentIndex.value >= 0 ? currentIndex.value : 0;
  if (e.key === 'ArrowRight') {
    emit('update:modelValue', panels[(from + 1) % panels.length].key);
    e.preventDefault();
  } else if (e.key === 'ArrowLeft') {
    emit('update:modelValue', panels[(from - 1 + panels.length) % panels.length].key);
    e.preventDefault();
  }
}
</script>

<style scoped>
.panel-banner {
  position: sticky; top: 0; z-index: 5;
  display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; justify-content: flex-start;
  background: var(--fi-ivory);
  border: 1px solid var(--fi-stone); border-radius: var(--fi-radius);
  padding: 10px;
  overflow-x: auto; -webkit-overflow-scrolling: touch;
  min-width: 0;
  max-width: 100%;
}
.group-block { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-right: 4px; }
.group-label { font-size: 10px; letter-spacing: .02em; text-transform: none; color: var(--fi-muted-text); }

.tab { position: relative; display: inline-flex; align-items: center; gap: 6px; }
.tab .material-icons { font-size: 18px; opacity: .8; }
.tab .label { white-space: nowrap; font-size: clamp(0.78rem, 0.6rem + 0.4vw, 0.9rem); }

.more-toggle .material-icons { font-size: 18px; }

@media (max-width: 640px) {
  .tab .label { font-size: 0.85rem; }
}

.compact .tab .label { display: none; }
</style>
