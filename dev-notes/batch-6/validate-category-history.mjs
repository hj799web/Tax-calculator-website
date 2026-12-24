import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
function validateCategories(d,h,a,check){
 const sum=xs=>xs.reduce((s,x)=>s+(x??0),0);
 check(d.years.length===43,"coverage");
 for(const [i,row] of d.years.entries()){
  const {fiscalYearEnd:y,revenue:r,otherTaxes:t,expense:e}=row, hrow=h.years[i];
  check(y===1984+i&&y===hrow.fiscalYearEnd,"year");
  check([...Object.values(r),...Object.values(t),...Object.values(e)].every(x=>x===null||Number.isSafeInteger(x)),"integers");
  check(sum([r.personalIncomeTax,r.corporateIncomeTax,r.nonResidentIncomeTax,r.otherTaxesAndDuties])===r.totalTaxRevenue,"tax subtotal "+y);
  check(sum([r.totalTaxRevenue,r.eiPremiums,r.pollutionPricingProceeds,r.otherRevenue])===r.totalRevenue&&r.totalRevenue===hrow.revenue,"revenue "+y);
  check(sum([t.gst,t.historicalSalesTax,t.customsDuties,t.energyTaxes,t.otherExciseTaxes])===t.totalOtherTaxesAndDuties&&t.totalOtherTaxesAndDuties===r.otherTaxesAndDuties,"other tax "+y);
  check(sum([e.majorTransfersToPersons,e.majorTransfersToGovernments,e.pollutionPricingReturned,e.directProgramExpenses,e.netActuarialLosses])===e.totalProgramExpenses,"program "+y);
  check(e.totalProgramExpenses+e.publicDebtCharges===e.totalExpense&&e.totalExpense===hrow.totalExpenseDerived,"expenses "+y);
  check(e.netActuarialLosses===hrow.netActuarialLosses&&e.publicDebtCharges===hrow.publicDebtCharges,"expense overlap "+y);
  check(r.totalRevenue-e.totalExpense===hrow.signedBalance,"balance "+y);
  check((t.gst===null)===(y<=1990)&&(t.historicalSalesTax===null)===(y>=1992),"sales tax/GST transition "+y);
  check((e.netActuarialLosses===null)===(y<=2008),"actuarial coverage "+y);
 }
 for(const act of a.years){
  const row=d.years.find(r=>r.fiscalYearEnd===act.year);
  for(const k of ["personalIncomeTax","corporateIncomeTax","nonResidentIncomeTax","eiPremiums","pollutionPricingProceeds","otherRevenue"])check(row.revenue[k]===act.revenue[k],"actual revenue "+act.year+" "+k);
  for(const k of ["gst","customsDuties","energyTaxes","otherExciseTaxes"])check(row.otherTaxes[k]===act.revenue[k],"actual tax "+act.year+" "+k);
  const s=act.expense;
  check(row.expense.majorTransfersToPersons===sum([s.oldAgeSecurity,s.childrensBenefits,s.employmentInsurance,s.covidWorkerSupport]),"actual person transfers "+act.year);
  check(row.expense.majorTransfersToGovernments===sum([s.healthAndSocialTransfers,s.fiscalArrangements,s.earlyLearningChildCareTransfers,s.otherIntergovernmentalTransfers,s.quebecAbatement]),"actual government transfers "+act.year);
  check(row.expense.directProgramExpenses===sum([s.emergencyWageSubsidy,s.otherTransferPayments,s.otherDirectProgramExpenses]),"actual direct programs "+act.year);
  check(row.expense.pollutionPricingReturned===s.pollutionPricingReturned,"actual pollution return "+act.year);
 }
}
validateCategories(load('./federal-category-history-1984-2026.json'),load('./federal-history-1984-2026.json'),load('../../src/domains/budget/data/federalActuals2026.json'),(ok,msg)=>assert.ok(ok,msg));
console.log('Historical category consistency checks passed');
