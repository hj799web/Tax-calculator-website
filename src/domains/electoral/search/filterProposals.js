import { localizedResearch } from '../localization/researchSummaries.js'

export function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
}

export function filterProposals(records, filters = {}) {
  const keyword = normalizeSearchText(filters.keyword).trim()
  const party = filters.party || ''
  const topic = filters.topic || ''
  const status = filters.status || ''
  const financial = filters.financial || ''
  const locale = filters.locale || 'en'

  return records.filter((record) => {
    if (party && record.party !== party) return false
    if (topic && record.topic !== topic) return false
    if (status && record.implementationStatusUi !== status) return false
    if (financial === 'available' && !record.costing) return false
    if (financial === 'pending' && record.costing) return false
    if (!keyword) return true

    const english = localizedResearch(record, 'en')
    const localized = localizedResearch(record, locale)
    const haystack = normalizeSearchText([
      record.label,
      english.label,
      english.policy,
      localized.label,
      localized.policy,
      record.sourceId,
      record.party,
      record.topic,
      record.costing?.policy,
      record.implementationStatus,
      record.implementationStatusUi,
    ].filter(Boolean).join(' '))
    return haystack.includes(keyword)
  })
}

export function uniqueParties(records) {
  return [...new Set(records.map((record) => record.party))].sort()
}

export function uniqueTopics(records) {
  return [...new Set(records.map((record) => record.topic))].sort()
}
