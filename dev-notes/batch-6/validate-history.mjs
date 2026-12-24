import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
function validateHistory(history,actuals,check) {
 const rows=history.years;
 check(rows.length===43,"43 fiscal years");
 rows.forEach((r,i)=>{
 check(r.fiscalYearEnd===1984+i,"year alignment");
 for(const key of ["revenue","programExpenseReported","publicDebtCharges","signedBalance","closingAccumulatedDeficit","totalExpenseDerived"])check(Number.isSafeInteger(r[key]),"integer amount "+key);
 check(r.netActuarialLosses===null?r.fiscalYearEnd<=2008:r.fiscalYearEnd>=2009&&Number.isSafeInteger(r.netActuarialLosses),"actuarial coverage");
 check(r.revenue-r.totalExpenseDerived===r.signedBalance,"balance");
 check(r.programExpenseReported+r.publicDebtCharges+(r.netActuarialLosses??0)===r.totalExpenseDerived,"expense identity");
 for(const key of ["revenuePctGdp","balancePctGdp","debtPctGdp"])check(Number.isFinite(r[key]),"finite ratio");
 check(Math.abs(r.revenue/r.closingAccumulatedDeficit*r.debtPctGdp-r.revenuePctGdp)<.12,"rounded revenue ratio consistency");
 check(Math.abs(r.signedBalance/r.closingAccumulatedDeficit*r.debtPctGdp-r.balancePctGdp)<.12,"rounded balance ratio consistency");
 });
 check(actuals.years.length===5,"five previously verified actuals");
 actuals.years.forEach(a=>{
 const r=rows.find(row=>row.fiscalYearEnd===a.year);
 check(r!==undefined,"overlap year");
 for(const [k,v] of Object.entries({revenue:a.totalRevenue,totalExpenseDerived:a.totalExpense,signedBalance:a.budgetBalance,closingAccumulatedDeficit:a.closingFederalDebt,publicDebtCharges:a.expense.publicDebtCharges,netActuarialLosses:a.expense.netActuarialLosses,debtPctGdp:a.publishedClosingDebtToGdpPercent}))check(r[k]===v,`Batch 4 overlap ${a.year} ${k}`);
 });
 check(rows.filter(r=>r.signedBalance>0).length===11,"surplus count");
 check(rows.find(r=>r.fiscalYearEnd===1996).debtPctGdp===66.6,"1995–96 debt ratio fixture");
 check(rows.find(r=>r.fiscalYearEnd===2021).signedBalance===-327729,"pandemic balance fixture");
}
validateHistory(load('./federal-history-1984-2026.json'), load('../../src/domains/budget/data/federalActuals2026.json'), (ok, msg) => assert.ok(ok,msg));
console.log('43-year historical accounting and overlapping actuals verified');
