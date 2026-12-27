<template>
  <footer class="fi-footer">
    <div class="fi-container fi-footer__grid">
      <div class="fi-stack fi-stack--tight">
        <p class="fi-brand__name">
          Fiscal Insights
        </p>
        <p class="fi-research-copy">
          {{ copy.positioning }}
        </p>
        <p class="fi-footnote">
          {{ copy.independence }}
        </p>
      </div>
      <div class="fi-stack fi-stack--tight">
        <p class="fi-label">
          {{ copy.tools }}
        </p>
        <FiSectionLink
          class="fi-link"
          section="composition-tax"
        >
          {{ copy.tax }}
        </FiSectionLink>
        <FiSectionLink
          class="fi-link"
          section="composition-budget"
        >
          {{ copy.budget }}
        </FiSectionLink>
      </div>
      <div class="fi-stack fi-stack--tight">
        <p class="fi-label">
          {{ copy.research }}
        </p>
        <FiSectionLink
          class="fi-link"
          section="sources"
        >
          {{ copy.sources }}
        </FiSectionLink>
        <FiSectionLink
          class="fi-link"
          section="methodology"
        >
          {{ copy.methodology }}
        </FiSectionLink>
      </div>
    </div>
  </footer>
</template>

<script setup>
import FiSectionLink from './FiSectionLink.vue'

defineProps({
  copy: {
    type: Object,
    required: true,
  },
})
</script>
