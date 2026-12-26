import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
function verifyTransferHistory(d,c,a,check){
check(d.years.length===43,"43 years");
for(const [i,r] of d.years.entries()){
const cr=c.years[i];
check(r.fiscalYearEnd===1984+i&&r.fiscalYearEnd===cr.fiscalYearEnd,"year");
for(const k of ["persons","governments"]){const {total,...parts}=r[k];check(Object.values(parts).every(x=>x===null||Number.isSafeInteger(x))&&Number.isSafeInteger(total),"source integer/null");check(Object.values(parts).reduce((s,x)=>s+(x??0),0)===total,"subtotal "+r.fiscalYearEnd+" "+k);}
check(r.persons.total===cr.expense.majorTransfersToPersons,"persons parent "+r.fiscalYearEnd);
check(r.governments.total===cr.expense.majorTransfersToGovernments,"governments parent "+r.fiscalYearEnd);
}
for(const y of a.years){const r=d.years.find(r=>r.fiscalYearEnd===y.year);const p=r.persons,g=r.governments;
for(const [k,v] of Object.entries({oldAgeSecurity:p.oldAgeSecurity,childrensBenefits:p.familyAllowanceChildrensBenefits,employmentInsurance:p.employmentInsuranceAndSupport,covidWorkerSupport:p.covidWorkerSupport,healthAndSocialTransfers:g.healthAndSocialTransfers,fiscalArrangements:g.fiscalArrangements,earlyLearningChildCareTransfers:g.earlyLearningChildCareTransfers,otherIntergovernmentalTransfers:g.otherIntergovernmentalTransfers,quebecAbatement:g.quebecAbatement}))check(v===y.expense[k],"overlap "+y.year+" "+k);}
}
verifyTransferHistory(load('./federal-transfer-history-1984-2026.json'),load('./federal-category-history-1984-2026.json'),load('../../src/domains/budget/data/federalActuals2026.json'),(ok,msg)=>assert.ok(ok,msg));
console.log('Historical transfer reconciliation passed');
