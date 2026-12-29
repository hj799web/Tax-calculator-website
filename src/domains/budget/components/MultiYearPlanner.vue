<template>
  <div class="planner">
    <div class="content">
      <ProjectionsPanelLite :show-controls="false" />
    </div>
    <div class="apply-bar">
      <div class="toggle">
        <label>Auto-apply</label>
        <input
          v-model="autoApply"
          type="checkbox"
        >
      </div>
      <button
        class="btn primary"
        @click="applyChanges()"
      >
        Apply Changes
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import ProjectionsPanelLite from '@/domains/budget/components/ProjectionsPanelLite.vue';

const autoApply = ref(false);

function applyChanges() {
  // Apply changes logic here
  console.log('Applying multi-year planning changes...');
}
</script>

<style scoped>
.planner {
  display: grid;
  grid-template-rows: 1fr auto;
  height: 400px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fff;
  overflow: hidden;
}
.content { min-height: 0; height: 100%; overflow: auto; padding-right: 4px; }
.apply-bar { position: sticky; bottom: 0; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 8px; background: var(--fi-ivory, #F5F2EB); border-top: 1px solid var(--fi-stone, #E5E0D7); }

.btn {
  padding: 8px 16px;
  min-height: 44px;
  border: 1px solid var(--fi-midnight, #102331);
  border-radius: 4px;
  background: var(--fi-ivory, #F5F2EB);
  color: var(--fi-midnight, #102331);
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
  transition: none;
  box-shadow: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn:hover {
  background: var(--fi-stone, #E5E0D7);
  box-shadow: none;
  transform: none;
}

.btn:active {
  transform: none;
  box-shadow: none;
}

.btn.primary {
  background: var(--fi-midnight, #102331);
  color: var(--fi-ivory, #F5F2EB);
  border-color: var(--fi-midnight, #102331);
  box-shadow: none;
}

.btn.primary:hover {
  background: var(--fi-hover-midnight, #1B3546);
  box-shadow: none;
  transform: none;
}

.btn:disabled {
  background: #6b7280;
  border-color: #6b7280;
  box-shadow: none;
  cursor: not-allowed;
  opacity: 0.6;
  transform: none;
}

.toggle { display: flex; align-items: center; gap: 8px; }
label { font-size: .85rem; color: #6b7280; }
input, select { padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 10px; width: 100%; }
</style>
