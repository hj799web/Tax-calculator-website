function sameSign(left, right) {
  return (left > 0 && right > 0) || (left < 0 && right < 0);
}

export function comparePeriods({ startYear, endYear, startValue, endValue, mode, kind }) {
  if (!Number.isInteger(startYear) || !Number.isInteger(endYear) || startYear >= endYear) {
    return {
      valid: false,
      reason: 'invalid-period',
      absoluteChange: null,
      percentChange: null,
      percentagePointChange: null,
    };
  }
  if (startValue === null || endValue === null || startValue === undefined || endValue === undefined) {
    return {
      valid: true,
      reason: 'missing-observation',
      absoluteChange: null,
      percentChange: null,
      percentagePointChange: null,
    };
  }

  const absoluteChange = endValue - startValue;
  const ratioMode = mode === 'pctGdp' || mode === 'shareOfTotal';
  let percentChange = null;
  if (!ratioMode && startValue !== 0 && endValue !== 0 && sameSign(startValue, endValue)) {
    percentChange = 100 * absoluteChange / Math.abs(startValue);
  }

  const signedOrZero = startValue === 0 || endValue === 0 || !sameSign(startValue, endValue);
  return {
    valid: true,
    reason: !ratioMode && signedOrZero ? 'signed-or-zero-observation' : null,
    absoluteChange,
    percentChange,
    percentagePointChange: ratioMode ? absoluteChange : null,
    kind,
    stockOrFlow: kind === 'stock' ? 'stock' : 'flow',
  };
}

export function isValidComparisonPeriod(startYear, endYear, availableYears) {
  return Number.isInteger(startYear)
    && Number.isInteger(endYear)
    && startYear < endYear
    && availableYears.includes(startYear)
    && availableYears.includes(endYear);
}
