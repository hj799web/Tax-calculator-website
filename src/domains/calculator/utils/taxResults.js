// The same components and gross-cash denominator are used in results, chart and PDF.
export function createTaxResultRows(amounts, isQuebec) {
  const row = (key, amount, color) => ({
    key,
    amount,
    color,
    share: amounts.grossCashPerPeriod > 0 ? amount / amounts.grossCashPerPeriod : 0,
  })

  return [
    row('grossCash', amounts.grossCashPerPeriod),
    row('federalTax', amounts.netFederalTaxPerPeriod, '#FF6384'),
    row('provincialTax', amounts.netProvincialTaxPerPeriod, '#36A2EB'),
    row('incomeTax', amounts.incomeTaxPerPeriod),
    row(isQuebec ? 'qppContribution' : 'cppContribution', amounts.pensionPlanContributionPerPeriod, '#FFCE56'),
    row('eiPremium', amounts.eiPremiumPerPeriod, '#4BC0C0'),
    ...(isQuebec ? [row('qpipContribution', amounts.qpipContributionPerPeriod, '#F28C38')] : []),
    ...(isQuebec && amounts.healthServicesFundContributionPerPeriod > 0
      ? [row('healthServicesFundContribution', amounts.healthServicesFundContributionPerPeriod, '#8D6E63')]
      : []),
    row('totalContributions', amounts.totalContributionsPerPeriod),
    row('totalDeductions', amounts.totalTaxPerPeriod),
    row('takeHome', amounts.netIncomeAfterCreditsPerPeriod, '#9966FF'),
  ]
}

export function createTaxResultFormatters(language) {
  const locale = language === 'fr' ? 'fr-CA' : 'en-CA'
  return {
    currency: new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD' }).format,
    percent: new Intl.NumberFormat(locale, {
      style: 'percent',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format,
  }
}
