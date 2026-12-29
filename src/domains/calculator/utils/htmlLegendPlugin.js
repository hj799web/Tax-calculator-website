import { locale } from '@/i18n'
import { formatCurrency, formatPercent } from '@/domains/calculator/utils/chartUtils.js'

const LEGEND_PATTERNS = [
  'solid',
  'diagonal',
  'dots',
  'horizontal',
  'vertical',
  'crosshatch',
]

function patternBackground(color, pattern) {
  if (pattern === 'diagonal') {
    return `repeating-linear-gradient(135deg, ${color} 0 3px, #F5F2EB 3px 6px)`
  }
  if (pattern === 'dots') {
    return `radial-gradient(${color} 1.5px, #F5F2EB 1.6px)`
  }
  if (pattern === 'horizontal') {
    return `repeating-linear-gradient(0deg, ${color} 0 3px, #F5F2EB 3px 6px)`
  }
  if (pattern === 'vertical') {
    return `repeating-linear-gradient(90deg, ${color} 0 3px, #F5F2EB 3px 6px)`
  }
  if (pattern === 'crosshatch') {
    return `repeating-linear-gradient(45deg, ${color} 0 2px, #F5F2EB 2px 5px), repeating-linear-gradient(-45deg, ${color} 0 2px, transparent 2px 5px)`
  }
  return color
}

export const htmlLegendPlugin = {
  id: 'htmlLegend',
  afterUpdate(chart, args, options) {
    const container = options.container?.value || document.getElementById(options.containerID)
    if (!container) return

    container.innerHTML = ''

    const { data } = chart
    if (!data || !data.datasets.length) return

    const dataset = data.datasets[0]
    const total = dataset.data.reduce((a, b) => a + b, 0)
    const language = locale.value === 'fr' ? 'fr' : 'en'

    data.labels.forEach((label, i) => {
      const value = dataset.data[i]
      const percentage = total ? (value / total) * 100 : 0
      const color = dataset.backgroundColor[i]
      const pattern = LEGEND_PATTERNS[i % LEGEND_PATTERNS.length]
      const formattedValue = formatCurrency(value)
      const formattedPercent = formatPercent(percentage)

      const legendItem = document.createElement('div')
      legendItem.className = 'fi-legend-item'
      legendItem.style.display = 'flex'
      legendItem.style.alignItems = 'flex-start'
      legendItem.style.gap = '8px'
      legendItem.style.marginBottom = '6px'
      legendItem.style.fontSize = '13px'
      legendItem.style.lineHeight = '1.4'
      legendItem.style.fontFamily = 'Inter, system-ui, sans-serif'
      legendItem.style.fontVariantNumeric = 'tabular-nums lining-nums'
      legendItem.lang = language === 'fr' ? 'fr-CA' : 'en-CA'

      const swatch = document.createElement('span')
      swatch.setAttribute('aria-hidden', 'true')
      swatch.style.flex = '0 0 14px'
      swatch.style.width = '14px'
      swatch.style.height = '14px'
      swatch.style.marginTop = '2px'
      swatch.style.border = '1px solid #102331'
      swatch.style.borderRadius = '2px'
      swatch.style.background = patternBackground(color, pattern)
      swatch.style.backgroundSize = pattern === 'dots' ? '6px 6px' : 'auto'

      const text = document.createElement('span')
      text.textContent = `${label}: ${formattedValue} (${formattedPercent})`

      legendItem.appendChild(swatch)
      legendItem.appendChild(text)
      container.appendChild(legendItem)
    })
  }
}
