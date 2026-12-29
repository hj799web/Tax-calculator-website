<template>
  <svg
    class="fi-icon"
    :class="{ 'fi-icon--lg': size === 'lg' }"
    viewBox="0 0 24 24"
    :aria-hidden="decorative ? 'true' : undefined"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : accessibleName"
    focusable="false"
  >
    <title v-if="!decorative">{{ accessibleName }}</title>
    <path
      v-for="(d, index) in paths"
      :key="index"
      :d="d"
    />
  </svg>
</template>

<script setup>
import { computed } from 'vue'
import { FI_ICON_PATHS, isKnownFiIcon } from '../icons.js'

const props = defineProps({
  name: {
    type: String,
    required: true,
  },
  decorative: {
    type: Boolean,
    default: true,
  },
  label: {
    type: String,
    default: '',
  },
  size: {
    type: String,
    default: 'md',
  },
})

const paths = computed(() => (isKnownFiIcon(props.name) ? FI_ICON_PATHS[props.name] : FI_ICON_PATHS.information))
const accessibleName = computed(() => props.label || props.name)
</script>
