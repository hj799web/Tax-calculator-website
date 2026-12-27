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
        @click="select(item.id)"
        @keydown="onKeydown($event, item.id)"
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
      tabindex="0"
    >
      <slot :name="item.id" />
    </div>
  </div>
</template>

<script setup>
import { nextTick } from 'vue'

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

function tabId(itemId) {
  return `${props.id}-${itemId}-tab`
}

async function select(itemId, moveFocus = false) {
  emit('update:modelValue', itemId)
  if (!moveFocus) return
  await nextTick()
  document.getElementById(tabId(itemId))?.focus()
}

function move(step) {
  const index = props.items.findIndex((item) => item.id === props.modelValue)
  const next = (index + step + props.items.length) % props.items.length
  return select(props.items[next].id, true)
}

function onKeydown(event) {
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    event.preventDefault()
    move(1)
    return
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    event.preventDefault()
    move(-1)
    return
  }
  if (event.key === 'Home') {
    event.preventDefault()
    select(props.items[0].id, true)
    return
  }
  if (event.key === 'End') {
    event.preventDefault()
    select(props.items[props.items.length - 1].id, true)
  }
}
</script>
