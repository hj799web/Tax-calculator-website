export const MAX_CALCULATOR_AMOUNT = 1_000_000_000

const space = '[ \\u00a0\\u202f]'
const spacedInteger = `\\d{1,3}(?:${space}\\d{3})+`
const patterns = {
  en: new RegExp(`^(-?)((?:\\d{1,3}(?:,\\d{3})+|${spacedInteger}|\\d*))(?:(\\.)((?:\\d)*))?$`),
  fr: new RegExp(`^(-?)((?:${spacedInteger}|\\d*))(?:(,)((?:\\d)*))?$`),
}

export function monetaryAmountError(value) {
  if (value === undefined) return null
  if (typeof value !== 'number' || Number.isNaN(value)) return 'validNumber'
  if (value < 0) return 'minValue'
  if (value > MAX_CALCULATOR_AMOUNT) return 'maxBillion'
  return Number(value.toFixed(2)) === value ? null : 'maxDecimal'
}

// Use the active locale; never strip arbitrary characters or guess a foreign
// decimal separator. Native text entry/paste keeps the original edit visible.
export function parseMonetaryInput(raw, locale) {
  if (typeof raw !== 'string') return { error: 'validNumber' }
  const text = raw.trim()
  if (!text) return { value: undefined }
  const french = locale === 'fr'
  const amount = (french ? text.replace(/[ \u00a0\u202f]*\$$/, '') : text.replace(/^\$[ \u00a0\u202f]*/, ''))
  const match = patterns[french ? 'fr' : 'en'].exec(amount)
  if (!match) return { error: 'monetaryFormat' }
  const [, sign, integer, , fraction = ''] = match
  if (!integer && !fraction) return { error: 'monetaryFormat' }
  if (fraction.length > 2) return { error: 'maxDecimal' }
  const digits = integer.replace(/[, \u00a0\u202f]/g, '')
  const value = Number(`${sign}${digits || '0'}.${fraction}`)
  const error = monetaryAmountError(value)
  return error ? { error } : { value: value === 0 ? 0 : value }
}
