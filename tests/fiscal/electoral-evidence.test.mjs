import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const result = spawnSync(process.execPath, [
  '--import',
  './tests/fiscal/register-json.mjs',
  'tests/electoral/electoral-evidence.test.mjs',
], { cwd: root, encoding: 'utf8' });

assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
