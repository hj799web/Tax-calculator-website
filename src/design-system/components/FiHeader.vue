<template>
  <header class="fi-header">
    <div class="fi-container fi-header__bar">
      <a
        class="fi-brand"
        href="#fi-main"
      >
        <span
          class="fi-brand__mark"
          aria-hidden="true"
        >
          <span /><span /><span />
        </span>
        <span class="fi-brand__name">Fiscal Insights</span>
        <span class="fi-brand__mission">{{ copy.mission }}</span>
      </a>

      <nav
        class="fi-nav"
        :aria-label="copy.navLabel"
      >
        <a
          href="#composition-home"
          aria-current="page"
        >{{ copy.home }}</a>
        <a href="#composition-tax">{{ copy.tax }}</a>
        <a href="#composition-budget">{{ copy.budget }}</a>
        <FiDropdown
          id="fi-learn"
          :label="copy.learn"
        >
          <a
            role="menuitem"
            href="#icons"
          >{{ copy.campaign }}</a>
          <a
            role="menuitem"
            href="#composition-evidence"
          >{{ copy.evidence }}</a>
        </FiDropdown>
        <FiDropdown
          id="fi-about"
          :label="copy.about"
        >
          <a
            role="menuitem"
            href="#methodology"
          >{{ copy.methodology }}</a>
          <a
            role="menuitem"
            href="#sources"
          >{{ copy.sources }}</a>
        </FiDropdown>
      </nav>

      <div class="fi-cluster">
        <FiLanguageSelector
          :model-value="locale"
          :label="copy.language"
          @update:model-value="$emit('update:locale', $event)"
        />
        <button
          class="fi-button fi-button--ghost fi-menu-toggle"
          type="button"
          :aria-expanded="mobileOpen ? 'true' : 'false'"
          aria-controls="fi-mobile-nav"
          :aria-label="mobileOpen ? copy.closeMenu : copy.openMenu"
          @click="mobileOpen = !mobileOpen"
        >
          <FiIcon :name="mobileOpen ? 'close' : 'navigation'" />
        </button>
      </div>
    </div>

    <nav
      v-if="mobileOpen"
      id="fi-mobile-nav"
      class="fi-container fi-mobile-nav"
      :aria-label="copy.mobileNavLabel"
    >
      <a href="#composition-home">{{ copy.home }}</a>
      <a href="#composition-tax">{{ copy.tax }}</a>
      <a href="#composition-budget">{{ copy.budget }}</a>
      <a href="#icons">{{ copy.learn }}</a>
      <a href="#composition-evidence">{{ copy.evidence }}</a>
      <a href="#methodology">{{ copy.about }}</a>
    </nav>
  </header>
</template>

<script setup>
import { ref } from 'vue'
import FiDropdown from './FiDropdown.vue'
import FiIcon from './FiIcon.vue'
import FiLanguageSelector from './FiLanguageSelector.vue'

defineProps({
  locale: {
    type: String,
    required: true,
  },
  copy: {
    type: Object,
    required: true,
  },
})

defineEmits(['update:locale'])

const mobileOpen = ref(false)
</script>
