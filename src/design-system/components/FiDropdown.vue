<template>
  <div
    ref="rootRef"
    class="fi-dropdown"
    @keydown="onKeydown"
  >
    <button
      :id="buttonId"
      ref="buttonRef"
      class="fi-nav__trigger"
      type="button"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="menuId"
      aria-haspopup="menu"
      @click="toggle"
    >
      <span>{{ label }}</span>
      <FiIcon name="expansion" />
    </button>
    <div
      v-if="open"
      :id="menuId"
      ref="menuRef"
      class="fi-dropdown__menu"
      role="menu"
      :aria-labelledby="buttonId"
      @click="onMenuClick"
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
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
const rootRef = ref(null)
const buttonRef = ref(null)
const menuRef = ref(null)
const buttonId = `${props.id}-button`
const menuId = `${props.id}-menu`

function menuItems() {
  if (!menuRef.value) return []
  return [...menuRef.value.querySelectorAll('[role="menuitem"]')]
}

function focusItem(index) {
  const items = menuItems()
  if (!items.length) return
  const next = (index + items.length) % items.length
  items.forEach((item, itemIndex) => {
    item.tabIndex = itemIndex === next ? 0 : -1
  })
  items[next].focus()
}

async function openMenu(focusIndex = 0) {
  open.value = true
  await nextTick()
  const items = menuItems()
  if (!items.length) return
  const index = focusIndex < 0 ? items.length - 1 : Math.min(focusIndex, items.length - 1)
  items.forEach((item, itemIndex) => {
    item.tabIndex = itemIndex === index ? 0 : -1
  })
  items[index].focus()
}

function close({ restoreFocus = false } = {}) {
  open.value = false
  if (restoreFocus) buttonRef.value?.focus()
}

function toggle() {
  if (open.value) {
    close()
    return
  }
  openMenu(0)
}

function onMenuClick(event) {
  if (event.target.closest('[role="menuitem"]')) close()
}

function onKeydown(event) {
  const items = menuItems()
  const currentIndex = items.indexOf(document.activeElement)

  if (event.key === 'Escape') {
    if (!open.value) return
    event.preventDefault()
    event.stopPropagation()
    close({ restoreFocus: true })
    return
  }

  if (event.target === buttonRef.value) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      openMenu(0)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      openMenu(-1)
    }
    return
  }

  if (!open.value) return

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    focusItem(currentIndex + 1)
    return
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    focusItem(currentIndex - 1)
    return
  }
  if (event.key === 'Home') {
    event.preventDefault()
    focusItem(0)
    return
  }
  if (event.key === 'End') {
    event.preventDefault()
    focusItem(items.length - 1)
    return
  }
  if (event.key === 'Tab') {
    close()
  }
}

function onDocumentClick(event) {
  if (!rootRef.value?.contains(event.target)) close()
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
})
</script>
