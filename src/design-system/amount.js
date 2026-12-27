export function isDisplayableAmount(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

export function amountSign(value) {
  if (!isDisplayableAmount(value)) return 'unavailable'
  if (value > 0) return 'positive'
  if (value < 0) return 'negative'
  return 'zero'
}

export function formatAmount(value, locale, unavailableLabel) {
  if (!isDisplayableAmount(value)) return unavailableLabel
  const abs = Math.abs(value)
  const number = new Intl.NumberFormat(locale === 'fr' ? 'fr-CA' : 'en-CA', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(abs)
  if (value > 0) return `+${number}`
  if (value < 0) return `−${number}`
  return number
}
