import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import { createPinia, setActivePinia } from 'pinia';

register('./resolve-store.mjs', import.meta.url);
const { useCalculatorStore } = await import('../../src/domains/calculator/store/calculator.js');
const { useYearStore } = await import('../../src/domains/calculator/store/year.js');

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: () => null, setItem: () => {} },
});

function quebecClaim() {
  setActivePinia(createPinia());
  useYearStore().setSelectedTaxYear('2025');
  const calculator = useCalculatorStore();
  calculator.setSelectedRegion('Quebec');
  calculator.setIncome(80000);
  calculator.setMedicalExpenses(5000);
  return calculator;
}

test('Québec store never assumes a missing spouse earned zero and never changes federal tax', () => {
  const tax = quebecClaim();
  tax.setMaritalStatus('Married or Common-Law');
  const federal = tax.federalReturn;

  assert.equal(tax.quebecMedicalSpouseStatus, 'spouse');
  assert.equal(tax.regionalReturn.medicalCredit, 0);
  assert.equal(tax.regionalReturn.base, 9472.57);
  tax.setQuebecSpouseNetIncome(0);
  assert.equal(tax.quebecSpouseNetIncome, 0);
  assert.equal(tax.regionalReturn.medicalThreshold, 2326.62);
  assert.equal(tax.regionalReturn.medicalCredit, 534.68);
  assert.equal(tax.regionalReturn.base, 8937.89);
  tax.setMonetaryInput('quebecSpouseNetIncome', '50 000,00', 'fr');
  assert.equal(tax.regionalReturn.medicalThreshold, 3826.62);
  assert.equal(tax.regionalReturn.medicalCredit, 234.68);
  assert.equal(tax.regionalReturn.base, 9237.89);
  assert.deepEqual(tax.federalReturn, federal);
  tax.setQuebecSpouseNetIncome(undefined);
  assert.equal(tax.quebecSpouseNetIncome, undefined);
  assert.equal(tax.regionalReturn.medicalCredit, 0);
  assert.equal(tax.regionalReturn.base, 9472.57);
});

test('Québec store requires separate confirmation for separated, widowed and unselected status', () => {
  const tax = quebecClaim();
  tax.setQuebecSpouseNetIncome(10000);
  assert.equal(tax.quebecMedicalSpouseStatus, 'unknown');
  assert.equal(tax.regionalReturn.medicalCredit, 0);

  for (const status of ['Separated', 'Widowed']) {
    tax.setMaritalStatus(status);
    assert.equal(tax.needsQuebecMedicalSpouseConfirmation, true);
    assert.equal(tax.quebecHadSpouse, undefined);
    assert.equal(tax.regionalReturn.medicalCredit, 0);
    tax.setQuebecHadSpouse(true);
    assert.equal(tax.regionalReturn.medicalCredit, 474.68);
    tax.setQuebecHadSpouse(false);
    assert.equal(tax.regionalReturn.medicalCredit, 534.68);
  }
  for (const status of ['Single', 'Divorced']) {
    tax.setMaritalStatus(status);
    assert.equal(tax.needsQuebecMedicalSpouseConfirmation, false);
    assert.equal(tax.regionalReturn.medicalCredit, 534.68);
  }

  tax.setSelectedRegion('Ontario');
  const ontario = tax.regionalReturn;
  tax.setQuebecSpouseNetIncome(50000);
  assert.deepEqual(tax.regionalReturn, ontario);
  tax.setSelectedRegion('Quebec');
  tax.setMaritalStatus('Separated');
  tax.setQuebecHadSpouse(true);
  tax.resetCalculator();
  assert.equal(tax.quebecSpouseNetIncome, undefined);
  assert.equal(tax.quebecHadSpouse, undefined);
  assert.equal(tax.quebecMedicalSpouseStatus, 'unknown');
});

test('invalid spouse income blocks the estimate only while the field applies', () => {
  const tax = quebecClaim();
  tax.setMaritalStatus('Married or Common-Law');
  tax.setMonetaryInput('quebecSpouseNetIncome', '50,000,00', 'fr');
  assert.equal(tax.hasInvalidAmounts, true);
  assert.equal(tax.annualIncome, null);
  tax.setSelectedRegion('Ontario');
  assert.equal(tax.hasInvalidAmounts, false);
  assert.ok(tax.regionalReturn.tax > 0);
  tax.setSelectedRegion('Quebec');
  assert.equal(tax.hasInvalidAmounts, true);
  tax.setMedicalExpenses(undefined);
  assert.equal(tax.hasInvalidAmounts, false);
  assert.equal(tax.regionalReturn.medicalCredit, 0);
});
