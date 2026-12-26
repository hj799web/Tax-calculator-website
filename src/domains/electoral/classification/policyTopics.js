export const POLICY_TOPICS = [
  'guaranteedIncome',
  'disabilityBenefit',
  'corporateCapitalTax',
  'canadaHealthTransfer',
  'seniorsBenefits',
  'resourceTax',
  'retirementSavings',
  'governmentOperations',
  'housingTax',
  'personalIncomeTax',
  'mentalHealth',
  'wealthTax',
  'capitalGains',
  'innovation',
  'defence',
  'corporateDeductions',
  'financialTransactionTax',
  'employmentTraining',
  'housing',
  'alcoholDuty',
  'infrastructure',
  'taxAdministration',
  'environment',
  'corporateIncomeTax',
  'digitalServicesTax',
  'governmentFinancing',
  'labour',
  'unclassified',
]

/**
 * Pending records have no extracted PBO topic. These labels are Fiscal Insights
 * research classifications for filtering only. They are not official PBO topics
 * and they do not imply that two proposals are equivalent.
 */
const PENDING_TOPIC_BY_ORDINAL = {
  1: 'guaranteedIncome',
  12: 'governmentOperations',
  13: 'seniorsBenefits',
  14: 'capitalGains',
  15: 'governmentOperations',
  16: 'personalIncomeTax',
  17: 'housingTax',
  18: 'housing',
  19: 'alcoholDuty',
  20: 'infrastructure',
  21: 'governmentOperations',
  24: 'personalIncomeTax',
  25: 'taxAdministration',
  26: 'personalIncomeTax',
  27: 'capitalGains',
  29: 'environment',
  30: 'corporateIncomeTax',
  32: 'corporateIncomeTax',
  33: 'corporateIncomeTax',
  34: 'seniorsBenefits',
  38: 'resourceTax',
  39: 'innovation',
  40: 'employmentTraining',
  41: 'seniorsBenefits',
  43: 'innovation',
  44: 'corporateIncomeTax',
  45: 'governmentFinancing',
  46: 'housingTax',
  48: 'personalIncomeTax',
  49: 'corporateIncomeTax',
  50: 'digitalServicesTax',
  51: 'corporateIncomeTax',
  58: 'governmentFinancing',
  59: 'labour',
  60: 'wealthTax',
}

export const SUGGESTED_COMPARISONS = [
  {
    id: 'pit-reductions',
    leftId: 'EL-45-1024567-P',
    rightId: 'EL-45-1027764-P',
  },
  {
    id: 'housing-gst',
    leftId: 'EL-45-1034656-P',
    rightId: 'EL-45-1025502-P',
  },
  {
    id: 'disability-benefit',
    leftId: 'EL-45-1078708-P',
    rightId: 'EL-45-1020069-P',
  },
  {
    id: 'oil-gas-deductions',
    leftId: 'EL-45-1062394-P',
    rightId: 'EL-45-1029127-P',
  },
]

export function classifyProposal(record) {
  if (record?.costing?.topic) {
    return {
      topic: record.costing.topic,
      classificationSource: 'costing-topic',
    }
  }
  const topic = PENDING_TOPIC_BY_ORDINAL[record?.indexOrdinal] || 'unclassified'
  return {
    topic,
    classificationSource: 'label-classification',
  }
}
