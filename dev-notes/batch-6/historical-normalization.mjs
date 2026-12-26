// Research-only fiscal normalization. No production dependency.
export function normalizeAmount(nominalMillions, cpi, population, denominatorMillions, referenceCpi=164.2){
 const valid=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
 if(nominalMillions!==null&&!Number.isSafeInteger(nominalMillions))throw Error("Invalid nominal value");
 if(!valid(referenceCpi))throw Error("Invalid reference CPI");
 for(const [value,label] of [[cpi,"CPI"],[population,"population"],[denominatorMillions,"denominator"]])if(value!==null&&!valid(value))throw Error("Invalid "+label);
 if(population!==null&&!Number.isSafeInteger(population))throw Error("Invalid population count");
 if(nominalMillions===null)return {nominalMillions:null,constant2025Millions:null,nominalPerResident:null,constant2025PerResident:null,shareOfTotalPercent:null};
 return {nominalMillions,constant2025Millions:cpi===null?null:nominalMillions*referenceCpi/cpi,nominalPerResident:population===null?null:nominalMillions*1e6/population,constant2025PerResident:cpi===null||population===null?null:nominalMillions*referenceCpi/cpi*1e6/population,shareOfTotalPercent:denominatorMillions===null?null:100*nominalMillions/denominatorMillions};
}
export function buildNormalizedHeadline(ind,h){
 const lookup=new Map(ind.monthlyCpi.map(x=>[x.month,x.value]));
 const ref=ind.priceReference.index;
 return {schemaVersion:1,status:ind.status,priceReference:ind.priceReference,notes:ind.notes,years:ind.years.map((a,i)=>{
  const y=a.fiscalYearEnd,f=h.years[i];if(y!==f.fiscalYearEnd)throw Error("Fiscal year mismatch");
  const keys=Array.from({length:12},(_,j)=>`${y-1+Math.floor((j+3)/12)}-${String((j+3)%12+1).padStart(2,"0")}`);
  const vals=keys.map(k=>lookup.get(k));const fyCpi=vals.every(Number.isFinite)?vals.reduce((s,x)=>s+x,0)/12:null;
  const metrics={revenue:f.revenue,expense:f.totalExpenseDerived,signedBalance:f.signedBalance,publicDebtCharges:f.publicDebtCharges,closingAccumulatedDeficit:f.closingAccumulatedDeficit};
  const view=(c,p)=>Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,normalizeAmount(v,c,p,k==="publicDebtCharges"?metrics.expense:null,ref)]));
  return {fiscalYearEnd:y,annualProxy:{cpi:a.calendarAnnualCpi,population:a.july1Population,metrics:view(a.calendarAnnualCpi,a.july1Population)},fiscalAlignedCandidate:{cpi:fyCpi,population:a.october1Population,metrics:view(fyCpi,a.october1Population)},publishedPctGdp:{revenue:f.revenuePctGdp,expense:a.publishedExpensePctGdp.totalExpense,signedBalance:f.balancePctGdp,closingAccumulatedDeficit:f.debtPctGdp,publicDebtCharges:a.publishedExpensePctGdp.publicDebtCharges}};
 })};
}
