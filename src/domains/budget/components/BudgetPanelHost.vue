<template>
  <PanelHost :panel-bindings="panelBindings" />
</template>

<script setup>
import PanelHost from '@/domains/budget/components/PanelHost.vue';

defineProps({
  panelBindings: { type: Object, default: () => ({}) },
});
</script>

