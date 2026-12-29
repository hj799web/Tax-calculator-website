import { generateInstitutionalColors } from '@/design-system/chartPalette.js'
import { locale } from '@/i18n'

const numberLocale = () => (locale.value === 'fr' ? 'fr-CA' : 'en-CA')

export const formatCurrency = (value) => {
  return new Intl.NumberFormat(numberLocale(), {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value)
}

export const formatPercent = (value, digits = 2) => {
  const amount = Number(value)
  const safe = Number.isFinite(amount) ? amount : 0
  return `${new Intl.NumberFormat(numberLocale(), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(safe)} %`
}

export const generateColors = (count) => generateInstitutionalColors(count) 