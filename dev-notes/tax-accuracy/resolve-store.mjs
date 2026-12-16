// Resolve Vue CLI's source alias and JSON imports when running the real Pinia
// stores under Node. No calculator, Pinia or i18n code is mocked.
import { readFile } from 'node:fs/promises';

const sourceRoot = new URL('../../src/', import.meta.url);

export function resolve(specifier, context, next) {
  if (specifier === '@/i18n') return next(new URL('i18n/index.js', sourceRoot).href, context);
  if (specifier.startsWith('@/')) return next(new URL(specifier.slice(2), sourceRoot).href, context);
  return next(specifier, context);
}

export async function load(url, context, next) {
  if (url.startsWith(sourceRoot.href) && url.endsWith('.json')) {
    const text = await readFile(new URL(url), 'utf8');
    return { format: 'module', source: `export default ${text}`, shortCircuit: true };
  }
  return next(url, context);
}
