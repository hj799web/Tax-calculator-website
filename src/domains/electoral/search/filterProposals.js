export function filterProposals(records, filters = {}) {
  const keyword = String(filters.keyword || '').trim().toLowerCase()
  const party = filters.party || ''
  const topic = filters.topic || ''
  const status = filters.status || ''
  const financial = filters.financial || ''

  return records.filter((record) => {
    if (party && record.party !== party) return false
    if (topic && record.topic !== topic) return false
    if (status && record.implementationStatusUi !== status) return false
    if (financial === 'available' && !record.costing) return false
    if (financial === 'pending' && record.costing) return false
    if (!keyword) return true
    const haystack = [
      record.label,
      record.labelFr,
      record.sourceId,
      record.party,
      record.topic,
      record.costing?.policy,
      record.costing?.policyFr,
      record.implementationStatus,
      record.implementationStatusUi,
    ].filter(Boolean).join(' ').toLowerCase()
    return haystack.includes(keyword)
  })
}

export function uniqueParties(records) {
  return [...new Set(records.map((record) => record.party))].sort()
}

export function uniqueTopics(records) {
  return [...new Set(records.map((record) => record.topic))].sort()
}
