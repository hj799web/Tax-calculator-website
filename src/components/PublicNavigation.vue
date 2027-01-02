<template>
  <nav
    class="public-navigation fi-nav"
    :class="navClass"
    :aria-label="t('publicNav.label')"
  >
    <button
      v-if="compact"
      ref="menuButton"
      type="button"
      class="public-navigation__toggle"
      :aria-expanded="menuOpen ? 'true' : 'false'"
      aria-controls="public-navigation-menu"
      @click="toggleMenu"
    >
      {{ menuOpen ? t('publicNav.close') : t('publicNav.menu') }}
    </button>

    <div
      id="public-navigation-menu"
      class="public-navigation__menu"
      :hidden="compact && !menuOpen"
      @keydown="onMenuKeydown"
    >
      <router-link
        v-for="item in destinations"
        :key="item.id"
        :to="item.to"
        class="public-navigation__link nav-link fi-nav-link"
        :class="linkClass"
        :aria-current="item.current ? 'page' : undefined"
        @click="onDestinationClick"
      >
        {{ item.label }}
      </router-link>
      <router-link
        v-if="evidenceAvailable || electoralAvailable"
        :to="{ path: '/evidence', query: route.query.preview ? { preview: route.query.preview } : {} }"
        class="public-navigation__link nav-link fi-nav-link"
        :class="linkClass"
        :aria-current="route.path === '/evidence' ? 'page' : undefined"
        @click="onDestinationClick"
      >
        {{ t('home.nav.evidence') }}
      </router-link>
    </div>
  </nav>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/i18n'
import { isEvidenceExplorerAvailable } from '@/domains/evidence/access.js'
import { useElectoralEvidenceAccess } from '@/domains/electoral/composables/useElectoralEvidenceAccess.js'
import { installPublicHeadingFocus, requestPublicHeadingFocus } from '@/utils/publicHeadingFocus.js'

const props = defineProps({
  variant: {
    type: String,
    default: 'site',
  },
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const evidenceAvailable = computed(() => isEvidenceExplorerAvailable(route.query))
const electoralAvailable = useElectoralEvidenceAccess()

const compact = ref(false)
const menuOpen = ref(false)
const menuButton = ref(null)
let mediaQuery

const navClass = computed(() => (
  props.variant === 'calculator'
    ? 'calculator-nav main-navigation'
    : 'main-navigation'
))
const linkClass = computed(() => (
  props.variant === 'calculator' ? 'calculator-nav__link' : ''
))

const destinations = computed(() => {
  const calculatorActive = route.name === 'home'
  const simulatorActive = route.name === 'finance-minister-simulator' || route.name === 'shared-budget'
  return [
    {
      id: 'home',
      to: '/welcome',
      label: t('publicNav.home'),
      current: route.name === 'welcome',
    },
    {
      id: 'calculator',
      to: '/calculator',
      label: t('publicNav.calculator'),
      current: calculatorActive,
    },
    {
      id: 'simulator',
      to: '/simulator',
      label: t('publicNav.simulator'),
      current: simulatorActive,
    },
    {
      id: 'how',
      to: '/how-it-works',
      label: t('publicNav.how'),
      current: route.name === 'how-it-works',
    },
  ]
})

function syncCompact() {
  compact.value = Boolean(mediaQuery?.matches)
  if (!compact.value) menuOpen.value = false
}

function closeMenu({ restoreFocus = false } = {}) {
  if (!menuOpen.value) return
  menuOpen.value = false
  if (restoreFocus) menuButton.value?.focus()
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
  if (!menuOpen.value) menuButton.value?.focus()
}

function onDestinationClick() {
  requestPublicHeadingFocus()
  menuOpen.value = false
}

function onMenuKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeMenu({ restoreFocus: true })
  }
}

function onDocumentKeydown(event) {
  if (event.key === 'Escape' && menuOpen.value) {
    closeMenu({ restoreFocus: true })
  }
}

onMounted(() => {
  installPublicHeadingFocus(router)
  mediaQuery = window.matchMedia('(max-width: 767px)')
  syncCompact()
  mediaQuery.addEventListener('change', syncCompact)
  document.addEventListener('keydown', onDocumentKeydown)
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', syncCompact)
  document.removeEventListener('keydown', onDocumentKeydown)
})
</script>
