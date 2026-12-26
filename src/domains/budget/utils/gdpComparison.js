export function historicalGdpComparison(actualYears, statcanYears) {
  return actualYears.map(year => {
    const calendarYear = year.year - 1;
    const gdp = statcanYears.find(entry => entry.calendarYear === calendarYear);
    if (!gdp || !Number.isFinite(gdp.nominalGdpMillions) || gdp.nominalGdpMillions <= 0) {
      throw new Error(`Missing revised GDP for ${calendarYear}`);
    }
    if (!Number.isFinite(year.closingFederalDebt) || !Number.isFinite(year.publishedClosingDebtToGdpPercent)) {
      throw new Error(`Missing official debt figures for ${year.year}`);
    }
    const recomputedDebtToGdpPercent = (year.closingFederalDebt / gdp.nominalGdpMillions) * 100;
    return {
      fiscalYearEnd: year.year,
      fiscalYear: year.fiscalYear,
      calendarYear,
      closingFederalDebtMillions: year.closingFederalDebt,
      revisedNominalGdpMillions: gdp.nominalGdpMillions,
      publishedDebtToGdpPercent: year.publishedClosingDebtToGdpPercent,
      recomputedDebtToGdpPercent,
    };
  });
}
