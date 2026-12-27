<template>
  <div
    v-if="open"
    class="fi-dialog-backdrop"
    @click.self="onCancel"
  >
    <div
      ref="dialogRef"
      class="fi-dialog"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      :aria-labelledby="titleId"
      :aria-describedby="bodyId"
      @keydown="onKeydown"
    >
      <h2
        :id="titleId"
        class="fi-section-title"
      >
        {{ title }}
      </h2>
      <p
        :id="bodyId"
        class="fi-body"
      >
        {{ body }}
      </p>
      <div class="fi-cluster">
        <button
          class="fi-button"
          type="button"
          @click="$emit('confirm')"
        >
          {{ confirmLabel }}
        </button>
        <button
          ref="cancelRef"
          class="fi-button fi-button--outline"
          type="button"
          @click="onCancel"
        >
          {{ cancelLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    required: true,
  },
  body: {
    type: String,
    required: true,
  },
  confirmLabel: {
    type: String,
    required: true,
  },
  cancelLabel: {
    type: String,
    required: true,
  },
  titleId: {
    type: String,
    default: 'fi-dialog-title',
  },
  bodyId: {
    type: String,
    default: 'fi-dialog-body',
  },
})

const emit = defineEmits(['confirm', 'cancel'])
const cancelRef = ref(null)
const dialogRef = ref(null)
let previouslyFocused = null

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function getFocusable() {
  if (!dialogRef.value) return []
  return [...dialogRef.value.querySelectorAll(FOCUSABLE)].filter((element) => {
    if (element.getAttribute('aria-hidden') === 'true') return false
    return element.getClientRects().length > 0
  })
}

function onCancel() {
  emit('cancel')
}

function restoreFocus() {
  const target = previouslyFocused
  previouslyFocused = null
  if (target && typeof target.focus === 'function' && document.contains(target)) {
    target.focus()
  }
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    onCancel()
    return
  }
  if (event.key !== 'Tab') return

  const items = getFocusable()
  if (!items.length) {
    event.preventDefault()
    dialogRef.value?.focus()
    return
  }

  const first = items[0]
  const last = items[items.length - 1]
  const active = document.activeElement

  if (event.shiftKey && (active === first || !dialogRef.value.contains(active))) {
    event.preventDefault()
    last.focus()
    return
  }

  if (!event.shiftKey && (active === last || !dialogRef.value.contains(active))) {
    event.preventDefault()
    first.focus()
  }
}

watch(() => props.open, async (isOpen) => {
  if (isOpen) {
    previouslyFocused = document.activeElement
    await nextTick()
    cancelRef.value?.focus()
    return
  }
  await nextTick()
  restoreFocus()
})

onBeforeUnmount(() => {
  if (props.open) restoreFocus()
})
</script>
