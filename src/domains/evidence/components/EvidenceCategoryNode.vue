<template>
  <li>
    <div class="node-row">
      <button
        v-if="node.children.length"
        type="button"
        :aria-expanded="Boolean(expanded[node.id])"
        @click="$emit('toggle', node.id)"
      >
        {{ expanded[node.id] ? '–' : '+' }}
      </button>
      <span
        v-else
        class="node-spacer"
      />
      <span>{{ labelFor(node.id) }}</span>
      <span class="node-value">{{ valueFor(node.id) }}</span>
    </div>
    <ul v-if="node.children.length && expanded[node.id]">
      <EvidenceCategoryNode
        v-for="childId in node.children"
        :key="childId"
        :node="childNode(childId)"
        :expanded="expanded"
        :label-for="labelFor"
        :value-for="valueFor"
        @toggle="$emit('toggle', $event)"
      />
    </ul>
  </li>
</template>

<script setup>
import { SERIES_BY_ID } from '@/domains/evidence/catalog/seriesCatalog.js';

defineProps({
  node: { type: Object, required: true },
  expanded: { type: Object, required: true },
  labelFor: { type: Function, required: true },
  valueFor: { type: Function, required: true },
});

defineEmits(['toggle']);

function childNode(id) {
  return SERIES_BY_ID[id];
}
</script>

<style scoped>
.node-row {
  display: grid;
  grid-template-columns: 2rem 1fr auto;
  gap: 0.5rem;
  align-items: center;
  padding: 0.3rem 0;
}
.node-spacer {
  width: 2rem;
}
.node-value {
  font-variant-numeric: tabular-nums;
}
ul {
  list-style: none;
  margin: 0;
  padding-left: 1rem;
}
button {
  border: 1px solid #c5ced9;
  background: #fff;
  min-width: 2rem;
  min-height: 2rem;
  cursor: pointer;
}
:focus-visible {
  outline: 2px solid #1f4e79;
  outline-offset: 2px;
}
</style>
