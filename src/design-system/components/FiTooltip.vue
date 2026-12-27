<template>
  <span class="fi-tooltip">
    <button
      class="fi-button fi-button--ghost"
      type="button"
      :aria-describedby="open ? tooltipId : undefined"
      :aria-label="label"
      @focus="open = true"
      @blur="open = false"
      @mouseenter="open = true"
      @mouseleave="open = false"
    >
      <FiIcon name="information" />
    </button>
    <span
      v-if="open"
      :id="tooltipId"
      class="fi-tooltip__bubble"
      role="tooltip"
    >
      {{ text }}
    </span>
  </span>
</template>

<script setup>
import { ref } from 'vue'
import FiIcon from './FiIcon.vue'

defineProps({
  text: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
  tooltipId: {
    type: String,
    default: 'fi-tooltip',
  },
})

const open = ref(false)
</script>
