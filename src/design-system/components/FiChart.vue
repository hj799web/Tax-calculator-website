<template>
  <figure class="fi-chart">
    <figcaption class="fi-dashboard-title">
      {{ title }}
    </figcaption>
    <ul class="fi-legend">
      <li
        v-for="item in legend"
        :key="item.label"
      >
        <span
          class="fi-swatch"
          :class="item.swatch"
          aria-hidden="true"
        />
        <span>{{ item.label }}</span>
      </li>
    </ul>
    <canvas
      ref="canvasRef"
      role="img"
      :aria-label="ariaLabel"
    />
    <p class="fi-source">
      {{ source }}
    </p>
  </figure>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Chart from 'chart.js/auto'
import { applyFiChartTypography } from '@/assets/chartTypography.js'

applyFiChartTypography(Chart)

const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  ariaLabel: {
    type: String,
    required: true,
  },
  source: {
    type: String,
    required: true,
  },
  legend: {
    type: Array,
    required: true,
  },
  config: {
    type: Object,
    required: true,
  },
})

const canvasRef = ref(null)
let chart

function render() {
  if (!canvasRef.value) return
  if (chart) chart.destroy()
  chart = new Chart(canvasRef.value, props.config)
}

onMounted(render)
watch(() => props.config, render, { deep: true })
onBeforeUnmount(() => {
  if (chart) chart.destroy()
})
</script>
