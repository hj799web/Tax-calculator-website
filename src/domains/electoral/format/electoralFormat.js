export function localeTag(locale) {
  return locale === 'fr' ? 'fr-CA' : 'en-CA'
}

export function formatSignedMillions(value, locale = 'en') {
  if (value === null || value === undefined || typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }
  const formatted = new Intl.NumberFormat(localeTag(locale), {
    maximumFractionDigits: 0,
    signDisplay: 'exceptZero',
  }).format(value)
  return formatted
}

export function formatPlainNumber(value, locale = 'en') {
  if (value === null || value === undefined || typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }
  return new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 0 }).format(value)
}

export function formatDate(isoDate, locale = 'en') {
  if (!isoDate) return null
  const date = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat(localeTag(locale), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}
