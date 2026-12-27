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
        <a
          class="fi-link"
          href="#composition-tax"
        >{{ copy.tax }}</a>
        <a
          class="fi-link"
          href="#composition-budget"
        >{{ copy.budget }}</a>
      </div>
      <div class="fi-stack fi-stack--tight">
        <p class="fi-label">
          {{ copy.research }}
        </p>
        <a
          class="fi-link"
          href="#sources"
        >{{ copy.sources }}</a>
        <a
          class="fi-link"
          href="#methodology"
        >{{ copy.methodology }}</a>
      </div>
    </div>
  </footer>
</template>

<script setup>
defineProps({
  copy: {
    type: Object,
    required: true,
  },
})
</script>
