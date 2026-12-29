<template>
  <header class="fi-header">
    <div class="fi-container fi-header__bar">
      <FiSectionLink
        class="fi-brand"
        section="fi-main"
      >
        <span
          class="fi-brand__mark"
          aria-hidden="true"
        >
          <span /><span /><span />
        </span>
        <span class="fi-brand__name">Fiscal Insights</span>
        <span class="fi-brand__mission">{{ copy.mission }}</span>
      </FiSectionLink>

      <nav
        class="fi-nav"
        :aria-label="copy.navLabel"
      >
        <FiSectionLink
          section="composition-home"
          aria-current="page"
        >
          {{ copy.home }}
        </FiSectionLink>
        <FiSectionLink section="composition-tax">
          {{ copy.tax }}
        </FiSectionLink>
        <FiSectionLink section="composition-budget">
          {{ copy.budget }}
        </FiSectionLink>
        <FiDropdown
          id="fi-learn"
          :label="copy.learn"
        >
          <FiSectionLink
            role="menuitem"
            section="icons"
          >
            {{ copy.campaign }}
          </FiSectionLink>
          <FiSectionLink
            role="menuitem"
            section="composition-evidence"
          >
            {{ copy.evidence }}
          </FiSectionLink>
        </FiDropdown>
        <FiDropdown
          id="fi-about"
          :label="copy.about"
        >
          <FiSectionLink
            role="menuitem"
            section="methodology"
          >
            {{ copy.methodology }}
          </FiSectionLink>
          <FiSectionLink
            role="menuitem"
            section="sources"
          >
            {{ copy.sources }}
          </FiSectionLink>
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
      <FiSectionLink section="composition-home">
        {{ copy.home }}
      </FiSectionLink>
      <FiSectionLink section="composition-tax">
        {{ copy.tax }}
      </FiSectionLink>
      <FiSectionLink section="composition-budget">
        {{ copy.budget }}
      </FiSectionLink>
      <FiSectionLink section="icons">
        {{ copy.learn }}
      </FiSectionLink>
      <FiSectionLink section="composition-evidence">
        {{ copy.evidence }}
      </FiSectionLink>
      <FiSectionLink section="methodology">
        {{ copy.about }}
      </FiSectionLink>
    </nav>
  </header>
</template>

<script setup>
import { ref } from 'vue'
import FiDropdown from './FiDropdown.vue'
import FiIcon from './FiIcon.vue'
import FiLanguageSelector from './FiLanguageSelector.vue'
import FiSectionLink from './FiSectionLink.vue'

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
