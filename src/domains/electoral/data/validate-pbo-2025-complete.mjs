import { readFileSync } from 'node:fs'
import { validateExpandedCatalog } from '../schema/validateCatalog.js'

const catalog = JSON.parse(readFileSync(new URL('./pbo-2025-catalog-complete-research.json', import.meta.url), 'utf8'))
const result = validateExpandedCatalog(catalog)
if (!result.ok) {
  console.error(result.errors.join('\n'))
  process.exit(1)
}
console.log(`${result.checks} PBO consolidated research consistency checks passed`)
console.log(JSON.stringify(result.counts))
