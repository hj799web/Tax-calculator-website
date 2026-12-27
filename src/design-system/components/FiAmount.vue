<template>
  <span
    class="fi-amount fi-number"
    :data-sign="sign"
    :data-kind="kind"
  >
    {{ formatted }}<span
      v-if="kindLabel"
      class="fi-caption"
    > {{ kindLabel }}</span>
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  value: {
    type: Number,
    default: null,
  },
  locale: {
    type: String,
    default: 'en',
  },
  kind: {
    type: String,
    default: '',
  },
  unavailableLabel: {
    type: String,
    default: 'Unavailable',
  },
  kindLabel: {
    type: String,
    default: '',
  },
})

const sign = computed(() => {
  if (props.value === null || Number.isNaN(props.value)) return 'unavailable'
  if (props.value > 0) return 'positive'
  if (props.value < 0) return 'negative'
  return 'zero'
})

const formatted = computed(() => {
  if (props.value === null || Number.isNaN(props.value)) return props.unavailableLabel
  const abs = Math.abs(props.value)
  const number = new Intl.NumberFormat(props.locale === 'fr' ? 'fr-CA' : 'en-CA', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(abs)
  if (props.value > 0) return `+${number}`
  if (props.value < 0) return `−${number}`
  return number
})
</script>
