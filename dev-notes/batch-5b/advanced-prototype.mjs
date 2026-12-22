// Research-only. Existing domestic opening-stock refinancing exposure; not total public debt charges.
export function existingDomesticRefinancingExposure(evidence, sustainedBasisPoints) {
  if(!Number.isFinite(sustainedBasisPoints)||Math.abs(sustainedBasisPoints)>100)throw Error("Only illustrative shocks within ±100 bp supported");
  const rows=evidence.debt.maturityLadder.slice(0,5);
  if(rows.length!==5)throw Error("Missing maturity years");
  let priorRefinanced=0;
  return rows.map((row,i)=>{
    if(row.year!==2027+i||!Number.isSafeInteger(row.domesticFaceValueThousands)||row.domesticFaceValueThousands<0)throw Error("Invalid domestic maturity ladder");
    const maturing=row.domesticFaceValueThousands/1e6;
    const averageExposure=priorRefinanced+maturing/2;
    const incrementalAnnualCost=averageExposure*sustainedBasisPoints/10000;
    priorRefinanced+=maturing;
    return {fiscalYearEnd:row.year,maturingOriginalDomesticDebtBillions:maturing,cumulativeRefinancedOriginalDebtBillions:priorRefinanced,averageRepricedExposureBillions:averageExposure,incrementalAnnualCostBillions:incrementalAnnualCost};
  });
}

// Read-only published stress test lookup. No interpolation, scaling, or combination.
export function publishedShock(reference,shockId,horizon) {
  const ids=["lowerRealGdpGrowthOneYearOnePercentagePoint","lowerGdpInflationOneYearOnePercentagePoint","higherAllInterestRatesSustained100BasisPoints"];
  if(!ids.includes(shockId)||!Number.isInteger(horizon)||horizon<1||horizon>5)throw Error("Unsupported shock or horizon");
  const i=reference.publishedSensitivity.horizons.indexOf(horizon);
  if(i===-1)return {horizon,available:false,changes:null};
  const entries=Object.entries(reference.publishedSensitivity[shockId]).map(([key,values])=>{if(!Number.isFinite(values[i]))throw Error("Missing published shock value");return [key,values[i]]});
  return {horizon,available:true,changes:Object.fromEntries(entries)};
}
