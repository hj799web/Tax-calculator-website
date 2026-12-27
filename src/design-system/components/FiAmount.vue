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
import { amountSign, formatAmount } from '../amount.js'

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

const sign = computed(() => amountSign(props.value))

const formatted = computed(() => formatAmount(props.value, props.locale, props.unavailableLabel))
</script>
