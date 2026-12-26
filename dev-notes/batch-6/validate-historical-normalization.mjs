import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeAmount,buildNormalizedHeadline} from './historical-normalization.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
function validate(ind,h,c,t,derived,check){
 const near=(a,b,tol=1e-8)=>Math.abs(a-b)<=tol;
 const sum=a=>a.reduce((s,x)=>s+(x??0),0);
 check([ind.years,h.years,c.years,t.years,derived.years].every(x=>x.length===43),"43 fiscal years");
 check(ind.monthlyCpi.length===48&&new Set(ind.monthlyCpi.map(x=>x.month)).size===48,"monthly coverage");
 check(ind.priceReference.index===ind.years.at(-1).calendarAnnualCpi,"reference CPI");
 check(ind.years[19].calendarYear===2002&&ind.years[19].calendarAnnualCpi===100,"CPI base");
 let maxRatioDifference=0;
 for(let i=0;i<43;i++){
  const a=ind.years[i],f=h.years[i],g=c.years[i],tr=t.years[i],d=derived.years[i],y=1984+i;
  check([a,f,g,tr,d].every(x=>x.fiscalYearEnd===y)&&a.calendarYear===y-1,"period "+y);
  check(a.calendarAnnualCpi>0&&Number.isSafeInteger(a.july1Population)&&a.july1Population>0,"denominators "+y);
  check(a.october1Population===null||Number.isSafeInteger(a.october1Population)&&a.october1Population>0,"midpoint "+y);
  check(a.publishedRevenuePctGdp.totalRevenue===f.revenuePctGdp,"published revenue ratio "+y);
  check(near(a.publishedRevenuePctGdp.totalRevenue-a.publishedExpensePctGdp.totalExpense,f.balancePctGdp,0.151),"published balance consistency "+y);
  for(const [group,ratios,total,totalRatio] of [[g.revenue,a.publishedRevenuePctGdp,g.revenue.totalRevenue,a.publishedRevenuePctGdp.totalRevenue],[g.expense,a.publishedExpensePctGdp,g.expense.totalExpense,a.publishedExpensePctGdp.totalExpense]]){
   for(const [key,val] of Object.entries(group)){
    const p=ratios[key];
    check((val===null)===(p===null),"null parity "+y+" "+key);
    if(val!==null){const err=Math.abs(p-val/total*totalRatio);maxRatioDifference=Math.max(maxRatioDifference,err);check(err<=0.111,"rounded GDP-ratio consistency "+y+" "+key+" "+err);}
    const m=normalizeAmount(val,a.calendarAnnualCpi,a.july1Population,total,ind.priceReference.index);
    check(m.nominalMillions===val&&(val===null?Object.values(m).every(x=>x===null):near(m.constant2025PerResident*a.july1Population/1e6,m.constant2025Millions)&&near(m.shareOfTotalPercent,100*val/total)),"normalization "+y+" "+key);
   }
  }
  for(const [leaves,total] of [[g.otherTaxes,g.revenue.otherTaxesAndDuties],[tr.persons,tr.persons.total],[tr.governments,tr.governments.total]]){
   check(sum(Object.entries(leaves).filter(([k])=>!["total","totalOtherTaxesAndDuties"].includes(k)).map(([k,v])=>v))===total,"detailed reconciliation "+y);
   for(const [key,v] of Object.entries(leaves)){
    const m=normalizeAmount(v,a.calendarAnnualCpi,a.july1Population,null,ind.priceReference.index);
    check(v===null?Object.values(m).every(x=>x===null):near(m.constant2025Millions*a.calendarAnnualCpi/ind.priceReference.index,v),"detail normalization "+y+" "+key);
   }
  }
  for(const mode of [d.annualProxy,d.fiscalAlignedCandidate]){
   const {revenue,expense,signedBalance}=mode.metrics;
   check(revenue.nominalMillions-expense.nominalMillions===signedBalance.nominalMillions,"nominal identity "+y);
   for(const key of ["constant2025Millions","nominalPerResident","constant2025PerResident"]){
    check(revenue[key]===null?expense[key]===null&&signedBalance[key]===null:near(revenue[key]-expense[key],signedBalance[key]),"derived identity "+y+" "+key);
   }
  }
  check((d.fiscalAlignedCandidate.cpi!==null)===(y>=2023),"no invented monthly CPI "+y);
  check((d.fiscalAlignedCandidate.population!==null)===(y>=2013),"no invented midpoint "+y);
  check(a.fiscalNominalGdpMillions===null&&a.fiscalRealGdpMillions===null&&a.unemploymentRate===null,"no fabricated denominators "+y);
 }
 const last=derived.years.at(-1);check(last.annualProxy.metrics.expense.constant2025Millions===565728,"base normalization");
 check(normalizeAmount(-6,164.2,41608982,526412).constant2025Millions===-6,"signed value preserved");
 check(normalizeAmount(0,100,25000000,null).constant2025PerResident===0,"zero preserved");
 check(normalizeAmount(null,100,25000000,null).nominalMillions===null,"null preserved");
 check(normalizeAmount(10,null,25000000,null).constant2025PerResident===null,"missing CPI propagated");
 for(const args of [[10,0,25000000,null],[10,100,-1,null],[10,100,25000000,0],[NaN,100,25000000,null]]){let rejected=false;try{normalizeAmount(...args)}catch{rejected=true}check(rejected,"invalid input rejected");}
 return maxRatioDifference;
}
const ind=load('./historical-economic-indicators-1984-2026.json'),h=load('./federal-history-1984-2026.json'),c=load('./federal-category-history-1984-2026.json'),t=load('./federal-transfer-history-1984-2026.json');
const d=buildNormalizedHeadline(ind,h);assert.deepEqual(d,load('./federal-normalized-headline-1984-2026.json'));
let n=0;const max=validate(ind,h,c,t,d,(ok,msg)=>{assert.ok(ok,msg);n++});console.log(n+' checks passed; maximum published GDP-ratio consistency difference '+max+' pp');
