// Research-only prototype. CAD millions, not tax rates. Production must use canonical fiscal state.
export function buildEducationalPreset(snapshot, request) {
  const require=(ok,msg)=>{if(!ok)throw new Error(msg)};
  const object=o=>o!==null&&typeof o==="object"&&!Array.isArray(o);
  require(object(snapshot)&&object(request),"Invalid input");
  require([2022,2023,2024,2025,2026].includes(snapshot.year),"Unsupported fiscal year");
  require(Array.isArray(snapshot.leaves),"Missing fiscal leaves");
  const {leaves}=snapshot;
  const keys=new Set();
  for(const l of leaves){
    require(typeof l.id==="string"&&l.id.length>0&&["revenue","spending"].includes(l.side),"Invalid fiscal leaf");
    require(!keys.has(l.side+":"+l.id),"Duplicate fiscal leaf");keys.add(l.side+":"+l.id);
    require(typeof l.adjustable==="boolean"&&Number.isSafeInteger(l.actualMillions),"Invalid leaf amount");
    if(l.adjustable)require(l.actualMillions>0,"Adjustable leaf must have positive baseline");
  }
  const sum=ls=>ls.reduce((s,l)=>s+l.actualMillions,0);
  const r=sum(leaves.filter(l=>l.side==="revenue")),e=sum(leaves.filter(l=>l.side==="spending"));
  require(r===snapshot.totalRevenueMillions&&e===snapshot.totalExpenseMillions,"Snapshot does not reconcile");
  require(Number.isSafeInteger(snapshot.closingDebtMillions),"Invalid actual closing debt");
  const baselineBalance=r-e;
  const factors=Object.fromEntries(leaves.map(l=>[l.side+":"+l.id,1]));
  const eligible=side=>leaves.filter(l=>l.side===side&&l.adjustable);
  const set=(ls,delta)=>{
    require(Number.isFinite(delta),"Invalid change");
    if(delta===0)return;
    const base=sum(ls);
    require(base>0&&Math.abs(delta)<=base,"Objective exceeds adjustment bounds");
    const factor=1+delta/base;
    require(factor>=0&&factor<=2,"Factor outside bounds");
    for(const l of ls)factors[l.side+":"+l.id]=factor;
  };
  if(request.kind==="balance"){
    require(Object.keys(request).every(k=>["kind","targetBalanceMillions","revenueShare"].includes(k)),"Unknown request field");
    require(Number.isSafeInteger(request.targetBalanceMillions),"Balance target must be integer CAD millions");
    require(Number.isFinite(request.revenueShare)&&request.revenueShare>=0&&request.revenueShare<=1,"Invalid revenue share");
    const gap=request.targetBalanceMillions-baselineBalance;
    require(gap>=0,"Balance target is below actual balance; use a separate policy scenario");
    set(eligible("revenue"),gap*request.revenueShare);
    set(eligible("spending"),-gap*(1-request.revenueShare));
  }else if(request.kind==="singleLine"){
    require(Object.keys(request).every(k=>["kind","side","id","deltaMillions"].includes(k)),"Unknown request field");
    require(["revenue","spending"].includes(request.side)&&Number.isSafeInteger(request.deltaMillions),"Invalid single-line request");
    const l=eligible(request.side).find(l=>l.id===request.id);
    require(l,"Unknown or non-adjustable leaf");
    set([l],request.deltaMillions);
  }else if(request.kind==="actual"){
    require(Object.keys(request).length===1,"Unknown request field");
  }else throw new Error("Unknown preset");
  const lines=leaves.map(l=>({...l,factor:factors[l.side+":"+l.id],simulatedMillions:l.actualMillions*factors[l.side+":"+l.id]}));
  const revenue=lines.filter(l=>l.side==="revenue").reduce((s,l)=>s+l.simulatedMillions,0);
  const spending=lines.filter(l=>l.side==="spending").reduce((s,l)=>s+l.simulatedMillions,0);
  const balance=revenue-spending;
  if(request.kind==="balance")require(Math.abs(balance-request.targetBalanceMillions)<1e-6,"Target not attained");
  return {year:snapshot.year,baselineBalanceMillions:baselineBalance,revenueMillions:revenue,expenseMillions:spending,balanceMillions:balance,closingDebtMillions:snapshot.closingDebtMillions+baselineBalance-balance,lines,kind:"illustrativeHistoricalScenario"};
}
