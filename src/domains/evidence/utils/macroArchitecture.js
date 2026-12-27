const FISCAL_MONTHS = Object.freeze([
  '04', '05', '06', '07', '08', '09', '10', '11', '12', '01', '02', '03',
]);

function monthKey(fiscalYearEnd, month) {
  const year = Number(month) >= 4 ? fiscalYearEnd - 1 : fiscalYearEnd;
  return `${year}-${month}`;
}

export function aprilMarchAverageCpi(monthlyCpi, fiscalYearEnd) {
  const byMonth = new Map((monthlyCpi || []).map(item => [item.month, item.value]));
  const values = FISCAL_MONTHS.map(month => byMonth.get(monthKey(fiscalYearEnd, month)));
  if (values.some(value => typeof value !== 'number' || !Number.isFinite(value))) {
    return null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function buildMacroArchitecture({ indicators, octoberPopulationResearch }) {
  const monthlyCpi = indicators.monthlyCpi || [];
  const octoberByYear = new Map(
    (octoberPopulationResearch?.years || []).map(row => [row.fiscalYearEnd, row]),
  );

  const years = indicators.years.map((row) => {
    const researchOctober = octoberByYear.get(row.fiscalYearEnd) || null;
    return Object.freeze({
      fiscalYearEnd: row.fiscalYearEnd,
      calendarYear: row.calendarYear,
      calendarAnnualCpi: row.calendarAnnualCpi ?? null,
      aprilMarchAverageCpi: aprilMarchAverageCpi(monthlyCpi, row.fiscalYearEnd),
      july1Population: row.july1Population ?? null,
      october1PopulationPublished: row.october1Population ?? null,
      october1PopulationResearch: researchOctober?.population ?? null,
      october1PopulationResearchDate: researchOctober?.referenceDate ?? null,
      fiscalNominalGdpMillions: row.fiscalNominalGdpMillions ?? null,
      fiscalRealGdpMillions: row.fiscalRealGdpMillions ?? null,
      unemploymentRate: row.unemploymentRate ?? null,
    });
  });

  return Object.freeze({
    status: 'research architecture; missing observations stay null',
    displayedInflationMeasure: 'calendarAnnualCpi',
    displayedPopulationMeasure: 'july1Population',
    octoberPopulationStatus: octoberPopulationResearch?.status || 'unavailable',
    notes: Object.freeze([
      'Calendar-year CPI remains the displayed inflation proxy and is not an April-March fiscal-year average.',
      'July 1 population remains the displayed calendar-year population measure.',
      'October 1 population is retained as a separate fiscal-midpoint research series and is not spliced with July population.',
      'April-March CPI is averaged only when all twelve published monthly observations are present.',
      'Fiscal-year nominal GDP, real GDP and calendar-year unemployment stay null until official observations are acquired.',
      'GDP is not reverse-engineered from rounded published fiscal ratios.',
    ]),
    years: Object.freeze(years),
    byYear: new Map(years.map(year => [year.fiscalYearEnd, year])),
  });
}

export function assertSeparatePopulationSeries(architecture) {
  return architecture.years.every(year => (
    Object.prototype.hasOwnProperty.call(year, 'july1Population')
    && Object.prototype.hasOwnProperty.call(year, 'october1PopulationResearch')
    && year.july1Population !== undefined
    && year.october1PopulationResearch !== undefined
  ));
}
