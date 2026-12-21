const official = require('../fiscal/official-reference-2026-11-06.json');

const SCHEMA = { v: '2', vintage: official.sourceVintage };

function billions(millions) {
  return millions / 1000;
}

function display(millions) {
  return `$${billions(millions).toFixed(1)}B`;
}

function yearRecord(year) {
  const record = official.years.find(entry => entry.year === year);
  if (!record) throw new Error(`Missing official fiscal year ${year}`);
  return record;
}

function snapshot(year = 2026) {
  const record = yearRecord(year);
  return {
    year,
    label: record.fiscalYear,
    revenue: display(record.totalRevenue),
    spending: display(record.totalExpense),
    deficit: display(-record.budgetBalance),
    debtCharges: display(record.expense.publicDebtCharges),
    closingDebt: display(record.closingFederalDebt),
    revenueBillions: billions(record.totalRevenue),
    spendingBillions: billions(record.totalExpense),
    deficitBillions: billions(-record.budgetBalance),
    pitBillions: billions(record.revenue.personalIncomeTax),
    oasBillions: billions(record.expense.oldAgeSecurity),
    healthBillions: billions(record.expense.healthAndSocialTransfers),
    record,
  };
}

function shareQuery(params = {}) {
  return new URLSearchParams({ ...SCHEMA, ...params }).toString();
}

module.exports = { actuals: official, official, snapshot, display, billions, yearRecord, shareQuery, SCHEMA };
