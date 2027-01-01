// Presentation only: values are CAD billions, rounded to one decimal.
export function fiscalDifference(simulated, reference) {
  return Number.isFinite(simulated) && Number.isFinite(reference) ? simulated - reference : null;
}
export function formatFiscalAmount(value, unavailable, absolute = false) {
  if (!Number.isFinite(value)) return unavailable;
  const amount = absolute ? Math.abs(value) : value;
  return Number(amount.toFixed(1)) === 0 ? '$0.0B' : `$${amount.toFixed(1)}B`;
}
export function fiscalBalanceKind(value) {
  if (!Number.isFinite(value)) return 'unavailable';
  if (Number(value.toFixed(1)) === 0) return 'balanced';
  return value > 0 ? 'surplus' : 'deficit';
}
export function formatFiscalChange(value, unavailable) {
  if (!Number.isFinite(value)) return unavailable;
  if (Number(value.toFixed(1)) === 0) return '$0.0B';
  return `${value > 0 ? '+' : '-'}${formatFiscalAmount(value, unavailable, true)}`;
}
export function formatFiscalPercent(value, unavailable) {
  return Number.isFinite(value) ? `${value.toFixed(1)}%` : unavailable;
}
