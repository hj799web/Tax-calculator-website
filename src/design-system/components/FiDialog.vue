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
      :aria-labelledby="titleId"
      :aria-describedby="bodyId"
      @keydown.esc="onCancel"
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
import { nextTick, ref, watch } from 'vue'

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

function onCancel() {
  emit('cancel')
}

watch(() => props.open, async (isOpen) => {
  if (isOpen) {
    await nextTick()
    cancelRef.value?.focus()
  }
})
</script>
