<template>
  <div class="fi-metric">
    <p class="fi-metric__value fi-number">
      {{ value }}
    </p>
    <p class="fi-metric__label">
      {{ label }}
    </p>
    <p
      v-if="note"
      class="fi-caption"
    >
      {{ note }}
    </p>
  </div>
</template>

<script setup>
defineProps({
  value: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
  note: {
    type: String,
    default: '',
  },
})
</script>
