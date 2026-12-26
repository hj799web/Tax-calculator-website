import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'));
function deriveHistory(context,headline,categories,transfers,check){
 const near=(a,b)=>Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b));
 const sum=xs=>xs.reduce((s,x)=>s+(x??0),0);
 check(context.years.length===43&&headline.years.length===43&&categories.years.length===43&&transfers.years.length===43,"coverage");
 const reference=context.years.find(x=>x.calendarYear===context.constantDollarReferenceYear);
 check(reference?.annualAllItemsCpi===context.constantDollarReferenceCpi,"reference CPI");
 const referenceCpi=reference.annualAllItemsCpi;
 const years=[];
 for(let i=0;i<43;i++){
  const m=context.years[i],a=headline.years[i],b=categories.years[i],d=transfers.years[i],y=1984+i;
  check(m.calendarYear===y-1&&a.fiscalYearEnd===y&&b.fiscalYearEnd===y&&d.fiscalYearEnd===y,"join "+y);
  check(Number.isFinite(m.annualAllItemsCpi)&&m.annualAllItemsCpi>0&&Number.isSafeInteger(m.populationJuly1)&&m.populationJuly1>0,"denominators "+y);
  check(a.revenue===b.revenue.totalRevenue&&a.totalExpenseDerived===b.expense.totalExpense,"headline overlap "+y);
  check(a.revenue-a.totalExpenseDerived===a.signedBalance,"signed balance "+y);
  check(d.persons.total===b.expense.majorTransfersToPersons&&d.governments.total===b.expense.majorTransfersToGovernments,"transfer overlap "+y);
  const factor=referenceCpi/m.annualAllItemsCpi;
  const metric=(n,total=null)=>n===null?null:{nominalMillions:n,constant2025Millions:n*factor,nominalPerJulyResident:n*1e6/m.populationJuly1,constant2025PerJulyResident:n*factor*1e6/m.populationJuly1,shareOfRelevantTotalPct:total===null?null:100*n/total};
  const map=(o,total)=>Object.fromEntries(Object.entries(o).map(([k,n])=>[k,metric(n,total)]));
  const headlineMetrics={revenue:metric(a.revenue),expense:metric(a.totalExpenseDerived),balance:metric(a.signedBalance),closingAccumulatedDeficit:metric(a.closingAccumulatedDeficit),publicDebtCharges:metric(a.publicDebtCharges,a.totalExpenseDerived)};
  const detail={revenue:map(b.revenue,a.revenue),otherTaxes:map(b.otherTaxes,a.revenue),expense:map(b.expense,a.totalExpenseDerived),transfersToPersons:map(d.persons,a.totalExpenseDerived),transfersToGovernments:map(d.governments,a.totalExpenseDerived)};
  check(near(headlineMetrics.revenue.constant2025Millions-headlineMetrics.expense.constant2025Millions,headlineMetrics.balance.constant2025Millions),"real balance "+y);
  check(near(headlineMetrics.revenue.constant2025PerJulyResident-headlineMetrics.expense.constant2025PerJulyResident,headlineMetrics.balance.constant2025PerJulyResident),"per-capita balance "+y);
  for(const [k,group] of Object.entries(detail))for(const [id,item] of Object.entries(group)){
   check(item===null||Object.values(item).every(v=>typeof v==="number"&&Number.isFinite(v)),"finite "+y+k+id);
   if(item!==null){
    check(near(item.constant2025Millions/factor,item.nominalMillions),"reversibility "+y+k+id);
    check(near(item.constant2025PerJulyResident*m.populationJuly1/1e6,item.constant2025Millions),"per resident units "+y+k+id);
    check(Math.sign(item.nominalMillions)===Math.sign(item.constant2025Millions),"sign "+y+k+id);
   }
  }
  check((detail.revenue.pollutionPricingProceeds===null)===(b.revenue.pollutionPricingProceeds===null),"missing preserved "+y);
  check(near(sum(["personalIncomeTax","corporateIncomeTax","nonResidentIncomeTax","otherTaxesAndDuties","eiPremiums","pollutionPricingProceeds","otherRevenue"].map(k=>detail.revenue[k]?.shareOfRelevantTotalPct)),100),"revenue composition "+y);
  check(near(sum(["majorTransfersToPersons","majorTransfersToGovernments","pollutionPricingReturned","directProgramExpenses","netActuarialLosses","publicDebtCharges"].map(k=>detail.expense[k]?.shareOfRelevantTotalPct)),100),"expense composition "+y);
  years.push({fiscalYearEnd:y,referenceCalendarYear:m.calendarYear,populationJuly1:m.populationJuly1,cpiAnnual:m.annualAllItemsCpi,cpiMultiplierTo2025:factor,publishedFinanceCanadaPctGdp:{revenue:a.revenuePctGdp,balance:a.balancePctGdp,closingAccumulatedDeficit:a.debtPctGdp},headline:headlineMetrics,detail});
 }
 check(years.at(-1).cpiMultiplierTo2025===1,"2025 base");
 check(years.at(-1).detail.revenue.pollutionPricingProceeds.nominalMillions===-6,"negative proceeds");
 check(years[0].detail.otherTaxes.gst===null,"historic GST missing");
 return {schemaVersion:1,status:context.status,fiscalSourceVintage:"2026-11-06",constantDollarReferenceYear:2025,denominatorMethod:"start-calendar-year annual CPI and July 1 population; not fiscal-year averages",notes:["Preserve original nominal values; calculations are derived, not official published real expenditures.","Share denominators: total federal revenue for revenue and otherTaxes; total federal expenses for spending and transfers. Subtotals and leaves overlap; never sum all displayed records. Null remains null. Published GDP ratios copied from FRT Table 2; no exact nominal GDP inferred.","Research only pending independent source verification and precise fiscal-period denominators."],years};
}
let checks=0;
const output=deriveHistory(load('./economic-context-annual-proxy-1983-2025.json'),load('./federal-history-1984-2026.json'),load('./federal-category-history-1984-2026.json'),load('./federal-transfer-history-1984-2026.json'),(ok,msg)=>{assert.ok(ok,msg);checks++});
if(process.argv.includes('--write'))writeFileSync(new URL('./normalized-history-annual-proxy-1984-2026.json',import.meta.url),JSON.stringify(output,null,2)+'\n');
else assert.deepEqual(output,load('./normalized-history-annual-proxy-1984-2026.json'));
console.log(checks+' historical normalization checks passed');
