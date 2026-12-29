import {
  FISCAL_YEAR_ENDS,
  SERIES,
  SERIES_BY_ID,
} from '../catalog/seriesCatalog.js';

function yearMap(rows) {
  return new Map(rows.map(row => [row.fiscalYearEnd, row]));
}

function readNominal(seriesId, historyRow, categoryRow, transferRow) {
  switch (seriesId) {
    case 'headline.revenue':
    case 'revenue.totalRevenue':
      return historyRow.revenue;
    case 'headline.expenditure':
    case 'expense.totalExpense':
      return historyRow.totalExpenseDerived;
    case 'headline.signedBalance':
      return historyRow.signedBalance;
    case 'headline.closingAccumulatedDeficit':
      return historyRow.closingAccumulatedDeficit;
    case 'headline.publicDebtCharges':
    case 'expense.publicDebtCharges':
      return historyRow.publicDebtCharges;
    case 'revenue.totalTaxRevenue':
      return categoryRow.revenue.totalTaxRevenue;
    case 'revenue.personalIncomeTax':
      return categoryRow.revenue.personalIncomeTax;
    case 'revenue.corporateIncomeTax':
      return categoryRow.revenue.corporateIncomeTax;
    case 'revenue.nonResidentIncomeTax':
      return categoryRow.revenue.nonResidentIncomeTax;
    case 'revenue.otherTaxesAndDuties':
      return categoryRow.revenue.otherTaxesAndDuties;
    case 'revenue.gst':
      return categoryRow.otherTaxes.gst;
    case 'revenue.historicalSalesTax':
      return categoryRow.otherTaxes.historicalSalesTax;
    case 'revenue.customsDuties':
      return categoryRow.otherTaxes.customsDuties;
    case 'revenue.energyTaxes':
      return categoryRow.otherTaxes.energyTaxes;
    case 'revenue.otherExciseTaxes':
      return categoryRow.otherTaxes.otherExciseTaxes;
    case 'revenue.eiPremiums':
      return categoryRow.revenue.eiPremiums;
    case 'revenue.pollutionPricingProceeds':
      return categoryRow.revenue.pollutionPricingProceeds;
    case 'revenue.otherRevenue':
      return categoryRow.revenue.otherRevenue;
    case 'expense.totalProgramExpenses':
      return categoryRow.expense.totalProgramExpenses;
    case 'expense.majorTransfersToPersons':
      return categoryRow.expense.majorTransfersToPersons;
    case 'expense.majorTransfersToGovernments':
      return categoryRow.expense.majorTransfersToGovernments;
    case 'expense.pollutionPricingReturned':
      return categoryRow.expense.pollutionPricingReturned;
    case 'expense.directProgramExpenses':
      return categoryRow.expense.directProgramExpenses;
    case 'expense.netActuarialLosses':
      return categoryRow.expense.netActuarialLosses;
    case 'transfer.persons.oldAgeSecurity':
      return transferRow.persons.oldAgeSecurity;
    case 'transfer.persons.familyAllowanceChildrensBenefits':
      return transferRow.persons.familyAllowanceChildrensBenefits;
    case 'transfer.persons.employmentInsuranceAndSupport':
      return transferRow.persons.employmentInsuranceAndSupport;
    case 'transfer.persons.covidWorkerSupport':
      return transferRow.persons.covidWorkerSupport;
    case 'transfer.persons.heatingRelief':
      return transferRow.persons.heatingRelief;
    case 'transfer.governments.healthAndSocialTransfers':
      return transferRow.governments.healthAndSocialTransfers;
    case 'transfer.governments.fiscalArrangements':
      return transferRow.governments.fiscalArrangements;
    case 'transfer.governments.insuranceMedicalCare':
      return transferRow.governments.insuranceMedicalCare;
    case 'transfer.governments.educationSupport':
      return transferRow.governments.educationSupport;
    case 'transfer.governments.canadaAssistancePlan':
      return transferRow.governments.canadaAssistancePlan;
    case 'transfer.governments.earlyLearningChildCareTransfers':
      return transferRow.governments.earlyLearningChildCareTransfers;
    case 'transfer.governments.otherIntergovernmentalTransfers':
      return transferRow.governments.otherIntergovernmentalTransfers;
    case 'transfer.governments.quebecAbatement':
      return transferRow.governments.quebecAbatement;
    default:
      throw new Error(`Unknown series ${seriesId}`);
  }
}

