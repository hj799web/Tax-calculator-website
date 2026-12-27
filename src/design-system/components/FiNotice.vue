<template>
  <aside
    class="fi-notice"
    :class="`fi-notice--${tone}`"
    :aria-labelledby="titleId"
  >
    <p
      :id="titleId"
      class="fi-label"
    >
      {{ title }}
    </p>
    <p class="fi-research-copy">
      <slot />
    </p>
    <p
      v-if="source"
      class="fi-source"
    >
      {{ source }}
    </p>
  </aside>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
  titleId: {
    type: String,
    required: true,
  },
  tone: {
    type: String,
    default: 'research',
  },
  source: {
    type: String,
    default: '',
  },
})
</script>
