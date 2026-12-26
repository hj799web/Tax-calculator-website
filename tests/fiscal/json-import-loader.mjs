import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export async function load(url, context, nextLoad) {
  if (url.endsWith('.json')) {
    return {
      format: 'json',
      shortCircuit: true,
      source: readFileSync(fileURLToPath(url), 'utf8'),
    };
  }
  return nextLoad(url, context);
}