function readPublishedGdp(seriesId, historyRow, indicatorRow) {
  const series = SERIES_BY_ID[seriesId];
  if (!series?.gdpKey) return null;
  switch (series.gdpKey) {
    case 'headline.revenue':
      return historyRow.revenuePctGdp;
    case 'headline.expenditure':
      return indicatorRow.publishedExpensePctGdp.totalExpense;
    case 'headline.signedBalance':
      return historyRow.balancePctGdp;
    case 'headline.closingAccumulatedDeficit':
      return historyRow.debtPctGdp;
    default: {
      const [, key] = series.gdpKey.split('.');
      if (series.gdpKey.startsWith('revenue.')) return indicatorRow.publishedRevenuePctGdp[key] ?? null;
      if (series.gdpKey.startsWith('expense.')) return indicatorRow.publishedExpensePctGdp[key] ?? null;
      return null;
    }
  }
}

export function buildHistoricalIndex({ history, categories, transfers, indicators }) {
  if (![history.years, categories.years, transfers.years, indicators.years].every(rows => rows.length === 43)) {
    throw new Error('Historical datasets must cover 43 fiscal years');
  }

  const historyByYear = yearMap(history.years);
  const categoryByYear = yearMap(categories.years);
  const transferByYear = yearMap(transfers.years);
  const indicatorByYear = yearMap(indicators.years);

  const years = FISCAL_YEAR_ENDS.map((fiscalYearEnd, index) => {
    const historyRow = historyByYear.get(fiscalYearEnd);
    const categoryRow = categoryByYear.get(fiscalYearEnd);
    const transferRow = transferByYear.get(fiscalYearEnd);
    const indicatorRow = indicatorByYear.get(fiscalYearEnd);
    if (!historyRow || !categoryRow || !transferRow || !indicatorRow) {
      throw new Error(`Missing joined year ${fiscalYearEnd}`);
    }
    if (history.years[index].fiscalYearEnd !== fiscalYearEnd) {
      throw new Error(`Year alignment failed for ${fiscalYearEnd}`);
    }

    const values = {};
    for (const item of SERIES) {
      values[item.id] = {
        nominalMillions: readNominal(item.id, historyRow, categoryRow, transferRow),
        publishedPctGdp: readPublishedGdp(item.id, historyRow, indicatorRow),
      };
    }

    return {
      fiscalYearEnd,
      calendarYear: indicatorRow.calendarYear,
      calendarAnnualCpi: indicatorRow.calendarAnnualCpi,
      july1Population: indicatorRow.july1Population,
      october1Population: indicatorRow.october1Population,
      totalRevenue: historyRow.revenue,
      totalExpense: historyRow.totalExpenseDerived,
      values,
    };
  });

  return {
    years,
    byYear: new Map(years.map(year => [year.fiscalYearEnd, year])),
    sources: {
      history: history.source,
      categories: {
        vintage: categories.sourceVintage,
        sources: categories.sources,
        notes: categories.notes,
        status: categories.status,
      },
      transfers: transfers.source,
      indicators: indicators.sources,
      priceReference: indicators.priceReference,
    },
    notes: {
      history: history.notes,
      categories: categories.notes,
      transfers: transfers.notes,
      indicators: indicators.notes,
    },
    status: {
      history: history.status,
      categories: categories.status,
      transfers: transfers.status,
      indicators: indicators.status,
    },
  };
}

export function correspondingTotal(yearRecord, series) {
  if (series.correspondingTotal === 'revenue') return yearRecord.totalRevenue;
  if (series.correspondingTotal === 'expense') return yearRecord.totalExpense;
  return null;
}
