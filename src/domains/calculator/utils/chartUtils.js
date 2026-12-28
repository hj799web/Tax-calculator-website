import { generateInstitutionalColors } from '@/design-system/chartPalette.js'

export const formatCurrency = (value) => {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value)
}

export const generateColors = (count) => generateInstitutionalColors(count) 