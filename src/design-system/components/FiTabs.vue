<template>
  <div>
    <div
      class="fi-tabs"
      role="tablist"
      :aria-label="label"
    >
      <button
        v-for="item in items"
        :id="`${id}-${item.id}-tab`"
        :key="item.id"
        type="button"
        role="tab"
        :aria-selected="modelValue === item.id ? 'true' : 'false'"
        :aria-controls="`${id}-${item.id}-panel`"
        :tabindex="modelValue === item.id ? 0 : -1"
        @click="$emit('update:modelValue', item.id)"
        @keydown.right.prevent="move(1)"
        @keydown.left.prevent="move(-1)"
      >
        {{ item.label }}
      </button>
    </div>
    <div
      v-for="item in items"
      v-show="modelValue === item.id"
      :id="`${id}-${item.id}-panel`"
      :key="`${item.id}-panel`"
      role="tabpanel"
      :aria-labelledby="`${id}-${item.id}-tab`"
    >
      <slot :name="item.id" />
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  id: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
  items: {
    type: Array,
    required: true,
  },
  modelValue: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue'])

function move(step) {
  const index = props.items.findIndex((item) => item.id === props.modelValue)
  const next = (index + step + props.items.length) % props.items.length
  emit('update:modelValue', props.items[next].id)
}
</script>
