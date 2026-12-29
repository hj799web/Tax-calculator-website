<template>
  <a
    :href="SHOWCASE_ROUTE_HREF"
    v-bind="$attrs"
    @click="onClick"
  >
    <slot />
  </a>
</template>

<script setup>
import { SHOWCASE_ROUTE_HREF, onShowcaseSectionClick } from '../showcaseNav.js'

defineOptions({
  inheritAttrs: false,
})

const props = defineProps({
  section: {
    type: String,
    required: true,
  },
})

function onClick(event) {
  onShowcaseSectionClick(event, props.section)
}
</script>
