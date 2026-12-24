import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {buildEducationalPreset} from './educational-presets.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
function makeResearchSnapshot(a,d){
 const revenueAdjustable=["personalIncomeTax","corporateIncomeTax","nonResidentIncomeTax","gst","energyTaxes","otherExciseTaxes","customsDuties","eiPremiums"];
 const expenseAdjustable=["oldAgeSecurity","childrensBenefits","employmentInsurance","fiscalArrangements","earlyLearningChildCareTransfers","otherIntergovernmentalTransfers","otherTransferPayments"];
 const leaves=[];
 for(const [id,actualMillions] of Object.entries(a.revenue))if(actualMillions!==null)leaves.push({side:"revenue",id,actualMillions,adjustable:revenueAdjustable.includes(id)});
 for(const [id,actualMillions] of Object.entries(a.expense))if(actualMillions!==null&&!["healthAndSocialTransfers","otherDirectProgramExpenses"].includes(id))leaves.push({side:"spending",id,actualMillions,adjustable:expenseAdjustable.includes(id)});
 for(const id of ["canadaHealthTransfer","canadaSocialTransfer"])leaves.push({side:"spending",id,actualMillions:d[id],adjustable:true});
 for(const m of d.ministries)leaves.push({side:"spending",id:"ops_"+m.id,actualMillions:m.otherExpenses,adjustable:m.otherExpenses>0});
 leaves.push({side:"spending",id:"ops_remainingNet",actualMillions:d.remainingOtherExpenses,adjustable:false});
 return{year:a.year,totalRevenueMillions:a.totalRevenue,totalExpenseMillions:a.totalExpense,closingDebtMillions:a.closingFederalDebt,leaves};
}
function verifyPresets(actuals,detail,check) {
 const near=(a,b)=>Math.abs(a-b)<1e-6;
 const rejects=fn=>{try{fn();return false}catch(e){return true}};
 for(const a of actuals.years){
  const s=makeResearchSnapshot(a,detail.years.find(d=>d.year===a.year)),before=JSON.stringify(s);
  const base=buildEducationalPreset(s,{kind:"actual"});
  check(near(base.balanceMillions,a.budgetBalance)&&near(base.closingDebtMillions,a.closingFederalDebt),"actual identity");
  for(const target of [0,10000])for(const revenueShare of [0,0.5,1]){
   const p=buildEducationalPreset(s,{kind:"balance",targetBalanceMillions:target,revenueShare});
   const gap=target-a.budgetBalance;
   check(near(p.balanceMillions,target),"target achieved");
   check(near(p.revenueMillions-a.totalRevenue,gap*revenueShare),"revenue contribution");
   check(near(a.totalExpense-p.expenseMillions,gap*(1-revenueShare)),"spending contribution");
   check(near(p.closingDebtMillions,a.closingFederalDebt+a.budgetBalance-target),"historical hypothetical debt");
   check(p.lines.every(l=>l.factor>=0&&l.factor<=2&&(!l.adjustable?l.factor===1:true)),"fixed leaves and bounds");
  }
  for(const req of [{kind:"singleLine",side:"revenue",id:"personalIncomeTax",deltaMillions:-10000},{kind:"singleLine",side:"spending",id:"canadaHealthTransfer",deltaMillions:10000}]){
   const p=buildEducationalPreset(s,req);
   check(near(p.balanceMillions,a.budgetBalance-10000),"unfunded policy change");
   check(p.lines.filter(l=>l.factor!==1).length===1,"single leaf changed");
  }
  const zero=buildEducationalPreset(s,{kind:"singleLine",side:"revenue",id:"personalIncomeTax",deltaMillions:-a.revenue.personalIncomeTax});
  check(zero.lines.find(l=>l.id==="personalIncomeTax").factor===0,"zero valid");
  check(rejects(()=>buildEducationalPreset(s,{kind:"balance",targetBalanceMillions:1e9,revenueShare:0.5})),"unattainable target");
  check(rejects(()=>buildEducationalPreset(s,{kind:"balance",targetBalanceMillions:0,revenueShare:NaN})),"invalid share");
  check(rejects(()=>buildEducationalPreset(s,{kind:"singleLine",side:"spending",id:"publicDebtCharges",deltaMillions:1})),"fixed leaf");
  check(rejects(()=>buildEducationalPreset(s,{kind:"singleLine",side:"revenue",id:"personalIncomeTax",deltaMillions:"1000"})),"invalid number");
  check(rejects(()=>buildEducationalPreset({...s,leaves:[...s.leaves,s.leaves[0]]},{kind:"actual"})),"duplicate leaf");
  check(rejects(()=>buildEducationalPreset({...s,totalRevenueMillions:s.totalRevenueMillions+1},{kind:"actual"})),"reconciliation failure");
  check(JSON.stringify(s)===before,"input immutable");
 }
}
verifyPresets(load('../../src/domains/budget/data/federalActuals2026.json'),load('../../src/domains/budget/data/portfolioExpenses2026.json'),(ok,msg)=>assert.ok(ok,msg));
console.log('Educational preset research checks passed');
