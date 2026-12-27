<template>
  <div
    class="fi-state"
    :class="`fi-state--${kind}`"
    :role="kind === 'error' ? 'alert' : 'status'"
  >
    <p class="fi-label">
      {{ title }}
    </p>
    <p class="fi-research-copy">
      {{ body }}
    </p>
  </div>
</template>

<script setup>
defineProps({
  kind: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  body: {
    type: String,
    required: true,
  },
})
</script>
