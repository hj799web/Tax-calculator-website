export const FI_CHART_FONT_FAMILY = 'Inter, system-ui, sans-serif'

export function applyFiChartTypography(ChartJS) {
  if (!ChartJS?.defaults?.font) return

  ChartJS.defaults.font.family = FI_CHART_FONT_FAMILY
  ChartJS.defaults.font.weight = '400'
  ChartJS.defaults.font.size = 12

  if (ChartJS.defaults.plugins?.tooltip) {
    ChartJS.defaults.plugins.tooltip.titleFont = {
      ...(ChartJS.defaults.plugins.tooltip.titleFont || {}),
      family: FI_CHART_FONT_FAMILY,
      weight: '600',
    }
    ChartJS.defaults.plugins.tooltip.bodyFont = {
      ...(ChartJS.defaults.plugins.tooltip.bodyFont || {}),
      family: FI_CHART_FONT_FAMILY,
      weight: '400',
    }
  }

  if (ChartJS.defaults.plugins?.legend?.labels) {
    ChartJS.defaults.plugins.legend.labels.font = {
      ...(ChartJS.defaults.plugins.legend.labels.font || {}),
      family: FI_CHART_FONT_FAMILY,
      weight: '400',
    }
  }
}
