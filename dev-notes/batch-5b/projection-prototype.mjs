// Research-only pure projection prototype. Inputs: CAD billions, annual nominal dollar deltas.
// See README.md for scope and limitations; no application integration.
export function projectReference(data, plan = {}) {
  const require = (condition, message) => { if (!condition) throw new Error(message); };
  const finite = Number.isFinite;
  const sum = xs => xs.reduce((a,b)=>a+b,0);
  const isObject = o => o !== null && typeof o === "object" && !Array.isArray(o);
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const keys = (o, allowed, label) => { require(isObject(o), label+" must be an object"); for(const k of Object.keys(o)) require(allowed.includes(k), "Unknown "+label+" key: "+k); };
  const allowedRevenue = ["personalIncomeTax","corporateIncomeTax","nonResidentIncomeTax","gst","customsDuties","combinedOtherExciseTaxesDuties","eiPremiums"];
  const allowedProgram = ["oldAgeSecurity","employmentInsurance","childrensBenefits","canadaHealthTransfer","canadaSocialTransfer","earlyLearningChildCare","otherDirectProgramExpenses"];
  const years = [2027,2028,2029,2030,2031];
  keys(plan,["recurring","annual","interestMode"],"plan");
  const recurring = plan.recurring === undefined ? {} : plan.recurring;
  const annual = plan.annual === undefined ? {} : plan.annual;
  const interestMode = plan.interestMode === undefined ? "referenceOnly" : plan.interestMode;
  require(["referenceOnly","incrementalProxy"].includes(interestMode),"Invalid interest mode");
  keys(annual,years.map(String),"annual");
  const validateEdits = edits => {
    keys(edits,["revenue","program"],"edits");
    for(const [type,allowed] of [["revenue",allowedRevenue],["program",allowedProgram]]) {
      if(!own(edits,type)) continue;
      keys(edits[type],allowed,type);
      for(const value of Object.values(edits[type])) require(finite(value),"Nonfinite adjustment");
    }
  };
  validateEdits(recurring);
  for(const edits of Object.values(annual)) validateEdits(edits);
  require(Array.isArray(data.baseline)&&data.baseline.length===5,"Invalid baseline");
  require(Array.isArray(data.scenarios?.reference)&&data.scenarios.reference.length===5,"Invalid reference macro path");
  const starting=data.historical.find(y=>y.fiscalYearEnd===2026);
  require(starting&&finite(starting.closingFederalDebtMillions),"Missing actual debt");
  let priorDebtDelta=0,priorReferenceDebt=starting.closingFederalDebtMillions/1000;
  return years.map((year,i)=>{
    const ref=data.baseline[i],macro=data.scenarios.reference[i];
    require(ref.fiscalYearEnd===year&&macro.fiscalYearEnd===year&&macro.calendarYear===year-1,"Invalid year alignment");
    for(const key of ["revenue","totalExpense","signedBalance","closingFederalDebt","publicDebtCharges","netActuarialLossesGains","programExpenseExcludingActuarial","publishedDebtToGdpPercent"]) require(finite(ref[key]),"Missing reference "+key);
    require(finite(macro.nominalGdp)&&macro.nominalGdp>0,"Invalid nominal GDP");
    require(finite(macro.governmentBond10Year)&&macro.governmentBond10Year>=0,"Invalid reference rate");
    require(Math.abs(ref.closingFederalDebt/macro.nominalGdp*100-ref.publishedDebtToGdpPercent)<0.0500001,"Reference debt ratio mismatch");
    const changes=annual[String(year)]||{};
    const revenueDeltas={...(recurring.revenue||{}),...(changes.revenue||{})};
    const programDeltas={...(recurring.program||{}),...(changes.program||{})};
    function adjusted(source, deltas) {
      const amounts={...source};
      for(const [id,delta] of Object.entries(deltas)){
        const base=source[id];
        require(finite(base)&&base>0,"Missing positive forecast line: "+id);
        const next=base+delta;
        require(next>=-1e-9&&next<=2*base+1e-9,"Adjustment outside 0–200% for "+id+" in "+year);
        amounts[id]=next;
      }
      return amounts;
    }
    const revenueComponents=adjusted(ref.revenueComponents,revenueDeltas);
    const programExpenseComponents=adjusted(ref.programExpenseComponents,programDeltas);
    const deltaRevenue=sum(Object.values(revenueDeltas));
    const deltaProgram=sum(Object.values(programDeltas));
    const incrementalInterest=interestMode==="incrementalProxy"?priorDebtDelta*macro.governmentBond10Year/100:0;
    const publicDebtCharges=ref.publicDebtCharges+incrementalInterest;
    require(finite(publicDebtCharges)&&publicDebtCharges>=0,"Invalid debt charges; scenario outside proxy scope");
    const totalExpense=ref.totalExpense+deltaProgram+incrementalInterest;
    const revenue=ref.revenue+deltaRevenue;
    const signedBalance=ref.signedBalance+deltaRevenue-deltaProgram-incrementalInterest;
    const debtDelta=priorDebtDelta-(signedBalance-ref.signedBalance);
    const closingFederalDebt=ref.closingFederalDebt+debtDelta;
    const openingFederalDebt=priorReferenceDebt+priorDebtDelta;
    require([totalExpense,revenue,signedBalance,debtDelta,closingFederalDebt,openingFederalDebt].every(finite),"Nonfinite output");
    const otherDebtAdjustment=ref.closingFederalDebt-priorReferenceDebt+ref.signedBalance;
    require(Math.abs(closingFederalDebt-(openingFederalDebt-signedBalance+otherDebtAdjustment))<1e-8,"Debt identity failed");
    const result={fiscalYearEnd:year,calendarYear:year-1,revenue,programExpenseExcludingActuarial:ref.programExpenseExcludingActuarial+deltaProgram,publicDebtCharges,netActuarialLossesGains:ref.netActuarialLossesGains,totalExpense,signedBalance,deficit:-signedBalance,openingFederalDebt,closingFederalDebt,nominalGdp:macro.nominalGdp,debtToGdpPercent:closingFederalDebt/macro.nominalGdp*100,deltaRevenue,deltaProgram,incrementalInterest,debtDelta,otherDebtAdjustment,balanceRoundingResidual:ref.signedBalance-(ref.revenue-ref.totalExpense),revenueComponents,programExpenseComponents,interestMode};
    priorDebtDelta=debtDelta;priorReferenceDebt=ref.closingFederalDebt;
    return result;
  });
}
