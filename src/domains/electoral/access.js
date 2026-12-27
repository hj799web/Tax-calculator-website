import { FEATURES } from '../../features.js'

/**
 * Public flag stays off. Development and local Playwright may enable review
 * with ?preview=electoral (or ?preview=research). Production ignores preview.
 */
export function isElectoralEvidenceEnabled(query = {}) {
  if (FEATURES.ELECTORAL_EVIDENCE_EXPLORER === true) return true
  const development = process.env.NODE_ENV !== 'production'
  const preview = query && query.preview
  return development && (preview === 'electoral' || preview === 'research')
}
