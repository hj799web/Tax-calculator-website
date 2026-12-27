<template>
  <div
    class="fi-dropdown"
    @keydown.esc="close"
  >
    <button
      :id="buttonId"
      class="fi-nav__trigger"
      type="button"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="menuId"
      aria-haspopup="true"
      @click="toggle"
    >
      <span>{{ label }}</span>
      <FiIcon name="expansion" />
    </button>
    <div
      v-if="open"
      :id="menuId"
      class="fi-dropdown__menu"
      role="menu"
      :aria-labelledby="buttonId"
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import FiIcon from './FiIcon.vue'

const props = defineProps({
  label: {
    type: String,
    required: true,
  },
  id: {
    type: String,
    required: true,
  },
})

const open = ref(false)
const buttonId = `${props.id}-button`
const menuId = `${props.id}-menu`

function toggle() {
  open.value = !open.value
}

function close() {
  open.value = false
}

function onDocumentClick(event) {
  if (!event.target.closest(`#${buttonId}`) && !event.target.closest(`#${menuId}`)) {
    close()
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
})
</script>
