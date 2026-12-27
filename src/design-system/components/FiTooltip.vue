<template>
  <span
    ref="rootRef"
    class="fi-tooltip"
    @keydown.esc.prevent="dismiss"
  >
    <button
      ref="buttonRef"
      class="fi-button fi-button--ghost"
      type="button"
      :aria-describedby="open ? tooltipId : undefined"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-label="label"
      @focus="onFocus"
      @blur="onBlur"
      @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave"
      @click="onClick"
    >
      <FiIcon name="information" />
    </button>
    <span
      v-if="open"
      :id="tooltipId"
      class="fi-tooltip__bubble"
      role="tooltip"
    >
      {{ text }}
    </span>
  </span>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import FiIcon from './FiIcon.vue'

defineProps({
  text: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
  tooltipId: {
    type: String,
    default: 'fi-tooltip',
  },
})

const open = ref(false)
const pinned = ref(false)
const hovered = ref(false)
const focused = ref(false)
const rootRef = ref(null)
const buttonRef = ref(null)

function sync() {
  open.value = pinned.value || hovered.value || focused.value
}

function onFocus() {
  focused.value = true
  sync()
}

function onBlur() {
  focused.value = false
  if (!pinned.value) hovered.value = false
  sync()
}

function onMouseEnter() {
  hovered.value = true
  sync()
}

function onMouseLeave() {
  hovered.value = false
  sync()
}

function onClick() {
  pinned.value = !pinned.value
  if (!pinned.value) {
    hovered.value = false
    focused.value = document.activeElement === buttonRef.value
  }
  sync()
}

function dismiss() {
  pinned.value = false
  hovered.value = false
  focused.value = document.activeElement === buttonRef.value
  open.value = false
}

function onDocumentPointerDown(event) {
  if (!pinned.value) return
  if (rootRef.value?.contains(event.target)) return
  pinned.value = false
  sync()
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
})
</script>
