import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { isElectoralEvidenceEnabled } from '../access.js'

export function useElectoralEvidenceAccess() {
  const route = useRoute()
  return computed(() => isElectoralEvidenceEnabled(route.query))
}
