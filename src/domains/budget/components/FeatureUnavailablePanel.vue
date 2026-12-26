<template>
  <div class="panel-container feature-unavailable">
    <h3>{{ title || t('simulator.featureUnavailable.title', 'Temporarily unavailable') }}</h3>
    <p>{{ message || t('simulator.featureUnavailable.message', 'This feature is temporarily disabled until it can use the official fiscal baseline without unsupported assumptions.') }}</p>
  </div>
</template>

<script setup>
import { useI18n } from '@/i18n';

defineProps({
  title: { type: String, default: '' },
  message: { type: String, default: '' },
});

const { t } = useI18n();
</script>

<style scoped>
.panel-container { padding: 16px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; }
.feature-unavailable h3 { margin: 0 0 8px; font-size: 1rem; color: #111827; }
.feature-unavailable p { margin: 0; color: #4b5563; line-height: 1.5; }
</style>
