import { FEATURES } from '@/features.js';
import { isElectoralEvidenceEnabled } from '@/domains/electoral/access.js';

const PREVIEW_KEY = 'evidence-research-preview';

function readPreviewFlag() {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(PREVIEW_KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberResearchPreview(query = {}) {
  if (process.env.NODE_ENV === 'production') return;
  if (query.preview === 'research' || query.preview === '1') {
    try {
      sessionStorage.setItem(PREVIEW_KEY, '1');
    } catch {
      // Ignore storage failures; the query string still enables this visit.
    }
  }
}

export function isResearchPreview(query = {}) {
  if (process.env.NODE_ENV === 'production') return false;
  if (query.preview === 'research' || query.preview === '1') return true;
  return readPreviewFlag();
}

export function isEvidenceExplorerAvailable(query = {}) {
  return FEATURES.EVIDENCE_EXPLORER === true || isResearchPreview(query);
}

export function isEvidenceHubAvailable(query = {}) {
  return isEvidenceExplorerAvailable(query) || isElectoralEvidenceEnabled(query);
}

export function isInflationModeAvailable(query = {}) {
  return FEATURES.EVIDENCE_INFLATION === true || isResearchPreview(query);
}

export function isPopulationModeAvailable(query = {}) {
  return FEATURES.EVIDENCE_POPULATION === true || isResearchPreview(query);
}

export const EVIDENCE_COLLECTIONS = Object.freeze({
  historicalFinances: { id: 'historicalFinances', status: 'research-preview' },
  electoralCommitments: { id: 'electoralCommitments', status: 'research-preview' },
  publicOpinion: { id: 'publicOpinion', status: 'unavailable' },
});

export function isElectoralCollectionAvailable(query = {}) {
  return isElectoralEvidenceEnabled(query);
}

export function isPublicOpinionCollectionAvailable() {
  return false;
}
