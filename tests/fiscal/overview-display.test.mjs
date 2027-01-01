import assert from 'node:assert/strict';
import {
  fiscalDifference, fiscalBalanceKind, formatFiscalAmount, formatFiscalChange, formatFiscalPercent,
} from '../../src/domains/budget/utils/overviewDisplay.js';

for (const value of [null, undefined, NaN, Infinity, -Infinity, '', '0', false]) {
  assert.equal(formatFiscalAmount(value, 'Unavailable'), 'Unavailable');
  assert.equal(formatFiscalAmount(value, 'Unavailable', true), 'Unavailable');
  assert.equal(formatFiscalChange(value, 'Unavailable'), 'Unavailable');
  assert.equal(formatFiscalPercent(value, 'Unavailable'), 'Unavailable');
  assert.equal(fiscalBalanceKind(value), 'unavailable');
  assert.equal(fiscalDifference(value, 0), null);
  assert.equal(fiscalDifference(0, value), null);
}
for (const value of [0, -0, 1e-10, -1e-10, 0.04, -0.04]) {
  assert.equal(formatFiscalAmount(value, 'Unavailable'), '$0.0B');
  assert.equal(formatFiscalChange(value, 'Unavailable'), '$0.0B');
  assert.equal(fiscalBalanceKind(value), 'balanced');
}
assert.equal(formatFiscalAmount(565.728, 'Unavailable'), '$565.7B');
assert.equal(formatFiscalAmount(-39.316, 'Unavailable', true), '$39.3B');
assert.equal(formatFiscalChange(-82.713, 'Unavailable'), '-$82.7B');
assert.equal(formatFiscalChange(39.316, 'Unavailable'), '+$39.3B');
assert.equal(fiscalDifference(0, 0), 0);
assert.equal(fiscalBalanceKind(0.1), 'surplus');
assert.equal(fiscalBalanceKind(-0.1), 'deficit');
assert.equal(formatFiscalPercent(0, 'Unavailable'), '0.0%');
assert.equal(formatFiscalPercent(40.2, 'Unavailable'), '40.2%');
