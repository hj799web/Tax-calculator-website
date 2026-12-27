<template>
  <div
    class="fi-lang"
    role="group"
    :aria-label="label"
  >
    <button
      type="button"
      :aria-pressed="modelValue === 'en'"
      @click="$emit('update:modelValue', 'en')"
    >
      EN
    </button>
    <button
      type="button"
      :aria-pressed="modelValue === 'fr'"
      @click="$emit('update:modelValue', 'fr')"
    >
      FR
    </button>
  </div>
</template>

<script setup>
defineProps({
  modelValue: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    default: 'Language',
  },
})

defineEmits(['update:modelValue'])
</script>
