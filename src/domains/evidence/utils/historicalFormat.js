export function localeTag(locale) {
  return locale === 'fr' ? 'fr-CA' : 'en-CA';
}

export function formatMissing(locale) {
  return locale === 'fr' ? 'Non déclaré' : 'Not reported';
}

export function formatFiscalYear(fiscalYearEnd, locale) {
  const start = fiscalYearEnd - 1;
  const end = String(fiscalYearEnd).slice(-2);
  return locale === 'fr' ? `${start}-${end}` : `${start}–${end}`;
}

export function formatMeasuredValue(value, mode, locale) {
  if (value === null || value === undefined) return formatMissing(locale);
  const tag = localeTag(locale);
  if (mode === 'pctGdp' || mode === 'shareOfTotal') {
    return `${new Intl.NumberFormat(tag, { maximumFractionDigits: 2, minimumFractionDigits: 1 }).format(value)}%`;
  }
  if (mode === 'nominalPerResident' || mode === 'constant2025PerResident') {
    return new Intl.NumberFormat(tag, {
      style: 'currency',
      currency: 'CAD',
      maximumFractionDigits: 0,
    }).format(value);
  }
  const billions = value / 1000;
  return new Intl.NumberFormat(tag, {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 3,
    minimumFractionDigits: 3,
  }).format(billions) + (locale === 'fr' ? ' G$' : 'B');
}

export function formatChange(value, mode, locale, kind) {
  if (value === null || value === undefined) return formatMissing(locale);
  const tag = localeTag(locale);
  if (kind === 'percent') {
    return `${new Intl.NumberFormat(tag, { maximumFractionDigits: 1, signDisplay: 'exceptZero' }).format(value)}%`;
  }
  if (kind === 'percentage-point' || mode === 'pctGdp' || mode === 'shareOfTotal') {
    return `${new Intl.NumberFormat(tag, { maximumFractionDigits: 2, signDisplay: 'exceptZero' }).format(value)} pp`;
  }
  return formatMeasuredValue(value, mode, locale);
}
